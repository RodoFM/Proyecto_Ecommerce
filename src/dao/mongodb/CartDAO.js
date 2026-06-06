/**
 * CartDAO — MongoDB (Mongoose)
 *
 * Implementa la misma interfaz que CartManager (FileSystem)
 * para intercambiarlos fácilmente.
 */
const Cart = require('../../models/cart.model');

class CartDAO {
    /**
     * Crea un carrito vacío.
     */
    async createCart() {
        const cart = await Cart.create({ products: [] });
        return cart.toObject();
    }

    /**
     * Obtiene un carrito por ID con productos populados.
     */
    async getCartById(id) {
        const cart = await Cart.findById(id)
            .populate('products.product')
            .lean();

        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }
        return cart;
    }

    /**
     * Agrega un producto al carrito. Si ya existe, incrementa cantidad.
     */
    async addProductToCart(cartId, productId) {
        const cart = await Cart.findById(cartId);
        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }

        const item = cart.products.find(
            (p) => p.product.toString() === productId.toString()
        );

        if (item) {
            item.quantity += 1;
        } else {
            cart.products.push({ product: productId, quantity: 1 });
        }

        await cart.save();
        return cart.toObject();
    }

    /**
     * Elimina un producto del carrito.
     */
    async removeProductFromCart(cartId, productId) {
        const cart = await Cart.findById(cartId);
        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }

        const idx = cart.products.findIndex(
            (p) => p.product.toString() === productId.toString()
        );
        if (idx === -1) {
            const err = new Error('El producto no está en el carrito');
            err.statusCode = 404;
            throw err;
        }

        cart.products.splice(idx, 1);
        await cart.save();
        return cart.toObject();
    }

    /**
     * Reemplaza todos los productos del carrito.
     */
    async updateCart(cartId, products) {
        const cart = await Cart.findById(cartId);
        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }

        if (!Array.isArray(products)) {
            const err = new Error('El campo products debe ser un array');
            err.statusCode = 400;
            throw err;
        }

        cart.products = products;
        await cart.save();
        return cart.toObject();
    }

    /**
     * Actualiza la cantidad de un producto en el carrito.
     */
    async updateProductQuantity(cartId, productId, quantity) {
        if (!quantity || quantity < 1) {
            const err = new Error('La cantidad debe ser >= 1');
            err.statusCode = 400;
            throw err;
        }

        const cart = await Cart.findById(cartId);
        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }

        const item = cart.products.find(
            (p) => p.product.toString() === productId.toString()
        );
        if (!item) {
            const err = new Error('El producto no está en el carrito');
            err.statusCode = 404;
            throw err;
        }

        item.quantity = quantity;
        await cart.save();
        return cart.toObject();
    }

    /**
     * Vacía el carrito (sin eliminarlo).
     */
    async clearCart(cartId) {
        const cart = await Cart.findById(cartId);
        if (!cart) {
            const err = new Error('Carrito no encontrado');
            err.statusCode = 404;
            throw err;
        }

        cart.products = [];
        await cart.save();
        return cart.toObject();
    }

    // ─── Aliases de compatibilidad ──────────────────────────────

    async getAll() {
        return Cart.find().lean();
    }

    async getById(id) {
        return this.getCartById(id);
    }

    async create() {
        return this.createCart();
    }

    async addProduct(cartId, productId) {
        return this.addProductToCart(cartId, productId);
    }
}

module.exports = CartDAO;
