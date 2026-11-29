CREATE TABLE public.pagos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  llave text NOT NULL,
  monto numeric NOT NULL,
  moneda text NOT NULL DEFAULT 'ARS',
  estado text NOT NULL DEFAULT 'pending',
  preferencia_id text,
  mp_pago_id text UNIQUE,
  intento integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.pagos TO service_role;
ALTER TABLE public.pagos ENABLE ROW LEVEL SECURITY;
CREATE INDEX pagos_llave_idx ON public.pagos(llave);
CREATE INDEX pagos_estado_idx ON public.pagos(estado);
CREATE TRIGGER pagos_updated_at BEFORE UPDATE ON public.pagos FOR EACH ROW EXECUTE FUNCTION public.tocar_updated_at();

CREATE OR REPLACE FUNCTION public.confirmar_pago_aprobado(
  p_pago_id uuid,
  p_mp_payment_id text,
  p_monto numeric,
  p_email text DEFAULT NULL,
  p_nombre text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_llave text;
BEGIN
  UPDATE public.pagos
  SET estado = 'paid', mp_pago_id = p_mp_payment_id, updated_at = now()
  WHERE id = p_pago_id AND estado = 'pending'
  RETURNING llave INTO v_llave;

  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.clientes (
    llave, origen, email, nombre, monto, mp_pago_id, pagado_en, vence
  ) VALUES (
    v_llave, 'mercadopago', p_email, p_nombre, p_monto, p_mp_payment_id, now(), now() + interval '30 days'
  )
  ON CONFLICT (llave) DO UPDATE SET
    origen = 'mercadopago',
    email = COALESCE(EXCLUDED.email, public.clientes.email),
    nombre = COALESCE(EXCLUDED.nombre, public.clientes.nombre),
    monto = EXCLUDED.monto,
    mp_pago_id = EXCLUDED.mp_pago_id,
    pagado_en = now(),
    vence = GREATEST(now(), public.clientes.vence) + interval '30 days';

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.confirmar_pago_aprobado(uuid, text, numeric, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirmar_pago_aprobado(uuid, text, numeric, text, text) TO service_role;