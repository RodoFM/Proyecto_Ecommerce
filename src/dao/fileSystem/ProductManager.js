/**
 * ProductManager - Capa DAO con persistencia en FileSystem
 * 
 * Gestiona operaciones CRUD de productos utilizando un archivo JSON como
 * almacenamiento persistente. Soporta paginación, filtros por categoría
 * y disponibilidad, y ordenamiento por precio.
 * 
 * Archivo de datos: src/data/products.json
 */

const fs = require('fs').promises;
const path = require('path');

// Ruta absoluta al archivo JSON de productos
const DATA_FILE = path.join(__dirname, '..', '..', 'data', 'products.json');

class ProductManager {
    // ───────────────────────────────────────────────
    // Métodos privados de utilidad
    // ───────────────────────────────────────────────

    /**
     * Lee y parsea el archivo JSON de productos.
     * Si el archivo no existe o está corrupto, retorna un array vacío.
     * @returns {Promise<Array>} Array de productos
     */
    async _readFile() {
        try {
            const data = await fs.readFile(DATA_FILE, 'utf-8');
            return JSON.parse(data);
        } catch (error) {
            // Si el archivo no existe o está vacío, retornamos array vacío
            if (error.code === 'ENOENT' || error instanceof SyntaxError) {
                return [];
            }
            throw error;
        }
    }

    /**
     * Escribe el array de productos en el archivo JSON con formato legible.
     * @param {Array} products - Array de productos a persistir
     */
    async _writeFile(products) {
        await fs.writeFile(DATA_FILE, JSON.stringify(products, null, 2), 'utf-8');
    }

    /**
     * Genera un ID numérico automático basado en el máximo existente.
     * @param {Array} products - Array actual de productos
     * @returns {number} Nuevo ID único
     */
    _generateId(products) {
        if (products.length === 0) return 1;
        return Math.max(...products.map((p) => p.id)) + 1;
    }

    // ───────────────────────────────────────────────
    // Métodos públicos CRUD
    // ───────────────────────────────────────────────

    /**
     * Obtiene productos con soporte para paginación, filtros y ordenamiento.
     * 
     * @param {Object} options - Opciones de consulta
     * @param {number} [options.limit=10] - Cantidad de productos por página
     * @param {number} [options.page=1] - Número de página (1-indexed)
     * @param {string} [options.query] - Filtro por categoría o disponibilidad ("available"/"unavailable")
     * @param {string} [options.sort] - Ordenamiento por precio: "asc" (menor a mayor) o "desc" (mayor a menor)
     * @returns {Promise<Object>} Objeto con productos paginados e info de paginación
     */
    async getProducts({ limit = 10, page = 1, query, sort } = {}) {
        let products = await this._readFile();

        // ── Filtros ──
        // Si query es "available" o "unavailable", filtra por stock > 0 o stock === 0
        // Si query es otro string, filtra por categoría (case-insensitive)
        if (query) {
            const q = query.toLowerCase().trim();
            if (q === 'available') {
                products = products.filter((p) => p.status === true && p.stock > 0);
            } else if (q === 'unavailable') {
                products = products.filter((p) => p.status === false || p.stock === 0);
            } else {
                // Filtrar por categoría (coincidencia parcial, case-insensitive)
                products = products.filter(
                    (p) => p.category && p.category.toLowerCase().includes(q)
                );
            }
        }

        // ── Ordenamiento por precio ──
        if (sort) {
            const sortLower = sort.toLowerCase();
            if (sortLower === 'asc') {
                products.sort((a, b) => a.price - b.price);
            } else if (sortLower === 'desc') {
                products.sort((a, b) => b.price - a.price);
            }
        }

        // ── Paginación ──
        const totalDocs = products.length;
        const totalPages = Math.ceil(totalDocs / limit) || 1;
        // Asegurar que la página esté dentro de rango válido
        const currentPage = Math.max(1, Math.min(page, totalPages));
        const offset = (currentPage - 1) * limit;
        const paginatedProducts = products.slice(offset, offset + limit);

        const hasPrevPage = currentPage > 1;
        const hasNextPage = currentPage < totalPages;

        return {
            status: 'success',
            payload: paginatedProducts,
            totalPages,
            prevPage: hasPrevPage ? currentPage - 1 : null,
            nextPage: hasNextPage ? currentPage + 1 : null,
            page: currentPage,
            hasPrevPage,
            hasNextPage,
            totalDocs
        };
    }

    /**
     * Obtiene un producto específico por su ID.
     * @param {number|string} id - ID del producto a buscar
     * @returns {Promise<Object|null>} El producto encontrado o null si no existe
     */
    async getProductById(id) {
        const numericId = Number(id);
        if (isNaN(numericId)) {
            throw new Error(`ID inválido: "${id}". Debe ser un número.`);
        }
        const products = await this._readFile();
        const product = products.find((p) => p.id === numericId);
        if (!product) {
            const error = new Error(`Producto con ID ${numericId} no encontrado`);
            error.statusCode = 404;
            throw error;
        }
        return product;
    }

