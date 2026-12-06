import { useCallback, useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CuyobussLogo } from "./CuyobussLogo";
import { supabase } from "@/integrations/supabase/client";
import { getArrivals, reportarViaje } from "@/lib/arrivals.functions";
import { confirmarPago, estadoAcceso, iniciarPago, paseMayor } from "@/lib/acceso.functions";
import { arribosBase, type Arrival, type Stop } from "@/lib/stops";
import { huellaDispositivo } from "@/lib/huella";
import { DestinationMap } from "./DestinationMap";
import { NeonText, ScrambleText } from "./AnimatedText";
import { tiempoDePrueba } from "@/lib/prueba";
import { Button } from "./ui/button";

export function StopPage({ stop }: { stop: Stop }) {
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [jubiladoAbierto, setJubiladoAbierto] = useState(false);
  const [documento, setDocumento] = useState("");
  const [jubiladoMsg, setJubiladoMsg] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);
  const pedirPase = useServerFn(paseMayor);
  const consultarEstado = useServerFn(estadoAcceso);
  const pagar = useServerFn(iniciarPago);
  const confirmar = useServerFn(confirmarPago);
  const [llave, setLlave] = useState<string | null>(null);
  const [pagoId, setPagoId] = useState<string | null>(null);
  const [mensajePago, setMensajePago] = useState<string | null>(null);
  const [verificandoPago, setVerificandoPago] = useState(false);
  const [pagando, setPagando] = useState(false);
  const [huella, setHuella] = useState<string | null>(null);
  const [vigente, setVigente] = useState(false);
  const [finPrueba, setFinPrueba] = useState<number | null>(null);
  const [ahora, setAhora] = useState(0);

  async function activarPaseJubilado() {
    if (!llave) return;
    setJubiladoMsg(null);
    setVerificando(true);
    try {
      const r = await pedirPase({ data: { llave, documento } });
      if (r.ok) {
        setPaywallOpen(false);
      } else {
        setJubiladoMsg(r.motivo);
      }
    } catch {
      setJubiladoMsg("No pudimos verificar el documento. Probá de nuevo.");
    } finally {
      setVerificando(false);
    }
  }

  async function empezarPago() {
    if (!llave) return;
    setPagando(true);
    setMensajePago(null);
    try {
      const r = await pagar({ data: { llave, volverA: window.location.href } });
      if (r.tipo === "redirigir") {
        localStorage.setItem("cuyobuss_pago_pendiente", r.pagoId);
        setPagoId(r.pagoId);
        window.location.href = r.url;
      } else {
        setMensajePago(r.mensaje);
      }
    } catch {
      setMensajePago("No pudimos iniciar el pago. Probá de nuevo.");
    } finally {
      setPagando(false);
    }
  }

  const verificarPago = useCallback(
    async (id: string) => {
      if (!llave) return;
      try {
        const r = await confirmar({ data: { llave, pagoId: id } });
        if (r.estado === "pagado") {
          localStorage.removeItem("cuyobuss_pago_pendiente");
          setVigente(true);
          setPaywallOpen(false);
          setPagoId(null);
          setMensajePago(null);
          const url = new URL(window.location.href);
          url.searchParams.delete("pago");
          window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
        } else if (r.estado === "rechazado") {
          setMensajePago("El pago no se completó. Podés intentarlo de nuevo.");
        } else if (r.estado === "reembolsado") {
          setMensajePago("Este pago fue devuelto. Necesitás un nuevo pago para activar el pase.");
        } else if (r.estado === "revision") {
          setMensajePago("Estamos revisando este pago. Todavía no actives otro.");
        } else {
          setMensajePago("Todavía no figura acreditado. Se activará solo cuando Mercado Pago lo confirme.");
        }
      } catch {
        setMensajePago("No pudimos verificar el pago. Lo intentaremos otra vez.");
      }
    },
    [llave, confirmar],
  );

  // Llave única por celular: sin cuentas ni contraseñas.
  useEffect(() => {
    let k = localStorage.getItem("cuyobuss_llave");
    if (!k) {
      k = crypto.randomUUID();
      localStorage.setItem("cuyobuss_llave", k);
    }
    setLlave(k);
  }, []);

  useEffect(() => {
    void huellaDispositivo().then(setHuella).catch(() => setHuella(""));
  }, []);

  useEffect(() => {
    if (!llave) return;
    const enUrl = new URLSearchParams(window.location.search).get("pago");
    const guardado = localStorage.getItem("cuyobuss_pago_pendiente");
    const id = enUrl ?? guardado;
    if (id && /^[0-9a-f-]{36}$/i.test(id)) setPagoId(id);
  }, [llave]);

  useEffect(() => {
    if (!llave || !pagoId || vigente) return;
    let activo = true;
    let intentos = 0;
    const revisar = () => {
      if (!activo || intentos >= 12) return;
      intentos += 1;
      void verificarPago(pagoId);
    };
    revisar();
    const intervalo = setInterval(revisar, 5000);
    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, [llave, pagoId, vigente, verificarPago]);

  useEffect(() => {
    if (!llave || huella === null) return;
    let activo = true;
    const revisar = () =>
      consultarEstado({ data: { llave, huella: huella ?? "" } })
        .then((e) => {
          if (!activo) return;
          try {
            localStorage.setItem("cuyobuss_estado", JSON.stringify({ vigente: e.vigente }));
          } catch {}
          setVigente(e.vigente);
          setAhora(e.pruebaRestante);
          setFinPrueba(e.pruebaRestante > 0 ? Date.now() + e.pruebaRestante * 1000 : null);
          setPaywallOpen(!e.vigente && e.pruebaRestante <= 0);
        })
        .catch(() => {
          // Sin conexión: si el último estado fue pase vigente, no bloqueamos.
          if (!activo) return;
          try {
            const g = JSON.parse(localStorage.getItem("cuyobuss_estado") ?? "{}") as {
              vigente?: boolean;
            };
            if (g.vigente) {
              setVigente(true);
              setPaywallOpen(false);
              return;
            }
          } catch {}
          setPaywallOpen(true);
        });
    void revisar();
    const t = setInterval(revisar, 8000);
    return () => {
      activo = false;
      clearInterval(t);
    };
  }, [llave, huella, consultarEstado]);

  useEffect(() => {
    if (vigente || !finPrueba) return;
    const t = setInterval(() => {
      const r = Math.max(0, Math.ceil((finPrueba - Date.now()) / 1000));
      setAhora(r);
      if (r <= 0) setPaywallOpen(true);
    }, 1000);
    return () => clearInterval(t);
  }, [finPrueba, vigente]);
  const restante = !vigente && finPrueba ? ahora : 0;
  const [aviso, setAviso] = useState<{ mensaje: string; ok: boolean } | null>(null);
  const fetchArrivals = useServerFn(getArrivals);
  const enviarReporte = useServerFn(reportarViaje);
  const claveArribos = `cuyobuss_arribos_${stop.code}`;
  const { data, refetch } = useQuery({
    queryKey: ["arribos", stop.code],
    queryFn: async () => {
      try {
        const r = await fetchArrivals({ data: { stopId: stop.code } });
        try {
          localStorage.setItem(claveArribos, JSON.stringify(r));
        } catch {}
        return r;
      } catch {
        // Sin conexión: mostramos los horarios guardados en el celular.
        const guardado = localStorage.getItem(claveArribos);
        if (guardado) {
          const g = JSON.parse(guardado) as { arribos?: Arrival[]; fuente?: string };
          return { arribos: g.arribos ?? [], fuente: "guardado" };
        }
        throw new Error("sin conexión y sin horarios guardados");
      }
    },
    refetchInterval: 60_000,
  });
  const reporte = useMutation({
    mutationFn: (linea: string) =>
      enviarReporte({ data: { stopId: stop.code, linea, llave: llave ?? "" } }),
    onSuccess: (res) => {
      setAviso({ mensaje: res.mensaje, ok: res.ok });
      if (res.ok) void refetch();
    },
    onError: () =>
      setAviso({ mensaje: "No pudimos registrar tu aviso. Probá de nuevo.", ok: false }),
  });
  const arribos: Arrival[] = data?.arribos ?? arribosBase(stop);
  const fuente = data?.fuente;
  const etiqueta =
    fuente === "horario"
      ? "Horarios oficiales"
      : fuente === "google"
        ? "Datos en vivo"
        : fuente === "guardado"
          ? "Sin conexión · horarios guardados"
          : "Buscando horarios";


  useEffect(() => {
    document.body.style.overflow = paywallOpen ? "hidden" : "auto";
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [paywallOpen]);


  return (
    <>
      <div className="shell">
        <header className="topbar">
          <div className="brand">
            <CuyobussLogo />
            <span>
              CUYOBUSS<small className="sub">Llegá antes</small>
            </span>
          </div>
          <div className="live">
            <span className="dot" />
            {etiqueta}
          </div>
        </header>

        <main>
          {restante > 0 && (
            <div className="trial-notice" role="status">
              <span><strong>Prueba de 9 días gratis</strong> · Te quedan {tiempoDePrueba(restante)}.</span>
              <Button
                type="button"
                className="logout trial-action"
                onClick={() => setPaywallOpen(true)}
              >
                Activar pase
              </Button>
            </div>
          )}
          <div className="eyebrow">Tu parada actual</div>
          <h1 className="stop-name"><ScrambleText key={stop.code} text={stop.nombre} active={!paywallOpen} /></h1>
          <div className="detail">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>
            {stop.zona} · {stop.sentido} · Actualizado ahora
          </div>

          <div className="section-title">
            <h2>Próximos arribos</h2>
            <span>{arribos.length} recorridos</span>
          </div>

          {aviso && (
            <div className={`ride-alert ${aviso.ok ? "ride-alert-success" : "ride-alert-warning"}`} role={aviso.ok ? "status" : "alert"}>
              <span className="ride-alert-icon" aria-hidden="true">{aviso.ok ? "✓" : "!"}</span>
              <span>{aviso.mensaje}</span>
            </div>
          )}

          <div id="busList">
            {arribos.map((b) => (
              <article className="bus-card" key={`${b.linea}-${b.destino}`}>
                <div className="route">{b.linea}</div>
                <div>
                  <div className="bus-line">Línea {b.linea} · Hacia</div>
                  <div className="dest">{b.destino}</div>
                  <button
                    type="button"
                    className="board-button"
                    disabled={reporte.isPending || !llave}
                    onClick={() => {
                      setAviso(null);
                      reporte.mutate(b.linea);
                    }}
                  >
                    {reporte.isPending ? "Enviando…" : `Me subí al ${b.linea}`}
                  </button>
                </div>
                <div>
                  <div className="mins">{b.minutos < 0 ? "—" : `${b.minutos} min`}</div>
                  <div className={`status status-${b.estado.toLowerCase().replace(" ", "-")}`}>
                    {b.estado === "Sin datos" ? "Buscando horario" : b.estado}
                  </div>
                  {b.reportado && b.desvio !== undefined && b.desvio !== 0 && (
                    <div className={`status reported-status ${b.desvio > 0 ? "reported-late" : "reported-early"}`}>
                      {b.desvio > 0 ? `+${b.desvio}` : b.desvio} min · avisado a bordo
                    </div>
                  )}
                  {b.minutosProximo >= 0 && (
                    <div className="status next-arrival">
                      después: {b.minutosProximo} min
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          <DestinationMap key={stop.code} stop={stop} />
        </main>

        <footer>
          © 2026 Cuyobuss · Hecho en San Juan · Información orientativa ·{" "}
          <button className="logout" type="button" onClick={() => supabase.auth.signOut()}>
            Salir
          </button>
        </footer>
      </div>

      <div
        className={`paywall${paywallOpen ? "" : " hidden"}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="offerTitle"
      >
        <div className="offer">
          <section className="story">
            <div className="story-brand">
              <CuyobussLogo className="mark logo-copy" />
              CUYOBUSS
            </div>
            <div className="kicker">Membresía Explorador</div>
            <h1 id="offerTitle"><NeonText active={paywallOpen} text="Que esperar el colectivo no sea prehistórico." /></h1>
            <p>
              Horarios claros para moverte por San Juan con menos incertidumbre y más tiempo para
              vos.
            </p>
            <svg className="dino" viewBox="0 0 220 130" fill="none" aria-hidden="true">
              <path
                d="M22 106c25-2 37-17 42-36 7-30 21-49 54-51 24-2 38 9 41 29 2 15 11 24 32 22-8 21-27 31-54 23-4 14-15 24-31 29"
                stroke="currentColor"
                strokeWidth="11"
                strokeLinecap="round"
              />
              <path
                d="m102 22-10-17 23 13m23 2 15-16-3 24M118 89v30m33-25 12 25M61 75 28 51"
                stroke="currentColor"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <circle cx="139" cy="39" r="4" fill="currentColor" />
            </svg>
          </section>

          <section className="plan">
            <div className="plan-label">Acceso completo</div>
            {!vigente && restante <= 0 && (
              <p className="trial-ended">Terminó tu prueba gratuita de 9 días. Activá tu pase para seguir usando Cuyobuss.</p>
            )}
            <div className="price">
              $1.300 <small>ARS / mes</small>
            </div>
            <p className="price-note">Menos que un pasaje al mes.</p>
            <p className="cancel">Cancelá cuando quieras, sin permanencia.</p>
            <ul className="benefits">
              <li>
                <span className="check">✓</span>
                <span>
                  <strong>Todos los recorridos</strong>
                  <br />
                  Consultá cualquier parada de San Juan.
                </span>
              </li>
              <li>
                <span className="check">✓</span>
                <span>
                  <strong>Arribos actualizados</strong>
                  <br />
                  Decidí cuándo salir, sin adivinar.
                </span>
              </li>
              <li>
                <span className="check">✓</span>
                <span>
                  <strong>Sin instalar aplicaciones</strong>
                  <br />
                  Acceso directo desde cualquier celular.
                </span>
              </li>
            </ul>
            <button className="btn" disabled={pagando || !llave} onClick={() => void empezarPago()}>
              {pagando ? "Abriendo Mercado Pago…" : "Pagar con Mercado Pago"}
            </button>
            {restante > 0 && (
              <Button className="secondary" onClick={() => setPaywallOpen(false)}>Continuar mi prueba gratis</Button>
            )}
            {mensajePago && <p className="auth-msg" role="status">{mensajePago}</p>}
            {pagoId && !vigente && (
              <button
                className="secondary"
                disabled={verificandoPago}
                onClick={async () => {
                  setVerificandoPago(true);
                  await verificarPago(pagoId);
                  setVerificandoPago(false);
                }}
              >
                {verificandoPago ? "Verificando…" : "Ya pagué · verificar ahora"}
              </button>
            )}
            <button className="secondary" onClick={() => setJubiladoAbierto((v) => !v)}>
              Mayores de 57 o jubilados · Pase gratuito
            </button>
            {jubiladoAbierto && (
              <div style={{ marginTop: 10 }}>
                <label className="auth-label" htmlFor="doc-jubilado">
                  Tu DNI o CUIL
                </label>
                <input
                  id="doc-jubilado"
                  className="auth-input"
                  inputMode="numeric"
                  autoComplete="off"
                  maxLength={13}
                  placeholder="Ej: 10234567"
                  value={documento}
                  onChange={(e) => setDocumento(e.target.value.replace(/\D/g, "").slice(0, 11))}
                />
                {jubiladoMsg && (
                  <p className="auth-msg" style={{ color: "#a63a22" }} role="alert">
                    {jubiladoMsg}
                  </p>
                )}
                <button
                  className="btn"
                  disabled={verificando || documento.length < 7}
                  style={{ width: "100%", opacity: verificando || documento.length < 7 ? 0.5 : 1 }}
                  onClick={() => void activarPaseJubilado()}
                >
                  {verificando ? "Verificando…" : "Verificar y activar pase"}
                </button>
                <p className="cancel">Un solo pase por documento. Verificación automática.</p>
              </div>
            )}
            <div className="secure">▣ Pago protegido · Acceso inmediato</div>
          </section>
        </div>
      </div>
    </>
  );
}
