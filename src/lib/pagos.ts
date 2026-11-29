export const URL_PUBLICA = "https://cuyobuss-live-maps.lovable.app";
const HOST_VISTA_PREVIA = "id-preview--17863ebb-de9e-4043-bde4-95501106d2e6.lovable.app";
const URL_NOTIFICACION_PREVIA =
  "https://project--17863ebb-de9e-4043-bde4-95501106d2e6-dev.lovable.app/api/public/mercadopago";

/** Mercado Pago no acepta direcciones locales ni las URLs privadas del editor. */
export function urlsDePago(volverA: string, pagoId: string) {
  let ingresada: URL;
  try {
    ingresada = new URL(volverA);
  } catch {
    ingresada = new URL(URL_PUBLICA);
  }

  const publica = new URL(URL_PUBLICA);
  const esPublica = ingresada.protocol === "https:" && ingresada.host === publica.host;
  const esVistaPrevia = ingresada.protocol === "https:" && ingresada.host === HOST_VISTA_PREVIA;
  const retorno = new URL(
    `${ingresada.pathname}${ingresada.search}`,
    esPublica ? ingresada.origin : URL_PUBLICA,
  );
  retorno.searchParams.set("pago", pagoId);

  return {
    retorno: retorno.toString(),
    notificacion: esVistaPrevia
      ? URL_NOTIFICACION_PREVIA
      : `${URL_PUBLICA}/api/public/mercadopago`,
  };
}

/** El pase solo se habilita con el importe y la moneda exactos del pedido. */
export function importeYMonedaCoinciden(
  pago: { transaction_amount?: number; currency_id?: string },
  monto: number,
  moneda: string,
) {
  return pago.currency_id === moneda && Number(pago.transaction_amount) === monto;
}
