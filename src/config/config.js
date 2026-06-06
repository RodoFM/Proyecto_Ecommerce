const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: process.env.PORT || 8080,
    mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ecommerce',
    persistence: process.env.PERSISTENCE || 'fs',
};
