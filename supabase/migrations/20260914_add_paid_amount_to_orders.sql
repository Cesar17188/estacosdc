-- Migración para añadir columna de abono / monto pagado en la tabla orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS paid_amount NUMERIC DEFAULT 0;

COMMENT ON COLUMN orders.paid_amount IS 'Monto parcial o total abonado/pagado para este pedido';
