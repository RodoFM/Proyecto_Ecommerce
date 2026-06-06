const express = require('express');
const router = express.Router();
const productsCtrl = require('../controllers/products.controller');
const viewsCtrl = require('../controllers/views.controller');
const catchAsync = require('../utils/catchAsync');

// Página principal redirige a productos
router.get('/', viewsCtrl.home);

// ---- Vistas de productos ----
// Listado con paginación
router.get('/productos', catchAsync(viewsCtrl.renderProducts));

// CRUD de productos (HTML con Handlebars) — rutas específicas ANTES de :id
router.get('/productos/create', productsCtrl.createForm);
router.post('/productos', catchAsync(productsCtrl.create));
router.get('/productos/edit/:id', catchAsync(productsCtrl.editForm));
router.put('/productos/:id', catchAsync(productsCtrl.update));
router.delete('/productos/:id', catchAsync(productsCtrl.delete));

// Detalle de producto — DESPUÉS de rutas específicas
router.get('/productos/:id', catchAsync(viewsCtrl.renderProductDetail));

// ---- Vistas de carrito ----
router.get('/cart', catchAsync(viewsCtrl.renderCart));
router.get('/cart/:cid', catchAsync(viewsCtrl.renderCartById));

module.exports = router;
