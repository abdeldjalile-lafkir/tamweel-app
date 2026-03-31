const mongoose = require('mongoose');

const WalletSchema = new mongoose.Schema({
    ownerType: {
        type: String,
        enum: ['user', 'campaign'],
        required: true
    },
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        refPath: 'ownerType'
    },
    balance: {
        type: Number,
        default: 0,
        min: 0
    },
    currency: {
        type: String,
        default: 'DA'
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

WalletSchema.index({ ownerType: 1, owner: 1 }, { unique: true });

WalletSchema.methods.addBalance = async function(amount) {
    if (amount <= 0) throw new Error('المبلغ يجب أن يكون أكبر من صفر');
    this.balance += amount;
    return await this.save();
};

WalletSchema.methods.deductBalance = async function(amount) {
    if (amount <= 0) throw new Error('المبلغ يجب أن يكون أكبر من صفر');
    if (this.balance < amount) throw new Error('الرصيد غير كافي');
    this.balance -= amount;
    return await this.save();
};

module.exports = mongoose.model('Wallet', WalletSchema);
