const mongoose = require('mongoose');

const PledgeSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    campaign: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Campaign',
        required: true
    },
    amount: {
        type: Number,
        required: [true, 'المبلغ مطلوب'],
        min: [10, 'الحد الأدنى للتبرع هو 10 دينار']
    },
    message: {
        type: String,
        maxlength: [200, 'الرسالة لا يمكن أن تتجاوز 200 حرف'],
        default: ''
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'cancelled'],
        default: 'pending'
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'completed', 'failed'],
        default: 'pending'
    },
    transactionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction'
    },
    paidAt: {
        type: Date
    },
    isAnonymous: {
        type: Boolean,
        default: false
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Update campaign amount when pledge is confirmed
PledgeSchema.post('save', async function() {
    if (this.status === 'confirmed') {
        const Campaign = mongoose.model('Campaign');
        const campaign = await Campaign.findById(this.campaign);
        if (campaign && campaign.status === 'active') {
            campaign.currentAmount += this.amount;
            await campaign.save();
        }
    }
});

module.exports = mongoose.model('Pledge', PledgeSchema);