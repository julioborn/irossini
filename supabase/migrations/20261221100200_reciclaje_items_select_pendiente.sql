-- Mismo motivo que transacciones_select_pendiente_sin_reclamar (ver
-- 20260922101100_transacciones_claim.sql): el socio necesita ver el ítem de
-- una transacción pendiente y sin reclamar para mostrar el resumen antes de
-- confirmar. El flujo de combustible nunca necesitó esto porque /pagar/[id]
-- solo muestra `monto` (vive en transacciones); el de reciclaje muestra
-- `cantidad`, que vive en transaccion_items.
create policy transaccion_items_select_pendiente_sin_reclamar on transaccion_items for select
  using (
    exists (
      select 1 from transacciones t
      where t.id = transaccion_items.transaccion_id
        and t.estado = 'pendiente'
        and t.socio_id is null
    )
  );
