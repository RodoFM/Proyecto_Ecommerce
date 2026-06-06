const mongoose = require('mongoose');
const fs = require('fs').promises;
const path = require('path');

// Importar el modelo de Product
const Product = require('./src/models/product.model');

// URI de MongoDB
const MONGO_URI = 'mongodb://localhost:27017/ecommerce';

async function migrate() {
    try {
        console.log('🔄 Iniciando migración...');
        
        // 1. Conectar a MongoDB
        await mongoose.connect(MONGO_URI);
        console.log('✅ Conectado a MongoDB');
        
        // 2. Leer el archivo products.json
        const jsonPath = path.join(__dirname, 'src', 'data', 'products.json');
        const productsJSON = await fs.readFile(jsonPath, 'utf-8');
        const products = JSON.parse(productsJSON);
        console.log(`📦 Encontrados ${products.length} productos en JSON`);
        
        // 3. Limpiar productos: eliminar el campo 'id' (MongoDB usa '_id')
        const cleanProducts = products.map(p => {
            const { id, ...rest } = p;
            return rest;
        });
        
        // 4. Insertar en MongoDB
        const result = await Product.insertMany(cleanProducts);
        console.log(`✅ Migrados ${result.length} productos a MongoDB`);
        
        console.log('🎉 Migración completada exitosamente');
        
    } catch (error) {
        console.error('❌ Error en la migración:', error.message);
    } finally {
        // 5. Cerrar conexión
        await mongoose.connection.close();
        console.log('👋 Conexión cerrada');
        process.exit();
    }
}

// Ejecutar migración
migrate();