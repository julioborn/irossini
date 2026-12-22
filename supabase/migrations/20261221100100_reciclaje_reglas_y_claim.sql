-- Reciclaje de botellas: acumulación de puntos sin pago. Reusa transacciones /
-- transaccion_items / lotes_puntos (el ledger ya es agnóstico del origen del
-- punto), solo hace falta poder representar una "venta" por cantidad de
-- unidades en vez de por monto, y resolver su valor en pesos.

alter table transaccion_items add column cantidad numeric(10, 3);

-- Nullable: el camino de combustible sigue derivando el valor del punto de
-- `monto` (sin tocar packages/core/src/puntos) y nunca completa esta columna.
-- Para reciclaje, define cuántos pesos de descuento representa cada unidad
-- (ej.: cada botella), separado de cuántos puntos otorga.
alter table reglas_acumulacion add column valor_pesos_por_unidad numeric(12, 4);

-- Único camino para reclamar Y acreditar un canje de reciclaje: a diferencia
-- del flujo de combustible (reclamo vía asociar_socio_a_transaccion, puntos
-- recién al confirmarse el pago por el webhook de MP), acá no hay pago que
-- esperar, así que reclamo y acreditación ocurren atómicamente en la misma
-- función. SECURITY DEFINER porque lotes_puntos no tiene (ni debe tener)
-- policy de insert para 'authenticated' — ver 20260922101000_rls_policies.sql.
create or replace function reclamar_y_acreditar_reciclaje(p_transaccion_id uuid)
returns numeric
language plpgsql
security definer
set search_path = public
as $$
declare
  v_transaccion transacciones%rowtype;
  v_item transaccion_items%rowtype;
  v_producto_tipo tipo_producto;
  v_red_id uuid;
  v_regla reglas_acumulacion%rowtype;
  v_puntos numeric(12, 2);
  v_valor_unitario numeric(12, 6);
  v_vence_el timestamptz;
  v_emitido_el timestamptz := now();
begin
  select ti.* into v_item
  from transaccion_items ti
  where ti.transaccion_id = p_transaccion_id
  limit 1;

  if not found then
    raise exception 'La transacción no tiene ítems';
  end if;

  select p.tipo into v_producto_tipo from productos p where p.id = v_item.producto_id;

  -- Guarda crítica: sin esto, esta función podría usarse para "reclamar" una
  -- transacción de combustible y saltearse el pago por Mercado Pago.
  if not found or v_producto_tipo is distinct from 'reciclaje_plastico' then
    raise exception 'Esta transacción no es un canje de reciclaje válido';
  end if;

  if v_item.cantidad is null or v_item.cantidad <= 0 then
    raise exception 'La transacción no tiene una cantidad válida';
  end if;

  update transacciones
  set socio_id = auth.uid(), estado = 'aprobada', confirmada_el = v_emitido_el
  where id = p_transaccion_id
    and estado = 'pendiente'
    and socio_id is null
  returning * into v_transaccion;

  if not found then
    raise exception 'No se pudo reclamar este canje (ya reclamado, no pendiente, o inexistente)';
  end if;

  select e.red_id into v_red_id from estaciones e where e.id = v_transaccion.estacion_id;

  -- Misma prioridad que resolverRegla() en packages/core/src/puntos/reglas-acumulacion.ts:
  -- estación+producto > estación+tipo > red+producto > red+tipo.
  select r.* into v_regla
  from reglas_acumulacion r
  where r.red_id = v_red_id
    and (r.estacion_id = v_transaccion.estacion_id or r.estacion_id is null)
    and (r.producto_id = v_item.producto_id or r.tipo_producto = v_producto_tipo)
    and r.vigente_desde <= v_emitido_el
    and (r.vigente_hasta is null or r.vigente_hasta >= v_emitido_el)
  order by
    (case when r.estacion_id = v_transaccion.estacion_id then 2 else 0 end
     + case when r.producto_id = v_item.producto_id then 1 else 0 end) desc
  limit 1;

  if not found then
    raise exception 'No hay una regla de acumulación vigente para este producto';
  end if;

  -- puntos_por_peso se reinterpreta acá como "puntos por unidad" (por botella).
  v_puntos := round(v_item.cantidad * v_regla.puntos_por_peso * v_regla.multiplicador, 2);

  if v_puntos <= 0 then
    raise exception 'La cantidad cargada no genera puntos';
  end if;

  -- $/punto congelado al emitir, igual que en emitirLotesParaTransaccion — acá
  -- derivado del valor en pesos configurado por unidad, no de un monto pagado.
  v_valor_unitario := coalesce(v_regla.valor_pesos_por_unidad * v_item.cantidad / v_puntos, 0);
  v_vence_el := v_emitido_el + (v_regla.dias_vencimiento_puntos || ' days')::interval;

  insert into lotes_puntos (
    socio_id, estacion_emisora_id, transaccion_id,
    puntos_iniciales, puntos_disponibles, valor_unitario, emitido_el, vence_el
  ) values (
    v_transaccion.socio_id, v_transaccion.estacion_id, v_transaccion.id,
    v_puntos, v_puntos, v_valor_unitario, v_emitido_el, v_vence_el
  );

  return v_puntos;
end;
$$;

revoke all on function reclamar_y_acreditar_reciclaje(uuid) from public;
grant execute on function reclamar_y_acreditar_reciclaje(uuid) to authenticated;
