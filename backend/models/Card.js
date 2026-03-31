const mongoose = require('mongoose');

const CardSchema = new mongoose.Schema({
    wallet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wallet',
        required: true
    },
    type: {
        type: String,
        enum: ['personal', 'campaign'],
        required: true
    },
    cardNumber: {
        type: String,
        required: true,
        unique: true,
        length: 16
    },
    expiryDate: {
        type: String,
        required: true
    },
    cvv: {
        type: String,
        required: true,
        length: 3
    },
    cardholderName: {
        type: String,
        required: true
    },
    cardType: {
        type: String,
        enum: ['visa', 'mastercard'],
        required: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

CardSchema.methods.getMaskedNumber = function() {
    return '**** **** **** ' + this.cardNumber.slice(-4);
};

module.exports = mongoose.model('Card', CardSchema);
