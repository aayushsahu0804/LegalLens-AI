const { verifySessionToken, getUserById } = require('./userService');

/**
 * Centralized feature entitlement matrix.
 * Maps product features to allowed subscription tiers.
 */
const FEATURE_ENTITLEMENTS = {
  documentAnalysis: ['free', 'pro', 'premium'],
  translation: ['free', 'pro', 'premium'],
  analysisPdfDownload: ['free', 'pro', 'premium'],
  documentComparison: ['pro', 'premium'],
};

/**
 * Checks if a given tier is entitled to a specific feature.
 */
function isTierEntitled(tier, featureName) {
  const normalizedTier = (tier || 'free').toLowerCase();
  const allowedTiers = FEATURE_ENTITLEMENTS[featureName];
  if (!allowedTiers) return false;
  return allowedTiers.includes(normalizedTier);
}

/**
 * Express middleware to enforce feature access entitlements on authenticated routes.
 * Strictly verifies the server-side user subscription record.
 */
function requireEntitlement(featureName) {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'AUTHENTICATION_REQUIRED',
        message: 'Please log in to your LegalLens account to access this feature.',
      });
    }

    const token = authHeader.split(' ')[1];
    const payload = verifySessionToken(token);

    if (!payload || !payload.userId) {
      return res.status(401).json({
        success: false,
        error: 'INVALID_SESSION',
        message: 'Your session has expired. Please log in again.',
      });
    }

    const user = getUserById(payload.userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'USER_NOT_FOUND',
        message: 'User account not found.',
      });
    }

    const userTier = (user.subscription?.tier || 'free').toLowerCase();
    const isEntitled = isTierEntitled(userTier, featureName);

    if (!isEntitled) {
      return res.status(403).json({
        success: false,
        error: 'FEATURE_REQUIRES_UPGRADE',
        message: `${featureName === 'documentComparison' ? 'Document Comparison' : 'This feature'} requires a Pro or Premium subscription.`,
        currentTier: userTier,
        requiredTiers: FEATURE_ENTITLEMENTS[featureName] || ['pro', 'premium'],
      });
    }

    req.user = user;
    next();
  };
}

module.exports = {
  FEATURE_ENTITLEMENTS,
  isTierEntitled,
  requireEntitlement,
};
