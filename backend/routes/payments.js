const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Wallet = require('../models/Wallet');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const Pledge = require('../models/Pledge');
const Campaign = require('../models/Campaign');

const MIN_INVESTMENT = 500;
const MAX_INVESTMENT = 50000000;

router.post('/process', protect, async (req, res) => {
    try {
        const { campaignId, amount, cardNumber, expiryDate, cvv } = req.body;
        
        if (!campaignId || !amount || !cardNumber || !expiryDate || !cvv) {
            return res.status(400).json({ message: 'جميع الحقول مطلوبة' });
        }
        
        if (amount < MIN_INVESTMENT || amount > MAX_INVESTMENT) {
            return res.status(400).json({ 
                message: `المبلغ يجب أن يكون بين ${MIN_INVESTMENT} و ${MAX_INVESTMENT} DA` 
            });
        }
        
        const campaign = await Campaign.findById(campaignId);
        if (!campaign) {
            return res.status(404).json({ message: 'الحملة غير موجودة' });
        }
        
        await campaign.populate('creator', 'name email');
        
        if (campaign.creator._id.toString() === req.user._id.toString()) {
            return res.status(400).json({ message: 'لا يمكنك الاستثمار في حملتك الخاصة' });
        }
        
        if (campaign.status !== 'active') {
            return res.status(400).json({ message: 'الحملة غير نشطة' });
        }
        
        let userWallet = await Wallet.findOne({ ownerType: 'user', owner: req.user._id });
        if (!userWallet) {
            const { createPersonalWallet } = require('../config/cardService');
            userWallet = await createPersonalWallet(req.user);
        }
        
        const userCard = await Card.findOne({ wallet: userWallet._id, type: 'personal', isActive: true });
        if (!userCard) {
            return res.status(404).json({ message: 'بطاقتك غير موجودة' });
        }
        
        if (userCard.cardNumber !== cardNumber || 
            userCard.expiryDate !== expiryDate || 
            userCard.cvv !== cvv) {
            return res.status(400).json({ message: 'بيانات البطاقة غير صحيحة' });
        }
        
        if (userWallet.balance < amount) {
            return res.status(400).json({ 
                message: 'رصيدك غير كافي',
                required: amount,
                available: userWallet.balance
            });
        }
        
        let campaignWallet;
        if (campaign.wallet) {
            campaignWallet = await Wallet.findById(campaign.wallet);
        }
        
        if (!campaignWallet) {
            const { createCampaignWallet } = require('../config/cardService');
            campaignWallet = await createCampaignWallet(campaign);
            campaign.wallet = campaignWallet._id;
            await campaign.save();
        }
        
        userWallet.balance -= amount;
        await userWallet.save();
        
        campaignWallet.balance += amount;
        await campaignWallet.save();
        
        const pledge = await Pledge.create({
            user: req.user._id,
            campaign: campaign._id,
            amount,
            message: req.body.message || '',
            status: 'confirmed',
            paymentStatus: 'completed',
            isAnonymous: req.body.isAnonymous || false
        });
        
        const transaction = await Transaction.create({
            fromWallet: userWallet._id,
            toWallet: campaignWallet._id,
            fromUser: req.user._id,
            toUser: campaign.creator._id,
            campaign: campaign._id,
            pledge: pledge._id,
            amount,
            type: 'investment',
            status: 'completed',
            description: `استثمار في: ${campaign.title}`
        });
        
        pledge.transactionId = transaction._id;
        pledge.paidAt = new Date();
        await pledge.save();
        
        if (campaignWallet.balance >= campaign.goalAmount && campaign.status === 'active') {
            campaign.status = 'funded';
            await campaign.save();
        }
        
        res.json({
            message: 'تم الدفع بنجاح',
            pledge: {
                id: pledge._id,
                amount: pledge.amount,
                status: pledge.status,
                paymentStatus: pledge.paymentStatus,
                paidAt: pledge.paidAt
            },
            transaction: {
                id: transaction._id,
                amount: transaction.amount,
                type: transaction.type,
                status: transaction.status
            },
            remainingBalance: userWallet.balance
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;
