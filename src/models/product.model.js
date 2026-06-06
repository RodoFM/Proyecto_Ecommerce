/**
 * Modelo de Producto — Mongoose Schema
 */
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
    {
        title: { type: String, required: [true, 'El título es obligatorio'], trim: true },
        description: { type: String, required: [true, 'La descripción es obligatoria'], trim: true },
        code: {
            type: String,
            required: [true, 'El código es obligatorio'],
            unique: true,
            trim: true,
        },
        price: {
            type: Number,
            required: [true, 'El precio es obligatorio'],
            min: [0, 'El precio no puede ser negativo'],
        },
        status: { type: Boolean, default: true },
        stock: { type: Number, default: 0, min: 0 },
        category: { type: String, required: [true, 'La categoría es obligatoria'], trim: true },
        thumbnails: { type: [String], default: [] },
    },
    {
        timestamps: true,          // createdAt, updatedAt
        versionKey: false,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Virtual "id" que devuelve el _id como string (compatibilidad con FileSystem DAO)
productSchema.virtual('id').get(function () {
    return this._id.toHexString();
});

// Índice para búsquedas por categoría
productSchema.index({ category: 1 });

module.exports = mongoose.model('Product', productSchema);
