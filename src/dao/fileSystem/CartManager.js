/**
 * CartManager - Capa DAO con persistencia en FileSystem
 * 
 * Gestiona operaciones CRUD de carritos de compra utilizando un archivo JSON
 * como almacenamiento persistente. Cada carrito contiene un array de productos
 * con referencia al ID del producto y su cantidad.
 * 
 * Estructura de un carrito:
 * {
 *   id: number,
 *   products: [{ product: number, quantity: number }, ...]
 * }
 * 
 * Archivo de datos: src/data/carts.json
 */

const fs = require('fs').promises;
const path = require('path');

// Ruta absoluta al archivo JSON de carritos
const DATA_FILE = path.join(__dirname, '..', '..', 'data', 'carts.json');

// Ruta al archivo de productos para simular "populate"
const PRODUCTS_FILE = path.join(__dirname, '..', '..', 'data', 'products.json');

class CartManager {
    // ───────────────────────────────────────────────
    // Métodos privados de utilidad
    // ───────────────────────────────────────────────

    /**
     * Lee y parsea el archivo JSON de carritos.
     * Si el archivo no existe o está corrupto, retorna un array vacío.
     * @returns {Promise<Array>} Array de carritos
     */
    async _readFile() {
        try {
            const data = await fs.readFile(DATA_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            if (error.code === 'ENOENT' || error instanceof SyntaxError) {
                return [];
            }
            throw error;
        }
    }

    /**
     * Escribe el array de carritos en el archivo JSON con formato legible.
     * @param {Array} carts - Array de carritos a persistir
     */
    async _writeFile(carts) {
        await fs.writeFile(DATA_FILE, JSON.stringify(carts, null, 2), 'utf-8');
    }

    /**
     * Lee todos los productos del archivo de productos.
     * Usado para simular "populate" al obtener un carrito.
     * @returns {Promise<Array>} Array de productos
     */
    async _readProducts() {
        try {
            const data = await fs.readFile(PRODUCTS_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            return [];
        }
    }

    /**
     * Genera un ID numérico automático basado en el máximo existente.
     * @param {Array} carts - Array actual de carritos
     * @returns {number} Nuevo ID único
     */
    _generateId(carts) {
        if (carts.length === 0) return 1;
        return Math.max(...carts.map((c) => c.id)) + 1;
    }

    /**
     * Busca un carrito por ID en el array y devuelve el carrito junto con su índice.
     * Lanza un error si no se encuentra.
     * @param {Array} carts - Array de carritos
     * @param {number} cartId - ID del carrito a buscar
     * @returns {{ cart: Object, index: number }} Carrito encontrado y su índice
     * @throws {Error} Si el carrito no existe
     */
    _findCartOrFail(carts, cartId) {
        const index = carts.findIndex((c) => c.id === cartId);
        if (index === -1) {
            const error = new Error(`Carrito con ID ${cartId} no encontrado`);
            error.statusCode = 404;
            throw error;
        }
        return { cart: carts[index], index };
    }

    // ───────────────────────────────────────────────
    // Métodos públicos CRUD
    // ───────────────────────────────────────────────

    /**
     * Crea un nuevo carrito vacío con un ID automático.
     * @returns {Promise<Object>} El carrito recién creado { id, products: [] }
     */
    async createCart() {
        const carts = await this._readFile();
        const newCart = {
            id: this._generateId(carts),
            products: [] // Inicializado con array vacío de productos
        };
        carts.push(newCart);
        await this._writeFile(carts);
        return newCart;
    }

    /**
     * Obtiene un carrito por su ID con productos completos (simula populate).
     * Cada entrada de producto en el carrito se enriquece con los datos
     * completos del producto (title, price, etc.) leídos de products.json.
     * 
     * @param {number|string} id - ID del carrito
     * @returns {Promise<Object>} Carrito con productos "populados"
     * @throws {Error} Si el carrito no existe
     */
    async getCartById(id) {
        const numericId = Number(id);
        if (isNaN(numericId)) {
            throw new Error(`ID de carrito inválido: "${id}". Debe ser un número.`);
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numericId);

        // Simular "populate": reemplazar el ID del producto por sus datos completos
        const allProducts = await this._readProducts();
        const populatedProducts = cart.products.map((item) => {
            const productData = allProducts.find((p) => p.id === item.product);
            return {
                product: productData || { id: item.product, error: 'Producto no encontrado' },
                quantity: item.quantity
            };
        });

        return {
            id: cart.id,
            products: populatedProducts
        };
    }

    /**
     * Agrega un producto al carrito. Si el producto ya existe en el carrito,
     * incrementa su cantidad en 1. Si no existe, lo agrega con cantidad 1.
     * 
     * @param {number|string} cartId - ID del carrito
     * @param {number|string} productId - ID del producto a agregar
     * @returns {Promise<Object>} El carrito actualizado
     * @throws {Error} Si el carrito no existe
     */
    async addProductToCart(cartId, productId) {
        const numCartId = Number(cartId);
        const numProductId = Number(productId);

        if (isNaN(numCartId)) {
            throw new Error(`ID de carrito inválido: "${cartId}"`);
        }
        if (isNaN(numProductId)) {
            throw new Error(`ID de producto inválido: "${productId}"`);
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numCartId);

        // Buscar si el producto ya está en el carrito
        const existingItem = cart.products.find((p) => p.product === numProductId);

        if (existingItem) {
            // Si ya existe, incrementar la cantidad
            existingItem.quantity += 1;
        } else {
            // Si no existe, agregar con cantidad 1
            cart.products.push({ product: numProductId, quantity: 1 });
        }

        await this._writeFile(carts);
        return cart;
    }

    /**
     * Elimina un producto específico del carrito.
     * 
     * @param {number|string} cartId - ID del carrito
     * @param {number|string} productId - ID del producto a eliminar
     * @returns {Promise<Object>} El carrito actualizado sin el producto
     * @throws {Error} Si el carrito no existe o el producto no está en el carrito
     */
    async removeProductFromCart(cartId, productId) {
        const numCartId = Number(cartId);
        const numProductId = Number(productId);

        if (isNaN(numCartId) || isNaN(numProductId)) {
            throw new Error('IDs de carrito y producto deben ser números válidos');
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numCartId);

        // Verificar que el producto exista en el carrito
        const productIndex = cart.products.findIndex((p) => p.product === numProductId);
        if (productIndex === -1) {
            const error = new Error(
                `Producto con ID ${numProductId} no encontrado en el carrito ${numCartId}`
            );
            error.statusCode = 404;
            throw error;
        }

        // Eliminar el producto del array
        cart.products.splice(productIndex, 1);
        await this._writeFile(carts);
        return cart;
    }

    /**
     * Reemplaza todos los productos del carrito con un nuevo array de productos.
     * Útil para actualizar el carrito completo desde el frontend.
     * 
     * @param {number|string} cartId - ID del carrito
     * @param {Array} products - Nuevo array de productos [{ product: id, quantity: n }, ...]
     * @returns {Promise<Object>} El carrito con los productos actualizados
     * @throws {Error} Si el carrito no existe o el formato de productos es inválido
     */
    async updateCart(cartId, products) {
        const numCartId = Number(cartId);
        if (isNaN(numCartId)) {
            throw new Error(`ID de carrito inválido: "${cartId}"`);
        }

        // Validar que products sea un array
        if (!Array.isArray(products)) {
            const error = new Error('El campo "products" debe ser un array');
            error.statusCode = 400;
            throw error;
        }

        // Validar estructura de cada item
        for (const item of products) {
            if (!item.product || !item.quantity || item.quantity < 1) {
                const error = new Error(
                    'Cada producto debe tener "product" (ID) y "quantity" (>= 1)'
                );
                error.statusCode = 400;
                throw error;
            }
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numCartId);

        // Reemplazar el array completo de productos
        cart.products = products.map((item) => ({
            product: Number(item.product),
            quantity: Number(item.quantity)
        }));

        await this._writeFile(carts);
        return cart;
    }

    /**
     * Actualiza la cantidad de un producto específico en el carrito.
     * 
     * @param {number|string} cartId - ID del carrito
     * @param {number|string} productId - ID del producto
     * @param {number} quantity - Nueva cantidad (debe ser >= 1)
     * @returns {Promise<Object>} El carrito actualizado
     * @throws {Error} Si el carrito/producto no existe o la cantidad es inválida
     */
    async updateProductQuantity(cartId, productId, quantity) {
        const numCartId = Number(cartId);
        const numProductId = Number(productId);
        const numQuantity = Number(quantity);

        if (isNaN(numCartId) || isNaN(numProductId)) {
            throw new Error('IDs de carrito y producto deben ser números válidos');
        }

        if (isNaN(numQuantity) || numQuantity < 1) {
            const error = new Error('La cantidad debe ser un número mayor o igual a 1');
            error.statusCode = 400;
            throw error;
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numCartId);

        // Buscar el producto en el carrito
        const item = cart.products.find((p) => p.product === numProductId);
        if (!item) {
            const error = new Error(
                `Producto con ID ${numProductId} no encontrado en el carrito ${numCartId}`
            );
            error.statusCode = 404;
            throw error;
        }

        // Actualizar la cantidad
        item.quantity = numQuantity;
        await this._writeFile(carts);
        return cart;
    }

    /**
     * Vacía todos los productos de un carrito (lo deja con array vacío).
     * El carrito sigue existiendo, solo se eliminan sus productos.
     * 
     * @param {number|string} cartId - ID del carrito a vaciar
     * @returns {Promise<Object>} El carrito vaciado
     * @throws {Error} Si el carrito no existe
     */
    async clearCart(cartId) {
        const numCartId = Number(cartId);
        if (isNaN(numCartId)) {
            throw new Error(`ID de carrito inválido: "${cartId}"`);
        }

        const carts = await this._readFile();
        const { cart } = this._findCartOrFail(carts, numCartId);

        // Vaciar el array de productos
        cart.products = [];
        await this._writeFile(carts);
        return cart;
    }

    // ───────────────────────────────────────────────
    // Aliases de compatibilidad (para controladores existentes)
    // ───────────────────────────────────────────────

    /** Alias de _readFile para listar todos los carritos */
    async getAll() {
        return this._readFile();
    }

    /** Alias de getCartById */
    async getById(id) {
        return this.getCartById(id);
    }

    /** Alias de createCart */
    async create() {
        return this.createCart();
    }

    /** Alias de addProductToCart */
    async addProduct(cartId, productId) {
        return this.addProductToCart(cartId, productId);
    }
}

module.exports = CartManager;
