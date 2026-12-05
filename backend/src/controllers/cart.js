const { queries, dbQuery } = require('../models/queries');
const { pool } = require('../config/db');

exports.getItems = async (req, res, next) => {
  try {
    const result = await dbQuery(queries.cart.get_items, [req.uid]);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.addItem = async (req, res, next) => {
  let client;
  try {
    const { productId, quantity } = req.body;
    if (!Number.isSafeInteger(productId) || productId < 1 ||
        !Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: 'Datos inválidos' });
    }
    client = await pool.connect();
    await client.query('BEGIN');

    const prod = await client.query(queries.products.get_by_id_for_update, [productId]);
    if (prod.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Producto no encontrado' });
    }
    const stock = Number(prod.rows[0].stock);
    if (stock <= 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Producto agotado' });
    }

    const currentCart = await client.query(queries.cart.get_items, [req.uid]);
    const currentItem = currentCart.rows.find(item => Number(item.product_id) === productId);
    const requestedTotal = Number(currentItem?.quantity || 0) + quantity;
    if (requestedTotal > stock) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'La cantidad solicitada supera la disponibilidad' });
    }

    const result = await client.query(queries.cart.add_item, [req.uid, productId, quantity]);
    await client.query('COMMIT');
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (client) await client.query('ROLLBACK');
    next(err);
  } finally {
    client?.release();
  }
};

exports.updateItem = async (req, res, next) => {
  let client;
  try {
    const { quantity } = req.body;
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      return res.status(400).json({ error: 'La cantidad debe ser mayor o igual a 1' });
    }
    client = await pool.connect();
    await client.query('BEGIN');

    const cartResult = await client.query(queries.cart.get_items, [req.uid]);
    const currentItem = cartResult.rows.find(item => String(item.id) === String(req.params.itemId));
    if (!currentItem) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item no encontrado' });
    }

    const prod = await client.query(queries.products.get_by_id_for_update, [currentItem.product_id]);
    const stock = Number(prod.rows[0]?.stock || 0);
    if (stock <= 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Producto agotado' });
    }
    if (quantity > stock) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'La cantidad solicitada supera la disponibilidad' });
    }

    const result = await client.query(queries.cart.update_item, [req.params.itemId, quantity, req.uid]);
    if (result.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item no encontrado' });
    }
    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (err) {
    if (client) await client.query('ROLLBACK');
    next(err);
  } finally {
    client?.release();
  }
};

exports.deleteItem = async (req, res, next) => {
  try {
    const result = await dbQuery(queries.cart.delete_item, [req.params.itemId, req.uid]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Item no encontrado' });
    res.json({ success: true });
  } catch (err) { next(err); }
};

exports.getTotal = async (req, res, next) => {
  try {
    const result = await dbQuery(queries.cart.get_total, [req.uid]);
    res.json({ total: Number(result.rows[0]?.total) || 0 });
  } catch (err) { next(err); }
};
