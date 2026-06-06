const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/carts.controller');
const catchAsync = require('../utils/catchAsync');

// API REST endpoints (JSON) — montado en /api/carts

// POST /api/carts — Crear un nuevo carrito
router.post('/', catchAsync(ctrl.apiCreate));

// GET /api/carts/:cid — Obtener un carrito por ID
router.get('/:cid', catchAsync(ctrl.apiGetById));

// POST /api/carts/:cid/products/:pid — Agregar producto al carrito
router.post('/:cid/products/:pid', catchAsync(ctrl.apiAddProduct));

// DELETE /api/carts/:cid/products/:pid — Eliminar producto del carrito
router.delete('/:cid/products/:pid', catchAsync(ctrl.apiRemoveProduct));

// PUT /api/carts/:cid — Actualizar carrito completo (reemplazar productos)
router.put('/:cid', catchAsync(ctrl.apiUpdateCart));

// PUT /api/carts/:cid/products/:pid — Actualizar cantidad de un producto
router.put('/:cid/products/:pid', catchAsync(ctrl.apiUpdateProductQuantity));

// DELETE /api/carts/:cid — Vaciar el carrito
router.delete('/:cid', catchAsync(ctrl.apiClearCart));

module.exports = router;
