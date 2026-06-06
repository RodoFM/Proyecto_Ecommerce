const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/products.controller');
const catchAsync = require('../utils/catchAsync');

// API REST endpoints (JSON) — montado en /api/products
router.get('/', catchAsync(ctrl.apiGetAll));
router.get('/:pid', catchAsync(ctrl.apiGetById));
router.post('/', catchAsync(ctrl.apiCreate));
router.put('/:pid', catchAsync(ctrl.apiUpdate));
router.delete('/:pid', catchAsync(ctrl.apiDelete));

module.exports = router;
