import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { cuilDesdeDni, cuilValido, dniValido } from "./jubilados.functions";
import { mercadoPago, confirmarPagoPorId, type PagoMercadoPago } from "./mercadopago.server";
import { urlsDePago } from "./pagos";

export const PRECIO_MENSUAL = 1300;
export const CUPO_MAYORES_POR_DIA = 12;

const llaveOk = (v: unknown) => {
  const s = String(v ?? "");
  if (!/^[a-zA-Z0-9-]{20,64}$/.test(s)) throw new Error("Llave inválida");
  return s;
};

const pagoOk = (v: unknown) => {
  const s = String(v ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(s)) throw new Error("Pago inválido");
  return s;
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Si hay sesión válida, la llave pasa a ser la de la cuenta (prueba y pase atados al usuario). */
async function llaveDeCuenta(): Promise<string | null> {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  const auth = getRequestHeader("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return null;
  const db = await admin();
  const { data } = await db.auth.getUser(token);
  return data.user ? `cuenta-${data.user.id}` : null;
}

async function llaveEfectiva(llave: string) {
  return (await llaveDeCuenta()) ?? llave;
}

export const PRUEBA_SEGUNDOS = 15;
const CUPO_POR_HUELLA = 3;

/** Pase vigente de la cuenta o del celular; si no, una única prueba de cortesía por cuenta. */
export const estadoAcceso = createServerFn({ method: "POST" })
  .inputValidator((i: { llave: string; huella?: string }) => ({
    llave: llaveOk(i?.llave),
    huella: /^[a-f0-9]{32,64}$/.test(String(i?.huella ?? "")) ? String(i.huella) : null,
  }))
  .handler(async ({ data }) => {
    const db = await admin();
    const cuenta = await llaveDeCuenta();
    const llaves = cuenta ? [cuenta, data.llave] : [data.llave];
    const { data: filas } = await db
      .from("clientes")
      .select("vence, origen, nombre")
      .in("llave", llaves)
      .order("vence", { ascending: false })
      .limit(1);
    const c = filas?.[0];
    const vigente = !!c && new Date(c.vence) > new Date();
    const llavePrueba = cuenta ?? data.llave;
    let pruebaRestante = 0;
    if (!vigente && (cuenta || data.huella)) {
      const { data: propia } = await db
        .from("pruebas_cortesia" as never)
        .select("inicio")
        .eq("llave", llavePrueba)
        .order("inicio", { ascending: true })
        .limit(1);
      const fila = (propia as { inicio: string }[] | null)?.[0];
      let inicio: number | null = fila ? new Date(fila.inicio).getTime() : null;
      if (!inicio) {
        let count = 0;
        if (data.huella) {
          const r = await db
            .from("pruebas_cortesia" as never)
            .select("llave", { count: "exact", head: true })
            .eq("huella", data.huella);
          count = r.count ?? 0;
        }
        if (count < CUPO_POR_HUELLA) {
          await db
            .from("pruebas_cortesia" as never)
            .insert({ huella: data.huella ?? "sin-huella", llave: llavePrueba } as never);
          inicio = Date.now();
        } else {
          inicio = 0;
        }
      }
      pruebaRestante = Math.max(0, Math.round(PRUEBA_SEGUNDOS - (Date.now() - inicio) / 1000));
    }
    return {
      vigente,
      pruebaRestante,
      vence: c?.vence ?? null,
      origen: c?.origen ?? null,
      modoPrueba: !process.env["MERCADOPAGO_CONNECTION_KEY"],
    };
  });

/** Crea un Checkout Pro propio para este pasajero. Nunca activa un pase sin pago confirmado. */
export const iniciarPago = createServerFn({ method: "POST" })
  .inputValidator((i: { llave: string; volverA: string }) => ({
    llave: llaveOk(i?.llave),
    volverA: String(i?.volverA ?? "").slice(0, 500),
  }))
  .handler(async ({ data }) => {
    if (!process.env["LOVABLE_API_KEY"] || !process.env["MERCADOPAGO_CONNECTION_KEY"]) {
      return { tipo: "error" as const, mensaje: "El cobro todavía no está disponible. Probá en unos minutos." };
    }

    const db = await admin();
    const llave = await llaveEfectiva(data.llave);
    const { data: orden, error: errorOrden } = await db
      .from("pagos")
      .insert({ llave, monto: PRECIO_MENSUAL, moneda: "ARS" })
      .select("id")
      .single();
    if (errorOrden || !orden) {
      console.error("No se pudo crear el pedido", errorOrden);
      return { tipo: "error" as const, mensaje: "No pudimos preparar el pago. Probá de nuevo." };
    }

    const urls = urlsDePago(data.volverA, orden.id);
    try {
      const preferencia = await mercadoPago<{ id: string; init_point: string }>(
        "/checkout/preferences",
        {
          method: "POST",
          idempotencyKey: `pago-${orden.id}-1`,
          body: {
            items: [
              {
                title: "Cuyobuss · Pase mensual",
                quantity: 1,
                currency_id: "ARS",
                unit_price: PRECIO_MENSUAL,
              },
            ],
            external_reference: orden.id,
            back_urls: { success: urls.retorno, failure: urls.retorno, pending: urls.retorno },
            auto_return: "approved",
            notification_url: urls.notificacion,
          },
        },
      );
      const { error } = await db
        .from("pagos")
        .update({ preferencia_id: preferencia.id })
        .eq("id", orden.id)
        .eq("estado", "pending");
      if (error) throw new Error(error.message);
      return { tipo: "redirigir" as const, url: preferencia.init_point, pagoId: orden.id };
    } catch (error) {
      console.error("No se pudo crear el checkout", error);
      await db.from("pagos").update({ estado: "error" }).eq("id", orden.id).eq("estado", "pending");
      return { tipo: "error" as const, mensaje: "Mercado Pago no respondió. Probá de nuevo." };
    }
  });

/** Verifica al volver del checkout o cuando el pasajero toca “Ya pagué”. */
export const confirmarPago = createServerFn({ method: "POST" })
  .inputValidator((i: { llave: string; pagoId: string }) => ({
    llave: llaveOk(i?.llave),
    pagoId: pagoOk(i?.pagoId),
  }))
  .handler(async ({ data }) => {
    const db = await admin();
    const llave = await llaveEfectiva(data.llave);
    const { data: orden, error } = await db
      .from("pagos")
      .select("id, llave, estado, mp_pago_id")
      .eq("id", data.pagoId)
      .maybeSingle();
    if (error || !orden || orden.llave !== llave) return { estado: "desconocido" as const };
    if (orden.estado === "paid") return { estado: "pagado" as const };
    if (orden.estado === "review") return { estado: "revision" as const };
    if (orden.mp_pago_id) return confirmarPagoPorId(orden.mp_pago_id);

    const query = new URLSearchParams({
      external_reference: orden.id,
      sort: "date_created",
      criteria: "desc",
    });
    const resultado = await mercadoPago<{ results?: PagoMercadoPago[] }>(
      `/v1/payments/search?${query.toString()}`,
    );
    const aprobado = resultado.results?.find((p) => p.status === "approved" && p.id != null);
    if (aprobado) return confirmarPagoPorId(String(aprobado.id));
    const ultimo = resultado.results?.[0];
    if (ultimo && !["pending", "in_process", "authorized"].includes(ultimo.status)) {
      return { estado: "rechazado" as const };
    }
    return { estado: "pendiente" as const };
  });

/** Pase gratuito para mayores de 57 sin crear cuenta. */
export const paseMayor = createServerFn({ method: "POST" })
  .inputValidator((i: { llave: string; documento: string }) => ({
    llave: llaveOk(i?.llave),
    documento: String(i?.documento ?? "").replace(/\D/g, "").slice(0, 11),
  }))
  .handler(async ({ data }) => {
    const doc = data.documento;
    let cuil: string | null = null;
    if (doc.length === 11) cuil = cuilValido(doc) ? doc : null;
    else if (dniValido(doc)) cuil = cuilDesdeDni(doc);
    if (!cuil) return { ok: false as const, motivo: "Ese DNI o CUIL no es válido. Revisá los números." };
    if (Number(cuil.slice(2, 10)) > 21_500_000) {
      return { ok: false as const, motivo: "El beneficio es para mayores de 57 años según tu DNI." };
    }
    const db = await admin();
    const { data: previo } = await db.from("clientes").select("llave").eq("documento", cuil).maybeSingle();
    if (previo && previo.llave !== data.llave) {
      return { ok: false as const, motivo: "Ese documento ya tiene un pase asignado en otro teléfono." };
    }
    if (!previo) {
      // Cupo diario en hora de Argentina (UTC-3).
      const ahora = new Date(Date.now() - 3 * 3600000);
      const inicioDia = new Date(Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate(), 3)).toISOString();
      const { count } = await db
        .from("clientes")
        .select("id", { count: "exact", head: true })
        .eq("origen", "mayor57")
        .gte("pagado_en", inicioDia);
      if ((count ?? 0) >= CUPO_MAYORES_POR_DIA) {
        return { ok: false as const, motivo: "Hoy ya se entregaron los 12 pases gratuitos del día. Probá mañana." };
      }
    }
    const vence = new Date(Date.now() + 365 * 86400000).toISOString();
    const { error } = await db.from("clientes").upsert(
      { llave: data.llave, origen: "mayor57", documento: cuil, monto: 0, pagado_en: new Date().toISOString(), vence },
      { onConflict: "llave" },
    );
    if (error) return { ok: false as const, motivo: "No pudimos activar el pase. Probá de nuevo." };
    return { ok: true as const };
  });

/** Listado para el administrador. */
export const listarClientes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: esAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!esAdmin) throw new Error("Solo administradores");
    const { data } = await context.supabase
      .from("clientes")
      .select("id, email, nombre, origen, documento, monto, pagado_en, vence")
      .order("pagado_en", { ascending: false })
      .limit(1000);
    return { clientes: data ?? [], modoPrueba: !process.env["MERCADOPAGO_CONNECTION_KEY"] };
  });
