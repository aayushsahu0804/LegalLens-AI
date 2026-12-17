const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Data storage location for users and subscriptions
const DATA_DIR = path.join(__dirname, '../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Ensure users file exists
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2), 'utf8');
}

/**
 * Reads all users from file.
 */
function readUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    console.error('[User Storage Error] Failed to read users file:', err);
    return [];
  }
}

/**
 * Writes users list to file.
 */
function writeUsers(users) {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
  } catch (err) {
    console.error('[User Storage Error] Failed to write users file:', err);
  }
}

/**
 * Generates salt and hashes password with PBKDF2 (SHA-512, 100,000 iterations).
 */
function hashPassword(password, existingSalt = null) {
  const salt = existingSalt || crypto.randomBytes(32).toString('hex');
  const hash = crypto
    .pbkdf2Sync(password, salt, 100000, 64, 'sha512')
    .toString('hex');
  return { salt, hash };
}

/**
 * Verifies password against stored salt and hash.
 */
function verifyPassword(password, salt, storedHash) {
  const { hash } = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(storedHash, 'hex'));
}

/**
 * Generates a signed token for user session.
 */
const TOKEN_SECRET = process.env.JWT_SECRET || 'legallens_secure_token_secret_2026';

function generateSessionToken(userId) {
  const payload = {
    userId,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000, // 30 days
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payloadBase64)
    .digest('base64url');
  return `${payloadBase64}.${signature}`;
}

/**
 * Verifies and decodes a signed session token.
 */
function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [payloadBase64, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payloadBase64)
    .digest('base64url');

  if (signature !== expectedSig) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
    if (Date.now() > payload.expiresAt) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

/**
 * Sanitizes user object to omit sensitive security fields.
 */
function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, salt, ...safeUser } = user;
  return safeUser;
}

const TIER_CONFIG = {
  free: {
    name: 'Free',
    currency: 'INR',
    monthlyPrice: 0,
    annualPrice: 0,
    analysesLimit: 3,
  },
  pro: {
    name: 'Pro',
    currency: 'INR',
    monthlyPrice: 499,
    annualPrice: 399 * 12, // ₹4,788/yr
    analysesLimit: 25,
  },
  premium: {
    name: 'Premium',
    currency: 'INR',
    monthlyPrice: 1499,
    annualPrice: 1199 * 12, // ₹14,388/yr
    analysesLimit: -1, // Unlimited
  },
};

/**
 * Registers a new user account with default Free tier in INR.
 */
function registerUser({ name, email, password }) {
  if (!email || !password || !name) {
    const error = new Error('Name, email, and password are required.');
    error.status = 400;
    throw error;
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = readUsers();

  const existing = users.find((u) => u.email === cleanEmail);
  if (existing) {
    const error = new Error('An account with this email address already exists.');
    error.status = 409;
    throw error;
  }

  const { salt, hash } = hashPassword(password);
  const userId = `usr_${crypto.randomUUID()}`;

  const newUser = {
    id: userId,
    name: name.trim(),
    email: cleanEmail,
    passwordHash: hash,
    salt,
    createdAt: new Date().toISOString(),
    subscription: {
      tier: 'free',
      tierName: 'Free',
      status: 'active',
      billingCycle: 'monthly',
      currency: 'INR',
      price: 0,
      priceFormatted: '₹0',
      analysesLimit: 3,
      analysesUsed: 0,
      startDate: new Date().toISOString(),
      renewDate: null,
    },
    history: [],
  };

  users.push(newUser);
  writeUsers(users);

  const token = generateSessionToken(userId);
  return { user: sanitizeUser(newUser), token };
}

/**
 * Authenticates user credentials and returns safe profile with token.
 */
function loginUser({ email, password }) {
  if (!email || !password) {
    const error = new Error('Email and password are required.');
    error.status = 400;
    throw error;
  }

  const cleanEmail = email.trim().toLowerCase();
  const users = readUsers();

  const user = users.find((u) => u.email === cleanEmail);
  if (!user || !user.passwordHash || !user.salt) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  const isValid = verifyPassword(password, user.salt, user.passwordHash);
  if (!isValid) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  const token = generateSessionToken(user.id);
  return { user: sanitizeUser(user), token };
}

/**
 * Retrieves safe user by ID.
 */
function getUserById(userId) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  return sanitizeUser(user);
}

/**
 * Updates a user's subscription tier in Indian Rupees (INR).
 */
function updateSubscription(userId, { tier = 'pro', billingCycle = 'monthly' }) {
  const users = readUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) {
    const error = new Error('User account not found.');
    error.status = 404;
    throw error;
  }

  const selectedTier = TIER_CONFIG[tier.toLowerCase()] || TIER_CONFIG.pro;
  const isAnnual = billingCycle === 'annual';
  const price = isAnnual ? selectedTier.annualPrice : selectedTier.monthlyPrice;

  users[userIndex].subscription = {
    tier: tier.toLowerCase(),
    tierName: selectedTier.name,
    status: 'active',
    billingCycle: isAnnual ? 'annual' : 'monthly',
    currency: 'INR',
    price,
    priceFormatted: `₹${price.toLocaleString('en-IN')}`,
    analysesLimit: selectedTier.analysesLimit,
    analysesUsed: users[userIndex].subscription?.analysesUsed || 0,
    startDate: new Date().toISOString(),
    renewDate: new Date(Date.now() + (isAnnual ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date().toISOString(),
  };

  writeUsers(users);
  return sanitizeUser(users[userIndex]);
}

/**
 * Records an analysis to user's history and increments usage.
 */
function recordAnalysisUsage(userId, analysisMeta = {}) {
  const users = readUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) return null;

  const currentUsed = users[userIndex].subscription?.analysesUsed || 0;
  users[userIndex].subscription.analysesUsed = currentUsed + 1;

  if (!Array.isArray(users[userIndex].history)) {
    users[userIndex].history = [];
  }

  const historyItem = {
    id: `hist_${crypto.randomUUID()}`,
    documentName: analysisMeta.name || analysisMeta.documentName || 'Document.pdf',
    riskScore: analysisMeta.riskScore || analysisMeta.score || 0,
    riskLevel: analysisMeta.riskLevel || 'Moderate Risk',
    persona: analysisMeta.persona || 'Student',
    language: analysisMeta.language || 'en',
    analyzedAt: new Date().toISOString(),
  };

  // Keep latest 20 analysis entries
  users[userIndex].history.unshift(historyItem);
  if (users[userIndex].history.length > 20) {
    users[userIndex].history = users[userIndex].history.slice(0, 20);
  }

  writeUsers(users);
  return sanitizeUser(users[userIndex]);
}

/**
 * Gets user's analysis history.
 */
function getUserHistory(userId) {
  const users = readUsers();
  const user = users.find((u) => u.id === userId);
  return user?.history || [];
}

module.exports = {
  registerUser,
  loginUser,
  getUserById,
  updateSubscription,
  recordAnalysisUsage,
  getUserHistory,
  verifySessionToken,
  TIER_CONFIG,
};
