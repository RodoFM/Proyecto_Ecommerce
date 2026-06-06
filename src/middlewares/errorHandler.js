const config = require('../config/config');

const notFound = (req, res, next) => {
    const error = new Error(`Ruta no encontrada: ${req.originalUrl}`);
    error.status = 404;
    next(error);
};

const errorHandler = (err, req, res, next) => {
    const statusCode = err.status || 500;
    const message = err.message || 'Error interno del servidor';

    console.error(`[ERROR ${statusCode}] ${message}`);
    if (config.nodeEnv === 'development') {
        console.error(err.stack);
    }

    // Si la petición espera JSON (API)
    if (req.originalUrl.startsWith('/api/')) {
        return res.status(statusCode).json({
            status: 'error',
            error: message,
            ...(config.nodeEnv === 'development' && { stack: err.stack }),
        });
    }

    // Para vistas HTML
    res.status(statusCode).render('error', {
        title: `Error ${statusCode}`,
        statusCode,
        message,
        stack: config.nodeEnv === 'development' ? err.stack : null,
    });
};

module.exports = { notFound, errorHandler };
