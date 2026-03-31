const express = require('express');
const router = express.Router();
const Pledge = require('../models/Pledge');
const Campaign = require('../models/Campaign');
const { protect } = require('../middleware/auth');

// @route   POST /api/pledges
// @desc    Create a new pledge (donation)
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { campaignId, amount, message, isAnonymous } = req.body;

    // Validate campaign exists
    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    // Check if campaign is active
    if (campaign.status !== 'active') {
      return res.status(400).json({ message: 'هذه الحملة غير متاحة للتبرع حالياً' });
    }

    // Check if campaign has ended
    if (new Date(campaign.endDate) < new Date()) {
      return res.status(400).json({ message: 'انتهت فترة التبرع لهذه الحملة' });
    }

    // Validate amount
    if (amount < 10) {
      return res.status(400).json({ message: 'الحد الأدنى للتبرع هو 10 دينار' });
    }

    // Create pledge
    const pledge = await Pledge.create({
      user: req.user._id,
      campaign: campaignId,
      amount,
      message: message || '',
      isAnonymous: isAnonymous || false,
      status: 'confirmed' // Auto-confirm for simplicity
    });

    // Update campaign current amount
    campaign.currentAmount += amount;
    await campaign.save();

    // Populate user info
    await pledge.populate('user', 'name');

    res.status(201).json({
      message: 'تم تبرعك بنجاح! شكراً لدعمك',
      pledge
    });
  } catch (error) {
    console.error('Create pledge error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] });
    }

    res.status(500).json({ message: 'حدث خطأ في إنشاء التبرع' });
  }
});

// @route   GET /api/pledges/user/my
// @desc    Get current user's pledges
// @access  Private
router.get('/user/my', protect, async (req, res) => {
  try {
    const pledges = await Pledge.find({ user: req.user._id, status: 'confirmed' })
      .populate('campaign', 'title image description')
      .sort('-createdAt');

    res.json(pledges);
  } catch (error) {
    console.error('Get user pledges error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب تبرعاتك' });
  }
});

// @route   GET /api/pledges/campaign/:campaignId
// @desc    Get pledges for a specific campaign
// @access  Public
router.get('/campaign/:campaignId', async (req, res) => {
  try {
    const pledges = await Pledge.find({
      campaign: req.params.campaignId,
      status: 'confirmed'
    })
      .populate('user', 'name')
      .sort('-createdAt')
      .limit(50);

    // Hide anonymous users' names
    const formattedPledges = pledges.map(pledge => ({
      amount: pledge.amount,
      message: pledge.message,
      createdAt: pledge.createdAt,
      user: pledge.isAnonymous ? { name: 'متبرع مجهول' } : pledge.user
    }));

    res.json(formattedPledges);
  } catch (error) {
    console.error('Get campaign pledges error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب التبرعات' });
  }
});

// @route   GET /api/pledges/stats
// @desc    Get global stats
// @access  Public
router.get('/stats/global', async (req, res) => {
  try {
    const totalRaised = await Pledge.aggregate([
      { $match: { status: 'confirmed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const totalCampaigns = await Campaign.countDocuments();
    const activeCampaigns = await Campaign.countDocuments({ status: 'active' });
    const fundedCampaigns = await Campaign.countDocuments({ status: 'funded' });

    const totalBackers = await Pledge.distinct('user', { status: 'confirmed' });

    res.json({
      totalRaised: totalRaised[0]?.total || 0,
      totalCampaigns,
      activeCampaigns,
      fundedCampaigns,
      totalBackers: totalBackers.length
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب الإحصائيات' });
  }
});

module.exports = router;
