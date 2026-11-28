DROP POLICY IF EXISTS "Reportes visibles para todos" ON public.reportes_viaje;
REVOKE SELECT ON public.reportes_viaje FROM anon;
CREATE POLICY "Ver mis reportes" ON public.reportes_viaje FOR SELECT TO authenticated USING (auth.uid() = usuario_id OR public.has_role(auth.uid(), 'admin'::app_role));