/**
 * Controlador de Vistas
 * 
 * Maneja la renderización de las vistas HTML con Handlebars.
 * Utiliza ProductManager y CartManager para obtener datos.
 */

// Persistencia intercambiable: FileSystem o MongoDB (ver src/dao/factory.js)
// const ProductManager = require('../dao/fileSystem/ProductManager'); // ← Backup FileSystem
// const CartManager = require('../dao/fileSystem/CartManager');       // ← Backup FileSystem
const { ProductDAO, CartDAO } = require('../dao/factory');

const productManager = new ProductDAO();
const cartManager = new CartDAO();

/**
 * GET /
 * Redirige la raíz a la lista de productos
 */
exports.home = (req, res) => {
    res.redirect('/productos');
};

/**
 * GET /productos
 * Renderiza el listado de productos con paginación, filtros y ordenamiento.
 */
exports.renderProducts = async (req, res) => {
    const { limit = 8, page = 1, query, sort } = req.query;

    const result = await productManager.getProducts({
        limit: parseInt(limit) || 8,
        page: parseInt(page) || 1,
        query,
        sort
    });

    // Construir queryString para mantener filtros en la paginación
    const params = new URLSearchParams();
    if (limit && limit != 8) params.set('limit', limit);
    if (query) params.set('query', query);
    if (sort) params.set('sort', sort);
    const queryString = params.toString();

    // Generar array de páginas para los indicadores numéricos
    const pages = [];
    for (let i = 1; i <= result.totalPages; i++) {
        pages.push({ number: i, active: i === result.page });
    }

    res.render('products', {
        title: 'Productos',
        products: result.payload,
        page: result.page,
        totalPages: result.totalPages,
        totalProducts: result.totalDocs || result.payload.length,
        hasPrevPage: result.hasPrevPage,
        hasNextPage: result.hasNextPage,
        prevPage: result.prevPage,
        nextPage: result.nextPage,
        pages,
        queryString,
        filters: (query || sort) ? { query, sort } : null
    });
};

/**
 * GET /productos/:id
 * Renderiza el detalle de un producto específico.
 */
exports.renderProductDetail = async (req, res, next) => {
    try {
        const product = await productManager.getProductById(req.params.id);
        res.render('productDetail', {
            title: product.title,
            product
        });
    } catch (error) {
        if (error.statusCode === 404) {
            const err = new Error('Producto no encontrado');
            err.status = 404;
            return next(err);
        }
        throw error;
    }
};

/**
 * GET /cart
 * Renderiza la página del carrito (sin carrito seleccionado).
 */
exports.renderCart = async (req, res) => {
    res.render('cart', {
        title: 'Mi Carrito',
        cartId: '',
        cart: null
    });
};

/**
 * GET /cart/:cid
 * Renderiza el carrito con sus productos populados.
 */
exports.renderCartById = async (req, res) => {
    try {
        const cart = await cartManager.getCartById(req.params.cid);

        // Calcular subtotales y total
        let cartTotal = 0;
        const productsWithSubtotal = cart.products.map(item => {
            const subtotal = (item.product.price || 0) * item.quantity;
            cartTotal += subtotal;
            return {
                product: item.product,
                quantity: item.quantity,
                subtotal: subtotal.toFixed(2)
            };
        });

        res.render('cart', {
            title: 'Carrito #' + cart.id,
            cartId: cart.id,
            cart: {
                id: cart.id,
                products: productsWithSubtotal
            },
            cartTotal: cartTotal.toFixed(2)
        });
    } catch (error) {
        res.render('cart', {
            title: 'Mi Carrito',
            cartId: req.params.cid,
            cart: null,
            error: error.message
        });
    }
};
