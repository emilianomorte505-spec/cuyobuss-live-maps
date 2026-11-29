import { importeYMonedaCoinciden } from "./pagos";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/mercadopago";

export class MercadoPagoError extends Error {
  status: number;

  constructor(status: number, body: string) {
    super(`Mercado Pago [${status}]: ${body}`);
    this.status = status;
  }
}

export async function mercadoPago<T>(
  path: string,
  init: { method?: string; body?: unknown; idempotencyKey?: string } = {},
): Promise<T> {
  const projectKey = process.env["LOVABLE_API_KEY"];
  const connectionKey = process.env["MERCADOPAGO_CONNECTION_KEY"];
  if (!projectKey || !connectionKey) {
    throw new Error("Mercado Pago todavía no está conectado");
  }

  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${projectKey}`,
      "X-Connection-Api-Key": connectionKey,
      "Content-Type": "application/json",
      ...(init.idempotencyKey ? { "X-Idempotency-Key": init.idempotencyKey } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Mercado Pago ${path} [${response.status}]: ${body}`);
    throw new MercadoPagoError(response.status, body);
  }
  return (await response.json()) as T;
}

export type PagoMercadoPago = {
  id?: number | string;
  status: string;
  external_reference?: string;
  transaction_amount?: number;
  currency_id?: string;
  payer?: { email?: string; first_name?: string; last_name?: string };
};

export type ResultadoPago = {
  estado: "pagado" | "pendiente" | "rechazado" | "reembolsado" | "revision" | "desconocido";
};

/**
 * Confirma contra Mercado Pago; una notificación por sí sola nunca habilita el pase.
 * La función de base de datos hace que la acreditación ocurra una sola vez por pedido.
 */
export async function confirmarPagoPorId(paymentId: string): Promise<ResultadoPago> {
  let pago: PagoMercadoPago;
  try {
    pago = await mercadoPago<PagoMercadoPago>(`/v1/payments/${paymentId}`);
  } catch (error) {
    if (error instanceof MercadoPagoError && error.status === 404) {
      return { estado: "desconocido" };
    }
    throw error;
  }

  const referencia = pago.external_reference ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(referencia)) return { estado: "desconocido" };

  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  const { data: orden, error: errorOrden } = await db
    .from("pagos")
    .select("id, llave, monto, moneda, estado")
    .eq("id", referencia)
    .maybeSingle();
  if (errorOrden) throw new Error(`No se pudo leer el pedido: ${errorOrden.message}`);
  if (!orden) return { estado: "desconocido" };

  if (pago.status === "refunded" || pago.status === "charged_back") {
    const { error } = await db
      .from("pagos")
      .update({ estado: pago.status })
      .eq("id", orden.id)
      .eq("mp_pago_id", paymentId);
    if (error) throw new Error(`No se pudo registrar la devolución: ${error.message}`);

    // Un reembolso viejo no puede quitar un pase renovado con otro pago.
    const { error: errorRevocacion } = await db
      .from("clientes")
      .update({ vence: new Date().toISOString() })
      .eq("llave", orden.llave)
      .eq("mp_pago_id", paymentId);
    if (errorRevocacion) throw new Error(`No se pudo actualizar el pase: ${errorRevocacion.message}`);
    return { estado: "reembolsado" };
  }

  if (pago.status !== "approved") {
    return { estado: ["pending", "in_process", "authorized"].includes(pago.status) ? "pendiente" : "rechazado" };
  }

  if (!importeYMonedaCoinciden(pago, Number(orden.monto), orden.moneda)) {
    const { error } = await db
      .from("pagos")
      .update({ estado: "review" })
      .eq("id", orden.id)
      .eq("estado", "pending");
    if (error) throw new Error(`No se pudo marcar el pago para revisión: ${error.message}`);
    console.error(`Pago ${paymentId} aprobado con importe o moneda distintos al pedido ${orden.id}`);
    return { estado: "revision" };
  }

  const nombre =
    [pago.payer?.first_name, pago.payer?.last_name].filter(Boolean).join(" ") || undefined;
  const { data: activado, error } = await db.rpc("confirmar_pago_aprobado", {
    p_pago_id: orden.id,
    p_mp_payment_id: paymentId,
    p_monto: Number(orden.monto),
    ...(pago.payer?.email ? { p_email: pago.payer.email } : {}),
    ...(nombre ? { p_nombre: nombre } : {}),
  });
  if (error) throw new Error(`No se pudo activar el pase: ${error.message}`);

  // Si otra notificación ya lo procesó, el resultado sigue siendo pagado.
  if (!activado && orden.estado !== "paid") {
    const { data: actual } = await db.from("pagos").select("estado").eq("id", orden.id).single();
    if (actual?.estado !== "paid") throw new Error("El pago ya había sido procesado con otro estado");
  }
  return { estado: "pagado" };
}
