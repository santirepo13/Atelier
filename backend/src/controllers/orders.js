const { queries, dbQuery } = require('../models/queries');
const { pool } = require('../config/db');

exports.create = async (req, res, next) => {
  const { paymentMethod } = req.body;
  const validMethods = ['card', 'PSE', 'Efecty'];
  if (!validMethods.includes(paymentMethod)) {
    return res.status(400).json({ error: 'Método de pago no válido' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Get cart items and compute total from DB
    const cartResult = await client.query(queries.cart.get_items, [req.uid]);
    const items = cartResult.rows;
    if (items.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'El carrito está vacío' });
    }

    for (const item of items) {
      const productResult = await client.query(
        queries.products.get_by_id_for_update,
        [item.product_id]
      );
      const stock = Number(productResult.rows[0]?.stock || 0);
      if (stock <= 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'Producto agotado' });
      }
      if (Number(item.quantity) > stock) {
        await client.query('ROLLBACK');
        return res.status(409).json({ error: 'La cantidad solicitada supera la disponibilidad' });
      }
    }

    const total = items.reduce((sum, item) => sum + (item.precio * item.quantity), 0);

    // Insert order header
    const orderResult = await client.query(queries.orders.create, [req.uid, total, paymentMethod]);
    const orderId = orderResult.rows[0].id;

    // Insert order items (denormalized)
    for (const item of items) {
      await client.query(queries.orders.create_item, [
        orderId, item.product_id, item.nombre, item.precio, item.imagen, item.quantity
      ]);
    }

    // Clear cart
    await client.query(queries.cart.clear_cart, [req.uid]);

    await client.query('COMMIT');
    res.status(201).json({ orderId, status: 'pending' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Order creation failed:', err);
    next(err);
  } finally {
    client.release();
  }
};

exports.getOrders = async (req, res, next) => {
  try {
    const ordersResult = await dbQuery(queries.orders.get_orders, [req.uid]);
    const orders = ordersResult.rows;
    const orderIds = orders.map(order => order.id);
    const detailsResult = orderIds.length === 0
      ? { rows: [] }
      : await dbQuery(queries.orders.get_details, [orderIds, req.uid]);
    const detailsByOrderId = new Map();
    for (const detail of detailsResult.rows) {
      const items = detailsByOrderId.get(detail.order_id) || [];
      items.push(detail);
      detailsByOrderId.set(detail.order_id, items);
    }
    for (const order of orders) order.items = detailsByOrderId.get(order.id) || [];
    res.json(orders);
  } catch (err) { next(err); }
};

exports.getOrder = async (req, res, next) => {
  try {
    const orderResult = await dbQuery(queries.orders.get_order, [req.params.id, req.uid]);
    if (orderResult.rows.length === 0) return res.status(404).json({ error: 'Pedido no encontrado' });
    const order = orderResult.rows[0];
    const detailsResult = await dbQuery(queries.orders.get_details, [[order.id], req.uid]);
    order.items = detailsResult.rows;
    res.json(order);
  } catch (err) { next(err); }
};
