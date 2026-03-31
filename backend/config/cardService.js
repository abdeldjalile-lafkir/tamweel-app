const Wallet = require('../models/Wallet');
const Card = require('../models/Card');

const STARTING_BALANCE = 50000;

function generateCardNumber() {
    const prefixes = {
        visa: ['4'],
        mastercard: ['51', '52', '53', '54', '55']
    };
    
    const cardType = Math.random() > 0.5 ? 'visa' : 'mastercard';
    const prefix = cardType === 'visa' 
        ? '4' 
        : ['51', '52', '53', '54', '55'][Math.floor(Math.random() * 5)];
    
    let cardNumber = prefix;
    while (cardNumber.length < 15) {
        cardNumber += Math.floor(Math.random() * 10);
    }
    
    let sum = 0;
    let isSecond = false;
    for (let i = cardNumber.length - 1; i >= 0; i--) {
        let digit = parseInt(cardNumber[i]);
        if (isSecond) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }
        sum += digit;
        isSecond = !isSecond;
    }
    
    const checkDigit = (10 - (sum % 10)) % 10;
    cardNumber += checkDigit;
    
    return { cardNumber, cardType };
}

function generateExpiryDate() {
    const now = new Date();
    const year = now.getFullYear() + Math.floor(Math.random() * 5) + 1;
    const month = String(Math.floor(Math.random() * 12) + 1).padStart(2, '0');
    return `${month}/${String(year).slice(-2)}`;
}

function generateCVV() {
    return String(Math.floor(100 + Math.random() * 900));
}

async function createPersonalWallet(user) {
    const wallet = await Wallet.create({
        ownerType: 'user',
        owner: user._id,
        balance: STARTING_BALANCE,
        currency: 'DA',
        isActive: true
    });
    
    const { cardNumber, cardType } = generateCardNumber();
    
    await Card.create({
        wallet: wallet._id,
        type: 'personal',
        cardNumber,
        expiryDate: generateExpiryDate(),
        cvv: generateCVV(),
        cardholderName: user.name,
        cardType
    });
    
    user.personalWallet = wallet._id;
    await user.save();
    
    return wallet;
}

async function createCampaignWallet(campaign) {
    const wallet = await Wallet.create({
        ownerType: 'campaign',
        owner: campaign._id,
        balance: 0,
        currency: 'DA',
        isActive: true
    });
    
    const campaignNumber = Math.floor(1000 + Math.random() * 9000);
    const cardType = Math.random() > 0.5 ? 'visa' : 'mastercard';
    const cardNumber = cardType === 'visa' 
        ? `4900${campaignNumber}${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`
        : `5200${campaignNumber}${String(Math.floor(Math.random() * 100000000)).padStart(8, '0')}`;
    
    await Card.create({
        wallet: wallet._id,
        type: 'campaign',
        cardNumber,
        expiryDate: generateExpiryDate(),
        cvv: generateCVV(),
        cardholderName: `Campaign #${campaign._id.toString().slice(-6)}`,
        cardType
    });
    
    campaign.wallet = wallet._id;
    await campaign.save();
    
    return wallet;
}

async function getWalletWithCard(ownerType, ownerId) {
    const wallet = await Wallet.findOne({ ownerType, owner: ownerId });
    if (!wallet) return null;
    
    const card = await Card.findOne({ wallet: wallet._id, isActive: true });
    
    return { wallet, card };
}

async function getCampaignWallet(campaignId) {
    return await Wallet.findOne({ ownerType: 'campaign', owner: campaignId });
}

async function loadBalance(walletId, amount) {
    const wallet = await Wallet.findById(walletId);
    if (!wallet) throw new Error('المحفظة غير موجودة');
    if (amount <= 0) throw new Error('المبلغ يجب أن يكون أكبر من صفر');
    
    wallet.balance += amount;
    await wallet.save();
    return wallet;
}

module.exports = {
    createPersonalWallet,
    createCampaignWallet,
    getWalletWithCard,
    getCampaignWallet,
    loadBalance,
    STARTING_BALANCE
};
