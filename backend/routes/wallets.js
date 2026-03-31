const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Wallet = require('../models/Wallet');
const Card = require('../models/Card');
const Transaction = require('../models/Transaction');
const Campaign = require('../models/Campaign');
const { loadBalance, getWalletWithCard } = require('../config/cardService');

const MIN_WITHDRAWAL = 100;
const MAX_INVESTMENT = 50000000;
const MIN_INVESTMENT = 500;

router.get('/my', protect, async (req, res) => {
  try {
    let result = await getWalletWithCard('user', req.user._id);

    if (!result) {
      const { createPersonalWallet } = require('../config/cardService');
      const wallet = await createPersonalWallet(req.user);
      const card = await Card.findOne({ wallet: wallet._id });
      result = { wallet, card };
    }

    res.json({
      wallet: result.wallet,
      card: {
        id: result.card._id,
        type: result.card.type,
        maskedNumber: result.card.getMaskedNumber(),
        expiryDate: result.card.expiryDate,
        cardType: result.card.cardType,
        cardholderName: result.card.cardholderName
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/campaign/:campaignId', protect, async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.campaignId);
    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    const result = await getWalletWithCard('campaign', campaign._id);
    if (!result) {
      return res.status(404).json({ message: 'محفظة الحملة غير موجودة' });
    }

    const isCreator = campaign.creator.toString() === req.user._id.toString();

    res.json({
      wallet: result.wallet,
      card: isCreator ? {
        id: result.card._id,
        type: result.card.type,
        cardNumber: result.card.cardNumber,
        expiryDate: result.card.expiryDate,
        cvv: result.card.cvv,
        cardType: result.card.cardType,
        cardholderName: result.card.cardholderName,
        maskedNumber: result.card.getMaskedNumber()
      } : {
        id: result.card._id,
        type: result.card.type,
        maskedNumber: result.card.getMaskedNumber(),
        cardType: result.card.cardType
      },
      isCreator,
      canWithdraw: campaign.status === 'funded' || campaign.status === 'closed'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/load-balance', protect, async (req, res) => {
  try {
    const { amount } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'المبلغ يجب أن يكون أكبر من صفر' });
    }

    const wallet = await Wallet.findById(req.user.personalWallet);
    if (!wallet) {
      return res.status(404).json({ message: 'المحفظة غير موجودة' });
    }

    await loadBalance(wallet._id, amount);

    await Transaction.create({
      fromWallet: null,
      toWallet: wallet._id,
      fromUser: null,
      toUser: req.user._id,
      amount,
      type: 'load',
      status: 'completed',
      description: 'إضافة رصيد تجريبي'
    });

    res.json({ message: 'تم إضافة الرصيد بنجاح', balance: wallet.balance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/withdraw', protect, async (req, res) => {
  try {
    const { campaignId, amount } = req.body;

    if (!amount || amount < MIN_WITHDRAWAL) {
      return res.status(400).json({ message: `الحد الأدنى للسحب هو ${MIN_WITHDRAWAL} DA` });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    if (campaign.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'غير مصرح لك بهذا الإجراء' });
    }

    if (campaign.status !== 'funded' && campaign.status !== 'closed') {
      return res.status(400).json({ message: 'لا يمكن السحب إلا بعد انتهاء الحملة' });
    }

    const campaignWallet = await Wallet.findById(campaign.wallet);
    if (!campaignWallet || campaignWallet.balance < amount) {
      return res.status(400).json({ message: 'رصيد الحملة غير كافي' });
    }

    const userWallet = await Wallet.findById(req.user.personalWallet);

    campaignWallet.balance -= amount;
    await campaignWallet.save();

    userWallet.balance += amount;
    await userWallet.save();

    await Transaction.create({
      fromWallet: campaignWallet._id,
      toWallet: userWallet._id,
      fromUser: req.user._id,
      toUser: req.user._id,
      campaign: campaign._id,
      amount,
      type: 'withdrawal',
      status: 'completed',
      description: `سحب من حملة: ${campaign.title}`
    });

    res.json({
      message: 'تم السحب بنجاح',
      newBalance: campaignWallet.balance,
      personalBalance: userWallet.balance
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
