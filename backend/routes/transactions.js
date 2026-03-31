const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const Transaction = require('../models/Transaction');
const Campaign = require('../models/Campaign');

router.get('/my', protect, async (req, res) => {
  try {
    const { type, page = 1, limit = 20 } = req.query;

    const query = {
      $or: [
        { fromUser: req.user._id },
        { toUser: req.user._id }
      ]
    };

    if (type) {
      query.type = type;
    }

    const transactions = await Transaction.find(query)
      .populate('campaign', 'title')
      .populate('toUser', 'name')
      .populate('fromUser', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments(query);

    const formattedTransactions = transactions.map(t => ({
      id: t._id,
      amount: t.amount,
      type: t.type,
      status: t.status,
      description: t.description,
      createdAt: t.createdAt,
      isIncoming: t.toUser._id.toString() === req.user._id.toString(),
      otherParty: t.isIncoming
        ? (t.fromUser ? t.fromUser.name : 'مستخدم محذوف')
        : (t.toUser ? t.toUser.name : 'مستخدم محذوف'),
      campaign: t.campaign ? {
        id: t.campaign._id,
        title: t.campaign.title
      } : null
    }));

    res.json({
      transactions: formattedTransactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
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

    if (campaign.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'غير مصرح لك' });
    }

    const transactions = await Transaction.find({ campaign: campaign._id })
      .populate('fromUser', 'name')
      .sort({ createdAt: -1 });

    res.json({ transactions });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/global', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;

    const transactions = await Transaction.find({ type: 'investment', status: 'completed' })
      .populate('campaign', 'title image')
      .populate('fromUser', 'name')
      .populate('toUser', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Transaction.countDocuments({ type: 'investment', status: 'completed' });

    res.json({
      transactions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
