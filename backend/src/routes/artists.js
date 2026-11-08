const express = require('express');
const artistsCtrl = require('../controllers/artists');

const router = express.Router();

router.get('/', artistsCtrl.getAll);
router.get('/:id/products', artistsCtrl.getProducts);
router.get('/:id', artistsCtrl.getById);

module.exports = router;
