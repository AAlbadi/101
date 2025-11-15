const { auth } = require('express-oauth2-jwt-bearer');
const User = require('../models/User');

// Auth0 JWT validation middleware
const checkJwt = auth({
  audience: process.env.AUTH0_AUDIENCE,
  issuerBaseURL: `https://${process.env.AUTH0_DOMAIN}`,
  tokenSigningAlg: 'RS256'
});

// Middleware to attach user from database
const attachUser = async (req, res, next) => {
  try {
    if (!req.auth || !req.auth.sub) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await User.findOne({ auth0Id: req.auth.sub });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Error attaching user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Middleware to check if user is a host
const requireHost = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (req.user.role !== 'host' && req.user.role !== 'both') {
      return res.status(403).json({ error: 'Access denied. Host role required.' });
    }

    if (!req.user.hostProfile.isApproved) {
      return res.status(403).json({
        error: 'Your host account is pending approval. Please verify your email first.'
      });
    }

    next();
  } catch (error) {
    console.error('Error checking host role:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Middleware to check if email is verified
const requireEmailVerified = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({
        error: 'Please verify your email address first.'
      });
    }

    next();
  } catch (error) {
    console.error('Error checking email verification:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  checkJwt,
  attachUser,
  requireHost,
  requireEmailVerified,
};
