export const PRUEBA_DIAS = 9;
export const PRUEBA_SEGUNDOS = PRUEBA_DIAS * 24 * 60 * 60;

/** El inicio guardado no cambia al volver a entrar o cambiar de parada. */
export function segundosDePruebaRestantes(inicio: number, ahora: number) {
  if (!Number.isFinite(inicio) || inicio <= 0) return 0;
  return Math.max(0, Math.min(PRUEBA_SEGUNDOS, Math.ceil((inicio + PRUEBA_SEGUNDOS * 1000 - ahora) / 1000)));
}

export function tiempoDePrueba(restante: number) {
  if (restante >= 86400) {
    const dias = Math.ceil(restante / 86400);
    return `${dias} ${dias === 1 ? "día" : "días"}`;
  }
  if (restante >= 3600) {
    const horas = Math.ceil(restante / 3600);
    return `${horas} ${horas === 1 ? "hora" : "horas"}`;
  }
  const minutos = Math.max(1, Math.ceil(restante / 60));
  return `${minutos} ${minutos === 1 ? "minuto" : "minutos"}`;
}