    /**
     * Agrega un nuevo producto validando campos requeridos.
     * Genera un ID numérico automático.
     * 
     * Campos requeridos: title, description, code, price, category
     * Campos opcionales con defaults: status (true), stock (0), thumbnails ([])
     * 
     * @param {Object} productData - Datos del nuevo producto
     * @returns {Promise<Object>} El producto creado con su ID asignado
     * @throws {Error} Si faltan campos requeridos o el código ya existe
     */
    async addProduct(productData) {
        // Validar campos requeridos
        const requiredFields = ['title', 'description', 'code', 'price', 'category'];
        const missingFields = requiredFields.filter((field) => {
            const value = productData[field];
            return value === undefined || value === null || value === '';
        });

        if (missingFields.length > 0) {
            const error = new Error(
                `Campos requeridos faltantes: ${missingFields.join(', ')}`
            );
            error.statusCode = 400;
            throw error;
        }

        // Validar que el precio sea un número positivo
        if (typeof productData.price !== 'number' || productData.price < 0) {
            const error = new Error('El precio debe ser un número positivo');
            error.statusCode = 400;
            throw error;
        }

        const products = await this._readFile();

        // Validar que el código no esté duplicado
        const codeExists = products.some((p) => p.code === productData.code);
        if (codeExists) {
            const error = new Error(`Ya existe un producto con el código "${productData.code}"`);
            error.statusCode = 400;
            throw error;
        }

        // Construir el nuevo producto con valores por defecto
        const newProduct = {
            id: this._generateId(products),
            title: productData.title,
            description: productData.description,
            code: productData.code,
            price: productData.price,
            status: productData.status !== undefined ? productData.status : true,
            stock: productData.stock !== undefined ? productData.stock : 0,
            category: productData.category,
            thumbnails: productData.thumbnails || []
        };

        products.push(newProduct);
        await this._writeFile(products);
        return newProduct;
    }

    /**
     * Actualiza un producto existente por su ID.
     * No permite modificar el campo "id".
     * 
     * @param {number|string} id - ID del producto a actualizar
     * @param {Object} updateData - Campos a actualizar
     * @returns {Promise<Object>} El producto actualizado
     * @throws {Error} Si el producto no existe o se intenta modificar el ID
     */
    async updateProduct(id, updateData) {
        const numericId = Number(id);
        if (isNaN(numericId)) {
            throw new Error(`ID inválido: "${id}". Debe ser un número.`);
        }

        // No permitir modificar el ID del producto
        if ('id' in updateData) {
            const error = new Error('No se permite modificar el ID del producto');
            error.statusCode = 400;
            throw error;
        }

        const products = await this._readFile();
        const index = products.findIndex((p) => p.id === numericId);

        if (index === -1) {
            const error = new Error(`Producto con ID ${numericId} no encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Validar precio si se está actualizando
        if (updateData.price !== undefined) {
            if (typeof updateData.price !== 'number' || updateData.price < 0) {
                const error = new Error('El precio debe ser un número positivo');
                error.statusCode = 400;
                throw error;
            }
        }

        // Validar código duplicado si se está actualizando
        if (updateData.code !== undefined) {
            const codeExists = products.some(
                (p) => p.code === updateData.code && p.id !== numericId
            );
            if (codeExists) {
                const error = new Error(
                    `Ya existe otro producto con el código "${updateData.code}"`
                );
                error.statusCode = 400;
                throw error;
            }
        }

        // Mezclar datos existentes con los nuevos (spread), preservando el ID
        products[index] = { ...products[index], ...updateData, id: numericId };
        await this._writeFile(products);
        return products[index];
    }

    /**
     * Elimina un producto por su ID.
     * 
     * @param {number|string} id - ID del producto a eliminar
     * @returns {Promise<Object>} El producto eliminado
     * @throws {Error} Si el producto no existe
     */
    async deleteProduct(id) {
        const numericId = Number(id);
        if (isNaN(numericId)) {
            throw new Error(`ID inválido: "${id}". Debe ser un número.`);
        }

        const products = await this._readFile();
        const index = products.findIndex((p) => p.id === numericId);

        if (index === -1) {
            const error = new Error(`Producto con ID ${numericId} no encontrado`);
            error.statusCode = 404;
            throw error;
        }

        // Extraer el producto eliminado y guardar el array sin él
        const [deleted] = products.splice(index, 1);
        await this._writeFile(products);
        return deleted;
    }

    // ───────────────────────────────────────────────
    // Aliases de compatibilidad (para controladores existentes)
    // ───────────────────────────────────────────────

    /** Alias de getProducts para compatibilidad con el controlador */
    async getAll() {
        return this._readFile();
    }

    /** Alias de getProductById */
    async getById(id) {
        return this.getProductById(id);
    }

    /** Alias de addProduct */
    async create(productData) {
        return this.addProduct(productData);
    }

    /** Alias de updateProduct */
    async update(id, data) {
        return this.updateProduct(id, data);
    }

    /** Alias de deleteProduct */
    async delete(id) {
        return this.deleteProduct(id);
    }
}

module.exports = ProductManager;
