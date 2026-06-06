const mongoose = require('mongoose');
const config = require('./config');

const connectDB = async () => {
    try {
        await mongoose.connect(config.mongoUri);
        console.log('✅ MongoDB conectada correctamente');
    } catch (error) {
        console.error('❌ Error al conectar MongoDB:', error.message);
        console.warn('⚠️  El servidor continuará sin base de datos. Algunas funciones no estarán disponibles.');
    }
};

module.exports = connectDB;
