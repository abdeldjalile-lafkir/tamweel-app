// API Configuration
const API_URL = 'http://localhost:5000/api';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
  const token = localStorage.getItem('token');

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();
    console.log(data)

    if (!response.ok) {
      throw new Error(data.message || 'حدث خطأ ما');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Auth API
const authAPI = {
  register: (userData) => apiCall('/auth/register', {
    method: 'POST',
    body: JSON.stringify(userData)
  }),

  login: (credentials) => apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials)
  }),

  getMe: () => apiCall('/auth/me'),

  updateProfile: (data) => apiCall('/auth/me', {
    method: 'PUT',
    body: JSON.stringify(data)
  }),

  changePassword: (data) => apiCall('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'index.html';
  },

  isAuthenticated: () => !!localStorage.getItem('token'),

  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }
};

// Campaigns API
const campaignsAPI = {
  getAll: (params = '') => apiCall(`/campaigns${params}`),

  getOne: (id) => apiCall(`/campaigns/${id}`),

  create: (data) => apiCall('/campaigns', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  getUserCampaigns: () => apiCall('/campaigns/user/my')
};

// Pledges API
const pledgesAPI = {
  create: (data) => apiCall('/pledges', {
    method: 'POST',
    body: JSON.stringify(data)
  }),

  getUserPledges: () => apiCall('/pledges/user/my')
};

// Wallet API
const walletAPI = {
  getMyWallet: () => apiCall('/wallets/my'),

  getCampaignWallet: (campaignId) => apiCall(`/wallets/campaign/${campaignId}`),

  loadBalance: (amount) => apiCall('/wallets/load-balance', {
    method: 'POST',
    body: JSON.stringify({ amount })
  }),

  withdraw: (campaignId, amount) => apiCall('/wallets/withdraw', {
    method: 'POST',
    body: JSON.stringify({ campaignId, amount })
  })
};

// Cards API
const cardsAPI = {
  getMyCard: () => apiCall('/cards/my'),

  getCampaignCard: (campaignId) => apiCall(`/cards/campaign/${campaignId}`)
};

// Payments API
const paymentsAPI = {
  process: (data) => apiCall('/payments/process', {
    method: 'POST',
    body: JSON.stringify(data)
  })
};

// Transactions API
const transactionsAPI = {
  getMyTransactions: (params = '') => apiCall(`/transactions/my${params}`),

  getCampaignTransactions: (campaignId) => apiCall(`/transactions/campaign/${campaignId}`),

  getGlobal: (params = '') => apiCall(`/transactions/global${params}`)
};
