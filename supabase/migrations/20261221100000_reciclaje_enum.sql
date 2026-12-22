-- Nuevo tipo de producto para acumulación sin pago (reciclaje de botellas de
-- plástico). Se agrega en su propia migración porque un valor de enum recién
-- creado no puede usarse en la misma transacción en la que se lo agrega.
alter type tipo_producto add value 'reciclaje_plastico';
