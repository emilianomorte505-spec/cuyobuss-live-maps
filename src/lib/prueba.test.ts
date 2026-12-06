import { test } from "node:test";
import { strictEqual } from "node:assert";
import { PRUEBA_SEGUNDOS, segundosDePruebaRestantes } from "./prueba";

const inicio = Date.UTC(2026, 11, 6, 5, 34);
const dia = 24 * 60 * 60 * 1000;

test("la prueba gratuita dura nueve días completos", () => {
  strictEqual(PRUEBA_SEGUNDOS, 777600);
  strictEqual(segundosDePruebaRestantes(inicio, inicio), 777600);
  strictEqual(segundosDePruebaRestantes(inicio, inicio + 9 * dia - 1), 1);
});

test("volver al día siguiente conserva el inicio y no reinicia la prueba", () => {
  strictEqual(segundosDePruebaRestantes(inicio, inicio + dia), 691200);
  strictEqual(segundosDePruebaRestantes(inicio, inicio + 8 * dia), 86400);
});

test("al cumplirse nueve días termina el acceso gratuito", () => {
  strictEqual(segundosDePruebaRestantes(inicio, inicio + 9 * dia), 0);
  strictEqual(segundosDePruebaRestantes(inicio, inicio + 10 * dia), 0);
});