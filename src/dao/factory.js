/**
 * DAO Factory
 *
 * Permite cambiar entre FileSystem y MongoDB como capa de persistencia.
 * Se controla con la variable de entorno PERSISTENCE (por defecto: 'fs').
 *
 * Valores válidos:
 *   PERSISTENCE=fs          → usa archivos JSON (sin MongoDB)
 *   PERSISTENCE=mongo       → usa Mongoose + MongoDB
 *   PERSISTENCE=mongodb     → usa Mongoose + MongoDB
 */

const config = require('../config/config');

let ProductDAO;
let CartDAO;

const persistence = (config.persistence || 'fs').toLowerCase();

if (persistence === 'mongo' || persistence === 'mongodb') {
    ProductDAO = require('./mongodb/ProductDAO');
    CartDAO = require('./mongodb/CartDAO');
    console.log('📦 Persistencia: MongoDB');
} else {
    ProductDAO = require('./fileSystem/ProductManager');
    CartDAO = require('./fileSystem/CartManager');
    console.log('📦 Persistencia: FileSystem (JSON)');
}

module.exports = {
    ProductDAO,
    CartDAO,
    persistence,
};