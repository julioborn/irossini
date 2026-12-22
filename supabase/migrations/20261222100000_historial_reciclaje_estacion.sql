-- Historial de reciclaje para el playero: a qué socios les acreditó puntos
-- en su estación. SECURITY DEFINER porque socios no tiene (ni debe tener)
-- policy que deje a un playero leer la fila de un socio (el DNI es dato
-- sensible, ver 20260922101000_rls_policies.sql) — esta función evita abrir
-- esa puerta devolviendo SOLO nombre/apellido, nunca la fila completa.
create or replace function historial_reciclaje_estacion()
returns table (
  transaccion_id uuid,
  socio_nombre text,
  socio_apellido text,
  cantidad numeric,
  puntos numeric,
  creado_el timestamptz
)
language sql
security definer
stable
set search_path = public
as $$
  select
    t.id,
    s.nombre,
    s.apellido,
    ti.cantidad,
    lp.puntos_iniciales,
    t.creado_el
  from transacciones t
  join transaccion_items ti on ti.transaccion_id = t.id
  join productos p on p.id = ti.producto_id and p.tipo = 'reciclaje_plastico'
  left join socios s on s.id = t.socio_id
  left join lotes_puntos lp on lp.transaccion_id = t.id
  where t.estacion_id = auth_estacion_id()
    and t.estado = 'aprobada'
  order by t.creado_el desc
  limit 100;
$$;

revoke all on function historial_reciclaje_estacion() from public;
grant execute on function historial_reciclaje_estacion() to authenticated;
