/**
 * Modelo de Carrito — Mongoose Schema
 */
const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema(
    {
        products: [
            {
                product: {
                    type: mongoose.Schema.Types.ObjectId,
                    ref: 'Product',
                    required: true,
                },
                quantity: { type: Number, default: 1, min: 1 },
            },
        ],
    },
    {
        timestamps: true,
        versionKey: false,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Virtual "id"
cartSchema.virtual('id').get(function () {
    return this._id.toHexString();
});

module.exports = mongoose.model('Cart', cartSchema);
