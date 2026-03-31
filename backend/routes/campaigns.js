const express = require('express');
const router = express.Router();
const Campaign = require('../models/Campaign');
const Pledge = require('../models/Pledge');
const { protect, admin } = require('../middleware/auth');
const { createCampaignWallet } = require('../config/cardService');

// @route   GET /api/campaigns
// @desc    Get all campaigns with filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { category, featured, status, search, limit = 20, page = 1 } = req.query;
    let filter = {};

    // Apply filters
    if (category && category !== 'all') filter.category = category;
    if (featured === 'true') filter.featured = true;
    if (status) filter.status = status;

    // Search by title
    if (search) {
      filter.title = { $regex: search, $options: 'i' };
    }

    // Calculate skip for pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    const Wallet = require('../models/Wallet');
    
    const campaigns = await Campaign.find(filter)
      .populate('creator', 'name email')
      .sort('-createdAt')
      .skip(skip)
      .limit(parseInt(limit));

    const campaignsWithBalance = await Promise.all(campaigns.map(async (campaign) => {
      const campaignObj = campaign.toObject();
      if (campaign.wallet) {
        const wallet = await Wallet.findById(campaign.wallet);
        campaignObj.currentAmount = wallet ? wallet.balance : 0;
      } else {
        campaignObj.currentAmount = 0;
      }
      return campaignObj;
    }));

    const total = await Campaign.countDocuments(filter);

    res.json({
      campaigns: campaignsWithBalance,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Get campaigns error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب الحملات' });
  }
});

// @route   GET /api/campaigns/featured
// @desc    Get featured campaigns
// @access  Public
router.get('/featured', async (req, res) => {
  try {
    const campaigns = await Campaign.find({ featured: true, status: 'active' })
      .populate('creator', 'name')
      .limit(6)
      .sort('-createdAt');

    res.json(campaigns);
  } catch (error) {
    console.error('Get featured campaigns error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب الحملات المميزة' });
  }
});

// @route   GET /api/campaigns/user/my
// @desc    Get current user's campaigns
// @access  Private
router.get('/user/my', protect, async (req, res) => {
  try {
    const Wallet = require('../models/Wallet');
    
    const campaigns = await Campaign.find({ creator: req.user._id })
      .sort('-createdAt');

    const campaignsWithBalance = await Promise.all(campaigns.map(async (campaign) => {
      const campaignObj = campaign.toObject();
      if (campaign.wallet) {
        const wallet = await Wallet.findById(campaign.wallet);
        campaignObj.currentAmount = wallet ? wallet.balance : 0;
      } else {
        campaignObj.currentAmount = 0;
      }
      return campaignObj;
    }));

    res.json(campaignsWithBalance);
  } catch (error) {
    console.error('Get user campaigns error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب حملاتك' });
  }
});

// @route   GET /api/campaigns/:id
// @desc    Get single campaign by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id)
      .populate('creator', 'name email');

    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    const Wallet = require('../models/Wallet');
    let walletBalance = 0;
    if (campaign.wallet) {
      const wallet = await Wallet.findById(campaign.wallet);
      if (wallet) walletBalance = wallet.balance;
    }

    // Get recent pledges for this campaign
    const recentPledges = await Pledge.find({ campaign: campaign._id, status: 'confirmed' })
      .populate('user', 'name')
      .sort('-createdAt')
      .limit(10);

    res.json({
      ...campaign.toJSON(),
      currentAmount: walletBalance,
      recentPledges
    });
  } catch (error) {
    console.error('Get campaign error:', error);

    if (error.name === 'CastError') {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    res.status(500).json({ message: 'حدث خطأ في جلب الحملة' });
  }
});

// @route   POST /api/campaigns
// @desc    Create a new campaign
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { title, description, goalAmount, category, image, endDate } = req.body;

    // Validate required fields
    if (!title || !description || !goalAmount || !category || !endDate) {
      return res.status(400).json({ message: 'جميع الحقول المطلوبة يجب تعبئتها' });
    }

    const campaign = await Campaign.create({
      title,
      description,
      goalAmount,
      category,
      image: image || 'default-campaign.jpg',
      endDate,
      creator: req.user._id
    });

    if (!campaign.wallet) {
        await createCampaignWallet(campaign);
    }

    await campaign.populate('creator', 'name email');

    res.status(201).json(campaign);
  } catch (error) {
    console.error('Create campaign error:', error);

    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(e => e.message);
      return res.status(400).json({ message: messages[0] });
    }

    res.status(500).json({ message: 'حدث خطأ في إنشاء الحملة' });
  }
});

// @route   PUT /api/campaigns/:id
// @desc    Update campaign
// @access  Private (only creator or admin)
router.put('/:id', protect, async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    // Check if user is creator or admin
    if (campaign.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بتعديل هذه الحملة' });
    }

    // Don't allow editing if campaign is funded
    if (campaign.status === 'funded') {
      return res.status(400).json({ message: 'لا يمكن تعديل حملة مكتملة' });
    }

    const { title, description, goalAmount, category, image, endDate } = req.body;

    if (title) campaign.title = title;
    if (description) campaign.description = description;
    if (goalAmount) campaign.goalAmount = goalAmount;
    if (category) campaign.category = category;
    if (image) campaign.image = image;
    if (endDate) campaign.endDate = endDate;

    await campaign.save();

    res.json(campaign);
  } catch (error) {
    console.error('Update campaign error:', error);
    res.status(500).json({ message: 'حدث خطأ في تحديث الحملة' });
  }
});

// @route   DELETE /api/campaigns/:id
// @desc    Delete campaign
// @access  Private (only creator or admin)
router.delete('/:id', protect, async (req, res) => {
  try {
    const campaign = await Campaign.findById(req.params.id);

    if (!campaign) {
      return res.status(404).json({ message: 'الحملة غير موجودة' });
    }

    // Check if user is creator or admin
    if (campaign.creator.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'غير مصرح لك بحذف هذه الحملة' });
    }

    // Delete all pledges for this campaign
    await Pledge.deleteMany({ campaign: campaign._id });

    await campaign.deleteOne();

    res.json({ message: 'تم حذف الحملة بنجاح' });
  } catch (error) {
    console.error('Delete campaign error:', error);
    res.status(500).json({ message: 'حدث خطأ في حذف الحملة' });
  }
});

// @route   GET /api/campaigns/:id/pledges
// @desc    Get all pledges for a campaign
// @access  Public
router.get('/:id/pledges', async (req, res) => {
  try {
    const pledges = await Pledge.find({ campaign: req.params.id, status: 'confirmed' })
      .populate('user', 'name')
      .sort('-createdAt')
      .limit(50);

    res.json(pledges);
  } catch (error) {
    console.error('Get campaign pledges error:', error);
    res.status(500).json({ message: 'حدث خطأ في جلب التبرعات' });
  }
});

module.exports = router;
