const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Card = require('../models/Card');
const Wallet = require('../models/Wallet');
const Campaign = require('../models/Campaign');

router.get('/my', protect, async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ ownerType: 'user', owner: req.user._id });

    if (!wallet) {
      const { createPersonalWallet } = require('../config/cardService');
      wallet = await createPersonalWallet(req.user);
    }

    let card = await Card.findOne({ wallet: wallet._id, type: 'personal', isActive: true });
    if (!card) {
      return res.status(404).json({ message: 'البطاقة غير موجودة' });
    }

    res.json({
      id: card._id,
      type: card.type,
      cardNumber: card.cardNumber,
      expiryDate: card.expiryDate,
      cvv: card.cvv,
      cardType: card.cardType,
      cardholderName: card.cardholderName,
      maskedNumber: card.getMaskedNumber(),
      balance: wallet.balance
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/campaign/:campaignId', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.campaignId);
    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    const wallet = await Wallet.findOne({ ownerType: 'campaign', owner: campaign._id });
    if (!wallet) {
      return res.status(404).json({ message: 'محفظة الحملة غير موجودة' });
    }

    const card = await Card.findOne({ wallet: wallet._id, type: 'campaign', isActive: true });
    if (!card) {
      return res.status(404).json({ message: 'بطاقة الحملة غير موجودة' });
    }

    res.json({
      id: card._id,
      type: card.type,
      maskedNumber: card.getMaskedNumber(),
      cardType: card.cardType,
      balance: wallet.balance
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
