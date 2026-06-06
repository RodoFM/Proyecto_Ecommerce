/**
 * Controlador de Carritos
 * 
 * Maneja los endpoints API REST para la gestión de carritos de compra.
 * Utiliza CartManager y ProductManager (FileSystem DAO) para persistencia.
 */

// Persistencia intercambiable: FileSystem o MongoDB (ver src/dao/factory.js)
// const CartManager = require('../dao/fileSystem/CartManager');   // ← Backup FileSystem
// const ProductManager = require('../dao/fileSystem/ProductManager'); // ← Backup FileSystem
const { ProductDAO, CartDAO } = require('../dao/factory');

const cartManager = new CartDAO();
const productManager = new ProductDAO();

/**
 * POST /api/carts
 * Crea un nuevo carrito vacío.
 */
exports.apiCreate = async (req, res) => {
    try {
        const cart = await cartManager.createCart();
        res.status(201).json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * GET /api/carts/:cid
 * Obtiene un carrito por su ID con productos populados.
 */
exports.apiGetById = async (req, res) => {
    try {
        const cart = await cartManager.getCartById(req.params.cid);
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * POST /api/carts/:cid/products/:pid
 * Agrega un producto al carrito. Si ya existe, incrementa la cantidad.
 * Valida que el producto exista antes de agregarlo.
 */
exports.apiAddProduct = async (req, res) => {
    try {
        // Validar que el producto exista antes de agregarlo al carrito
        await productManager.getProductById(req.params.pid);

        const cart = await cartManager.addProductToCart(req.params.cid, req.params.pid);
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * DELETE /api/carts/:cid/products/:pid
 * Elimina un producto específico del carrito.
 */
exports.apiRemoveProduct = async (req, res) => {
    try {
        const cart = await cartManager.removeProductFromCart(req.params.cid, req.params.pid);
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * PUT /api/carts/:cid
 * Reemplaza todos los productos del carrito con un nuevo array.
 * Body: { products: [{ product: id, quantity: n }, ...] }
 */
exports.apiUpdateCart = async (req, res) => {
    try {
        const { products } = req.body;

        if (!products) {
            return res.status(400).json({
                status: 'error',
                error: 'Se requiere el campo "products" en el body'
            });
        }

        // Validar que todos los productos existan
        for (const item of products) {
            await productManager.getProductById(item.product);
        }

        const cart = await cartManager.updateCart(req.params.cid, products);
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * PUT /api/carts/:cid/products/:pid
 * Actualiza la cantidad de un producto específico en el carrito.
 * Body: { quantity: n }
 */
exports.apiUpdateProductQuantity = async (req, res) => {
    try {
        const { quantity } = req.body;

        if (quantity === undefined || quantity === null) {
            return res.status(400).json({
                status: 'error',
                error: 'Se requiere el campo "quantity" en el body'
            });
        }

        const cart = await cartManager.updateProductQuantity(
            req.params.cid,
            req.params.pid,
            quantity
        );
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * DELETE /api/carts/:cid
 * Vacía todos los productos del carrito (el carrito sigue existiendo).
 */
exports.apiClearCart = async (req, res) => {
    try {
        const cart = await cartManager.clearCart(req.params.cid);
        res.json({ status: 'success', payload: cart });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};
