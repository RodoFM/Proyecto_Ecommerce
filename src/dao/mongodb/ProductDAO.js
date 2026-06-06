/**
 * ProductDAO — MongoDB (Mongoose)
 *
 * Implementa la misma interfaz que ProductManager (FileSystem)
 * para intercambiarlos fácilmente.
 */
const Product = require('../../models/product.model');

class ProductDAO {
    /**
     * Obtiene productos con paginación, filtros y ordenamiento.
     * @param {Object} options - { limit, page, query, sort }
     */
    async getProducts({ limit = 10, page = 1, query, sort } = {}) {
        const filter = {};

        if (query) {
            if (query === 'available') {
                filter.status = true;
            } else if (query === 'unavailable') {
                filter.status = false;
            } else {
                // Filtrar por categoría (case-insensitive)
                filter.category = new RegExp(`^${query}$`, 'i');
            }
        }

        const sortOption = {};
        if (sort === 'asc') sortOption.price = 1;
        else if (sort === 'desc') sortOption.price = -1;

        const options = {
            page: parseInt(page) || 1,
            limit: parseInt(limit) || 10,
            sort: Object.keys(sortOption).length ? sortOption : undefined,
            lean: true,
        };

        // Usar mongoose-paginate o manual
        const skip = (options.page - 1) * options.limit;
        const [products, totalDocs] = await Promise.all([
            Product.find(filter)
                .sort(options.sort)
                .skip(skip)
                .limit(options.limit)
                .lean(),
            Product.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(totalDocs / options.limit) || 1;
        const hasPrevPage = options.page > 1;
        const hasNextPage = options.page < totalPages;

        return {
            payload: products,
            totalDocs,
            totalPages,
            page: options.page,
            hasPrevPage,
            hasNextPage,
            prevPage: hasPrevPage ? options.page - 1 : null,
            nextPage: hasNextPage ? options.page + 1 : null,
        };
    }

    /**
     * Obtiene un producto por su ID.
     */
    async getProductById(id) {
        const product = await Product.findById(id).lean();
        if (!product) {
            const err = new Error('Producto no encontrado');
            err.statusCode = 404;
            throw err;
        }
        return product;
    }

    /**
     * Agrega un nuevo producto.
     */
    async addProduct(data) {
        try {
            const product = await Product.create(data);
            return product.toObject();
        } catch (error) {
            // Duplicate key (code único)
            if (error.code === 11000) {
                const err = new Error(`Ya existe un producto con el código "${data.code}"`);
                err.statusCode = 400;
                throw err;
            }
            // Validation errors
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((e) => e.message);
                const err = new Error(messages.join('. '));
                err.statusCode = 400;
                throw err;
            }
            throw error;
        }
    }

    /**
     * Actualiza un producto existente.
     */
    async updateProduct(id, data) {
        // No permitir cambiar _id
        delete data._id;
        delete data.id;

        try {
            const product = await Product.findByIdAndUpdate(id, data, {
                new: true,
                runValidators: true,
                lean: true,
            });
            if (!product) {
                const err = new Error('Producto no encontrado');
                err.statusCode = 404;
                throw err;
            }
            return product;
        } catch (error) {
            if (error.statusCode) throw error;
            if (error.code === 11000) {
                const err = new Error(`Ya existe un producto con el código "${data.code}"`);
                err.statusCode = 400;
                throw err;
            }
            if (error.name === 'ValidationError') {
                const messages = Object.values(error.errors).map((e) => e.message);
                const err = new Error(messages.join('. '));
                err.statusCode = 400;
                throw err;
            }
            throw error;
        }
    }

    /**
     * Elimina un producto por su ID.
     */
    async deleteProduct(id) {
        const result = await Product.findByIdAndDelete(id);
        if (!result) {
            const err = new Error('Producto no encontrado');
            err.statusCode = 404;
            throw err;
        }
        return { deleted: true };
    }

    // ─── Aliases de compatibilidad con ProductManager ───────────

    async getAll() {
        const products = await Product.find().lean();
        return products;
    }

    async getById(id) {
        return this.getProductById(id);
    }

    async create(data) {
        return this.addProduct(data);
    }

    async update(id, data) {
        return this.updateProduct(id, data);
    }

    async delete(id) {
        return this.deleteProduct(id);
    }
}

module.exports = ProductDAO;
