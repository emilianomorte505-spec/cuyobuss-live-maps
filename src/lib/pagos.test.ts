import { describe, test } from "node:test";
import { strictEqual } from "node:assert";
import { importeYMonedaCoinciden, urlsDePago } from "./pagos";

describe("Cobro del pase de $1.600", () => {
  test("acepta exactamente $1.600 ARS", () => {
    strictEqual(
      importeYMonedaCoinciden({ transaction_amount: 1600, currency_id: "ARS" }, 1600, "ARS"),
      true,
    );
  });

  test("no activa el pase con un importe menor", () => {
    strictEqual(
      importeYMonedaCoinciden({ transaction_amount: 1500, currency_id: "ARS" }, 1600, "ARS"),
      false,
    );
  });

  test("no activa el pase con otra moneda", () => {
    strictEqual(
      importeYMonedaCoinciden({ transaction_amount: 1600, currency_id: "USD" }, 1600, "ARS"),
      false,
    );
  });

  test("conserva la parada y agrega el identificador al volver de pagar", () => {
    const urls = urlsDePago("https://cuyobuss-live-maps.lovable.app/p/centro", "orden-123");
    strictEqual(
      urls.retorno,
      "https://cuyobuss-live-maps.lovable.app/p/centro?pago=orden-123",
    );
    strictEqual(
      urls.notificacion,
      "https://cuyobuss-live-maps.lovable.app/api/public/mercadopago",
    );
  });

  test("usa la dirección pública al volver desde la vista previa privada", () => {
    const urls = urlsDePago(
      "https://id-preview--17863ebb-de9e-4043-bde4-95501106d2e6.lovable.app/p/centro",
      "orden-123",
    );
    strictEqual(
      urls.retorno,
      "https://cuyobuss-live-maps.lovable.app/p/centro?pago=orden-123",
    );
    strictEqual(
      urls.notificacion,
      "https://project--17863ebb-de9e-4043-bde4-95501106d2e6-dev.lovable.app/api/public/mercadopago",
    );
  });

  test("nunca usa una dirección externa para volver del cobro", () => {
    const urls = urlsDePago("https://ejemplo.com/robar", "orden-123");
    strictEqual(
      urls.retorno,
      "https://cuyobuss-live-maps.lovable.app/robar?pago=orden-123",
    );
  });
});
