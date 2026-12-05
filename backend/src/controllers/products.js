const { queries, dbQuery } = require('../models/queries');

function isValidProductId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return false;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0;
}

exports.getAll = async (req, res, next) => {
  try {
    const result = await dbQuery(queries.products.get_all);
    res.json(result.rows);
  } catch (err) { next(err); }
};

exports.getById = async (req, res, next) => {
  try {
    if (!isValidProductId(req.params.id)) {
      return res.status(400).json({ error: 'ID de producto inválido' });
    }
    const result = await dbQuery(queries.products.get_by_id, [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Producto no encontrado' });
    res.json(result.rows[0]);
  } catch (err) { next(err); }
};
