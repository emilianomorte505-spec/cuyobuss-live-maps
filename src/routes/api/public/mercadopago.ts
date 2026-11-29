import { createFileRoute } from "@tanstack/react-router";
import { confirmarPagoPorId } from "@/lib/mercadopago.server";

/** Aviso de Mercado Pago: el pago siempre se verifica consultando a Mercado Pago. */
export const Route = createFileRoute("/api/public/mercadopago")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let id = url.searchParams.get("data.id") ?? url.searchParams.get("id");
        let tipo = url.searchParams.get("type") ?? url.searchParams.get("topic");
        try {
          const body = (await request.json()) as { type?: string; data?: { id?: string | number } };
          id = id ?? (body.data?.id != null ? String(body.data.id) : null);
          tipo = tipo ?? body.type ?? null;
        } catch {
          // Mercado Pago también envía avisos sin cuerpo JSON.
        }
        if (tipo !== "payment" || !id || !/^\d+$/.test(id)) return new Response("ok");

        try {
          await confirmarPagoPorId(id);
          return new Response("ok");
        } catch (error) {
          console.error("No se pudo confirmar el aviso de Mercado Pago", error);
          return new Response("retry", { status: 500 });
        }
      },
    },
  },
});
