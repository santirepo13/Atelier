const { queries, dbQuery } = require('../models/queries');

function getArtistId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

exports.getAll = async (req, res, next) => {
  try {
    const result = await dbQuery(queries.artists.get_all);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

exports.getById = async (req, res, next) => {
  const artistId = getArtistId(req.params.id);
  if (!artistId) return res.status(400).json({ error: 'ID de artista inválido' });

  try {
    const result = await dbQuery(queries.artists.get_by_id, [artistId]);
    if (!result.rows.length) {
      return res.status(404).json({ error: 'Artista no encontrado' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

exports.getProducts = async (req, res, next) => {
  const artistId = getArtistId(req.params.id);
  if (!artistId) return res.status(400).json({ error: 'ID de artista inválido' });

  try {
    const result = await dbQuery(queries.artists.get_products, [artistId]);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};
