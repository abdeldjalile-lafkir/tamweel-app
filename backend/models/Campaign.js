const mongoose = require('mongoose');

const CampaignSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'عنوان الحملة مطلوب'],
        trim: true,
        minlength: [5, 'العنوان يجب أن يكون على الأقل 5 أحرف'],
        maxlength: [100, 'العنوان لا يمكن أن يتجاوز 100 حرف']
    },
    description: {
        type: String,
        required: [true, 'وصف الحملة مطلوب'],
        trim: true,
        minlength: [20, 'الوصف يجب أن يكون على الأقل 20 حرف']
    },
    goalAmount: {
        type: Number,
        required: [true, 'الهدف المالي مطلوب'],
        min: [1000, 'الهدف المالي يجب أن يكون على الأقل 1000 دينار']
    },
    currentAmount: {
        type: Number,
        default: 0,
        min: 0
    },
    category: {
        type: String,
        enum: ['needy', 'creative', 'commercial', 'medical', 'educational', 'tarbawi'],
        required: [true, 'التصنيف مطلوب']
    },
    image: {
        type: String,
        default: 'default-campaign.jpg'
    },
    creator: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    wallet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Wallet'
    },
    status: {
        type: String,
        enum: ['active', 'funded', 'closed'],
        default: 'active'
    },
    featured: {
        type: Boolean,
        default: false
    },
    endDate: {
        type: Date,
        required: [true, 'تاريخ الانتهاء مطلوب'],
        validate: {
            validator: function(value) {
                return value > new Date();
            },
            message: 'تاريخ الانتهاء يجب أن يكون في المستقبل'
        }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Auto-update status when goal is reached
CampaignSchema.pre('save', function(next) {
    if (this.currentAmount >= this.goalAmount && this.status === 'active') {
        this.status = 'funded';
    }
    next();
});

// Virtual for percentage
CampaignSchema.virtual('percentage').get(function() {
    return Math.min((this.currentAmount / this.goalAmount) * 100, 100);
});

// Virtual for days remaining
CampaignSchema.virtual('daysRemaining').get(function() {
    const today = new Date();
    const end = new Date(this.endDate);
    const diffTime = end - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
});

// Ensure virtuals are included in JSON
CampaignSchema.set('toJSON', { virtuals: true });
CampaignSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Campaign', CampaignSchema);