const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const connectDB = require('./config/db');
const { mockUsers, mockCampaigns, mockPledges } = require('./config/mockData');
const User = require('./models/User');
const Campaign = require('./models/Campaign');
const Pledge = require('./models/Pledge');
const Wallet = require('./models/Wallet');
const Card = require('./models/Card');
const { createPersonalWallet, createCampaignWallet } = require('./config/cardService');

dotenv.config();

const seedDatabase = async () => {
  try {
    await connectDB();
    
    await User.deleteMany({});
    await Campaign.deleteMany({});
    await Pledge.deleteMany({});
    await Wallet.deleteMany({});
    await Card.deleteMany({});
    
    console.log('Cleared existing data');

    const hashedUsers = await Promise.all(
      mockUsers.map(async (user) => {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(user.password, salt);
        return { ...user, password: hashedPassword };
      })
    );

    const users = await User.insertMany(hashedUsers);
    console.log(`Inserted ${users.length} users`);

    for (const user of users) {
      await createPersonalWallet(user);
      console.log(`Created wallet for user: ${user.name}`);
    }

    const userMap = {
      [mockUsers[0]._id.toString()]: users[0]._id,
      [mockUsers[1]._id.toString()]: users[1]._id,
      [mockUsers[2]._id.toString()]: users[2]._id,
    };

    const campaignsWithCreatorIds = mockCampaigns.map((campaign) => ({
      ...campaign,
      creator: userMap[campaign.creator.toString()],
    }));

    const campaigns = await Campaign.insertMany(campaignsWithCreatorIds);
    console.log(`Inserted ${campaigns.length} campaigns`);

    for (const campaign of campaigns) {
      await createCampaignWallet(campaign);
      console.log(`Created wallet for campaign: ${campaign.title}`);
    }

    const campaignMap = {};
    mockCampaigns.forEach((mc, index) => {
      campaignMap[mc._id.toString()] = campaigns[index]._id;
    });

    const pledgesWithRefs = mockPledges.map((pledge) => ({
      ...pledge,
      user: userMap[pledge.user.toString()],
      campaign: campaignMap[pledge.campaign.toString()],
    }));

    const pledges = await Pledge.insertMany(pledgesWithRefs);
    console.log(`Inserted ${pledges.length} pledges`);

    console.log('Database seeded successfully!');
    console.log('All users have personal wallets with 50,000 DA balance');
    console.log('All campaigns have their own wallets');
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
