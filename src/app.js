const express = require('express');
const { engine } = require('express-handlebars');
const methodOverride = require('method-override');
const path = require('path');
const http = require('http');
const { Server } = require('socket.io');

// Configuración
const config = require('./config/config');
const connectDB = require('./config/db');

// Rutas
const productsRouter = require('./routes/products.router');
const cartsRouter = require('./routes/carts.router');
const viewsRouter = require('./routes/views.router');

// Middlewares de error
const { notFound, errorHandler } = require('./middlewares/errorHandler');

// Inicializar Express y HTTP server
const app = express();
const server = http.createServer(app);

// Inicializar Socket.io
const io = new Server(server);

// Conectar a MongoDB solo si la persistencia es 'mongo' o 'mongodb'
const persistence = (config.persistence || 'fs').toLowerCase();
if (persistence === 'mongo' || persistence === 'mongodb') {
    connectDB();
    console.log('✅ MongoDB conectado');
} else {
    console.log('ℹ️  Persistencia FileSystem — MongoDB no requerido');
}

// ---- Middlewares ----
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride('_method'));
app.use(express.static(path.join(__dirname, 'public')));

// ---- Motor de vistas (Handlebars) ----
app.engine('handlebars', engine({
    defaultLayout: 'main',
    layoutsDir: path.join(__dirname, 'views', 'layouts'),
    helpers: {
        gt: (a, b) => a > b,
        eq: (a, b) => a === b,
        multiply: (a, b) => (a * b).toFixed(2),
    }
}));
app.set('view engine', 'handlebars');
app.set('views', path.join(__dirname, 'views'));

// ---- Hacer io accesible en las rutas ----
app.set('io', io);

// ---- Rutas ----
app.use('/api/products', productsRouter);
app.use('/api/carts', cartsRouter);
app.use('/', viewsRouter);

// ---- Manejo de errores ----
app.use(notFound);
app.use(errorHandler);

// ---- Socket.io eventos ----
io.on('connection', (socket) => {
    console.log('🔌 Cliente conectado:', socket.id);

    socket.on('disconnect', () => {
        console.log('❌ Cliente desconectado:', socket.id);
    });
});

// ---- Iniciar servidor ----
const PORT = config.port;
server.listen(PORT, () => {
    console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
    console.log(`📦 Entorno: ${config.nodeEnv}`);
});

module.exports = { app, server, io };
