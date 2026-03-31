const mongoose = require('mongoose');

const userIds = [
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId()
];

const campaignIds = [
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId(),
  new mongoose.Types.ObjectId()
];

const mockUsers = [
  {
    _id: userIds[0],
    name: 'أحمد محمد',
    email: 'ahmed@example.com',
    password: 'password123',
    role: 'user',
    avatar: 'default-avatar.png',
    createdAt: new Date('2024-01-15')
  },
  {
    _id: userIds[1],
    name: 'سارة علي',
    email: 'sara@example.com',
    password: 'password123',
    role: 'user',
    avatar: 'default-avatar.png',
    createdAt: new Date('2024-02-20')
  },
  {
    _id: userIds[2],
    name: 'محمود حسن',
    email: 'mahmoud@example.com',
    password: 'password123',
    role: 'admin',
    avatar: 'default-avatar.png',
    createdAt: new Date('2024-01-01')
  }
];

const mockCampaigns = [
  {
    _id: campaignIds[0],
    title: 'مساعدةfamilies الفقيرة',
    description: 'نهدف إلى توفير الاحتياجات الأساسية لـ 50 عائلة محتاجة في الشهر القادم. تشمل المساعدة الغذاء والملابس والمستلزمات المدرسية للأطفال.',
    goalAmount: 50000,
    currentAmount: 23500,
    category: 'needy',
    image: 'default-campaign.jpg',
    creator: userIds[0],
    status: 'active',
    featured: true,
    endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-03-01')
  },
  {
    _id: campaignIds[1],
    title: 'مشروع التقنية التعليمية',
    description: 'تطوير منصة تعليمية إلكترونية مجانية لطلاب المدارس في المناطق النائية.',
    goalAmount: 30000,
    currentAmount: 15000,
    category: 'educational',
    image: 'default-campaign.jpg',
    creator: userIds[1],
    status: 'active',
    featured: true,
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-03-10')
  },
  {
    _id: campaignIds[2],
    title: 'علاج طفل مصاب بالسرطان',
    description: 'مساعدة الطفل عمر في جمع تكاليف العلاج الكيميائي والدواء. الطفل عمر عمره 7 سنوات ويحتاج إلى عملية جراحية عاجلة.',
    goalAmount: 80000,
    currentAmount: 65000,
    category: 'medical',
    image: 'default-campaign.jpg',
    creator: userIds[0],
    status: 'active',
    featured: false,
    endDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-02-15')
  },
  {
    _id: campaignIds[3],
    title: 'معرض الفنون المحلية',
    description: 'تنظيم معرض فني للمواهب المحلية ودعم الفنانين الناشئين في المجتمع. المعرض سيضم لوحات فنية ومنحوتات ومقتنيات يدوية.',
    goalAmount: 15000,
    currentAmount: 15000,
    category: 'creative',
    image: 'default-campaign.jpg',
    creator: userIds[1],
    status: 'funded',
    featured: false,
    endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-01-20')
  },
  {
    _id: campaignIds[4],
    title: 'متجر المنتجات اليدوية',
    description: 'تمويل إنشاء متجر إلكتروني لبيع المنتجات اليدوية صنعتها نساء من Families محدود الدخل.',
    goalAmount: 25000,
    currentAmount: 5000,
    category: 'commercial',
    image: 'default-campaign.jpg',
    creator: userIds[0],
    status: 'active',
    featured: false,
    endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-03-20')
  },
  {
    _id: campaignIds[5],
    title: 'بناء مدرسة في village',
    description: 'جمعFunds لإ building school in village rural. المدرسة ستخدم 200 طالب منChildren في المنطقة.',
    goalAmount: 200000,
    currentAmount: 45000,
    category: 'tarbawi',
    image: 'default-campaign.jpg',
    creator: userIds[1],
    status: 'active',
    featured: true,
    endDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
    createdAt: new Date('2024-02-01')
  }
];

const mockPledges = [
  {
    user: userIds[0],
    campaign: campaignIds[0],
    amount: 500,
    message: 'بالتوفيق في مهمتكم النبيلة',
    status: 'confirmed',
    isAnonymous: false,
    createdAt: new Date('2024-03-05')
  },
  {
    user: userIds[1],
    campaign: campaignIds[0],
    amount: 1000,
    message: 'الله يبارك فيكم',
    status: 'confirmed',
    isAnonymous: false,
    createdAt: new Date('2024-03-10')
  },
  {
    user: userIds[0],
    campaign: campaignIds[1],
    amount: 300,
    message: '',
    status: 'confirmed',
    isAnonymous: true,
    createdAt: new Date('2024-03-12')
  },
  {
    user: userIds[1],
    campaign: campaignIds[2],
    amount: 2000,
    message: 'الله يشفيchild ويرده لأهله سالمًا',
    status: 'confirmed',
    isAnonymous: false,
    createdAt: new Date('2024-02-20')
  },
  {
    user: userIds[0],
    campaign: campaignIds[3],
    amount: 250,
    message: 'معرض رائع',
    status: 'confirmed',
    isAnonymous: false,
    createdAt: new Date('2024-01-25')
  },
  {
    user: userIds[1],
    campaign: campaignIds[5],
    amount: 5000,
    message: 'مشروع تعليمي مهم',
    status: 'pending',
    isAnonymous: false,
    createdAt: new Date('2024-03-22')
  }
];

module.exports = {
  mockUsers,
  mockCampaigns,
  mockPledges
};
