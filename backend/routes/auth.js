const express = require('express');
const {
  registerUser,
  loginUser,
  getUserById,
  updateSubscription,
  recordAnalysisUsage,
  getUserHistory,
  verifySessionToken,
  TIER_CONFIG,
} = require('../services/userService');

const router = express.Router();

/**
 * Middleware to extract and authenticate session token from Authorization header.
 */
function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please log in to proceed.',
    });
  }

  const token = authHeader.split(' ')[1];
  const payload = verifySessionToken(token);

  if (!payload || !payload.userId) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired session. Please log in again.',
    });
  }

  const user = getUserById(payload.userId);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'User account not found.',
    });
  }

  req.user = user;
  next();
}

/**
 * POST /api/auth/register
 * Registers a new user account.
 */
router.post('/register', (req, res) => {
  try {
    const { name, email, password } = req.body;
    const { user, token } = registerUser({ name, email, password });

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: { user, token },
    });
  } catch (err) {
    return res.status(err.status || 400).json({
      success: false,
      message: err.message || 'Registration failed.',
    });
  }
});

/**
 * POST /api/auth/login
 * Authenticates user credentials.
 */
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    const { user, token } = loginUser({ email, password });

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: { user, token },
    });
  } catch (err) {
    return res.status(err.status || 401).json({
      success: false,
      message: err.message || 'Authentication failed.',
    });
  }
});

/**
 * GET /api/auth/me
 * Retrieves current authenticated user profile and subscription.
 */
router.get('/me', requireAuth, (req, res) => {
  return res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

/**
 * POST /api/auth/subscription
 * Updates/upgrades user's subscription tier in INR.
 */
router.post('/subscription', requireAuth, (req, res) => {
  try {
    const { tier, billingCycle = 'monthly' } = req.body;
    const updatedUser = updateSubscription(req.user.id, { tier, billingCycle });

    return res.status(200).json({
      success: true,
      message: `Subscription successfully updated to ${tier.toUpperCase()} in INR.`,
      data: { user: updatedUser },
    });
  } catch (err) {
    return res.status(err.status || 400).json({
      success: false,
      message: err.message || 'Failed to update subscription.',
    });
  }
});

/**
 * GET /api/auth/history
 * Returns document analysis history for authenticated user.
 */
router.get('/history', requireAuth, (req, res) => {
  const history = getUserHistory(req.user.id);
  return res.status(200).json({
    success: true,
    data: { history },
  });
});

/**
 * POST /api/auth/record-analysis
 * Records an analysis to user's usage and history.
 */
router.post('/record-analysis', requireAuth, (req, res) => {
  const { name, documentName, riskScore, riskLevel, persona, language } = req.body;
  const updatedUser = recordAnalysisUsage(req.user.id, {
    name: name || documentName,
    riskScore,
    riskLevel,
    persona,
    language,
  });

  return res.status(200).json({
    success: true,
    data: { user: updatedUser },
  });
});

/**
 * GET /api/auth/tiers
 * Returns publicly available pricing plans in INR.
 */
router.get('/tiers', (req, res) => {
  return res.status(200).json({
    success: true,
    data: { tiers: TIER_CONFIG },
  });
});

module.exports = router;
