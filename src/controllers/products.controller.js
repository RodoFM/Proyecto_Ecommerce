/**
 * Controlador de Productos
 * 
 * Maneja tanto las vistas HTML como los endpoints API REST.
 * Utiliza ProductManager (FileSystem DAO) para persistencia.
 */

// Persistencia intercambiable: FileSystem o MongoDB (ver src/dao/factory.js)
// const ProductManager = require('../dao/fileSystem/ProductManager'); // ← Backup FileSystem
const { ProductDAO } = require('../dao/factory');
const productManager = new ProductDAO();

// ---- API REST (JSON) ----

/**
 * GET /api/products
 * Obtiene productos con paginación, filtros y ordenamiento.
 * Query params: limit, page, query, sort
 */
exports.apiGetAll = async (req, res) => {
    try {
        const { limit = 10, page = 1, query, sort } = req.query;

        const result = await productManager.getProducts({
            limit: parseInt(limit) || 10,
            page: parseInt(page) || 1,
            query,
            sort
        });

        // Construir prevLink y nextLink con los query params actuales
        const baseUrl = `${req.protocol}://${req.get('host')}${req.baseUrl}`;
        const buildLink = (targetPage) => {
            const params = new URLSearchParams();
            params.set('page', targetPage);
            params.set('limit', parseInt(limit) || 10);
            if (query) params.set('query', query);
            if (sort) params.set('sort', sort);
            return `${baseUrl}?${params.toString()}`;
        };

        res.json({
            status: 'success',
            payload: result.payload,
            totalPages: result.totalPages,
            prevPage: result.prevPage,
            nextPage: result.nextPage,
            page: result.page,
            hasPrevPage: result.hasPrevPage,
            hasNextPage: result.hasNextPage,
            prevLink: result.hasPrevPage ? buildLink(result.prevPage) : null,
            nextLink: result.hasNextPage ? buildLink(result.nextPage) : null
        });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * GET /api/products/:pid
 * Obtiene un producto por su ID.
 */
exports.apiGetById = async (req, res) => {
    try {
        const product = await productManager.getProductById(req.params.pid);
        res.json({ status: 'success', payload: product });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * POST /api/products
 * Crea un nuevo producto. Valida campos requeridos.
 * Campos requeridos: title, description, code, price, category
 */
exports.apiCreate = async (req, res) => {
    try {
        const product = await productManager.addProduct(req.body);

        // Emitir evento de Socket.io si está disponible
        const io = req.app.get('io');
        if (io) {
            io.emit('productAdded', product);
            console.log('🔥 EVENTO EMITIDO:', product.title);
        }

        res.status(201).json({ status: 'success', payload: product });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * PUT /api/products/:pid
 * Actualiza un producto existente por su ID.
 */
exports.apiUpdate = async (req, res) => {
    try {
        const product = await productManager.updateProduct(req.params.pid, req.body);
        res.json({ status: 'success', payload: product });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

/**
 * DELETE /api/products/:pid
 * Elimina un producto por su ID.
 */
exports.apiDelete = async (req, res) => {
    try {
        await productManager.deleteProduct(req.params.pid);

        // Emitir evento de Socket.io si está disponible
        const io = req.app.get('io');
        if (io) {
            io.emit('productDeleted', req.params.pid);
        }

        res.json({ status: 'success', message: 'Producto eliminado' });
    } catch (error) {
        const statusCode = error.statusCode || 500;
        res.status(statusCode).json({ status: 'error', error: error.message });
    }
};

// ---- Vistas HTML (compatibilidad) ----

exports.getAll = async (req, res) => {
    try {
        const products = await productManager.getAll();
        res.render('productos/list', { productos: products, title: 'Listado de Productos' });
    } catch (error) {
        throw error;
    }
};

exports.createForm = (req, res) => {
    res.render('productos/create', { errors: {}, data: {}, title: 'Nuevo Producto' });
};

exports.create = async (req, res) => {
    try {
        const product = await productManager.addProduct(req.body);

        // Emitir evento de Socket.io
        const io = req.app.get('io');
        if (io) io.emit('productAdded', product);

        res.redirect('/productos');
    } catch (error) {
        if (error.statusCode === 400) {
            return res.render('productos/create', {
                errors: { general: error.message },
                data: req.body,
                title: 'Nuevo Producto',
            });
        }
        throw error;
    }
};

exports.editForm = async (req, res, next) => {
    try {
        const producto = await productManager.getProductById(req.params.id);
        res.render('productos/edit', { producto, errors: {}, title: 'Editar Producto' });
    } catch (error) {
        if (error.statusCode === 404) {
            const err = new Error('Producto no encontrado');
            err.status = 404;
            return next(err);
        }
        throw error;
    }
};

exports.update = async (req, res, next) => {
    try {
        await productManager.updateProduct(req.params.id, req.body);
        res.redirect('/productos');
    } catch (error) {
        if (error.statusCode === 400) {
            const producto = { ...req.body, id: req.params.id };
            return res.render('productos/edit', {
                producto,
                errors: { general: error.message },
                title: 'Editar Producto',
            });
        }
        if (error.statusCode === 404) {
            const err = new Error('Producto no encontrado');
            err.status = 404;
            return next(err);
        }
        throw error;
    }
};

exports.delete = async (req, res, next) => {
    try {
        await productManager.deleteProduct(req.params.id);

        // Emitir evento de Socket.io
        const io = req.app.get('io');
        if (io) io.emit('productDeleted', req.params.id);

        res.redirect('/productos');
    } catch (error) {
        if (error.statusCode === 404) {
            const err = new Error('Producto no encontrado');
            err.status = 404;
            return next(err);
        }
        throw error;
    }
};
