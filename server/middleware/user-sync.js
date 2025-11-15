const User = require('../models/User');

/**
 * Middleware to ensure Firebase user exists in MongoDB
 * Creates or updates User document when user makes authenticated requests
 */
const syncUserToDatabase = async (req, res, next) => {
  try {
    // Skip if no authenticated user
    if (!req.user || !req.user.uid) {
      return next();
    }

    const firebaseUid = req.user.uid;
    const { email, name, picture, email_verified } = req.user;

    // Find or create user in MongoDB
    let user = await User.findOne({ firebaseUid });

    if (!user) {
      // Check if this is the first user in the database
      const userCount = await User.countDocuments();
      const isFirstUser = userCount === 0;

      // Create new user
      user = new User({
        firebaseUid,
        email: email || `${firebaseUid}@firebase.user`,
        name: name || 'User',
        picture: picture,
        emailVerified: email_verified || false,
        role: 'renter', // Default role
        isAdmin: isFirstUser, // First user becomes admin automatically
      });
      await user.save();
      console.log('✅ New user synced to MongoDB:', user._id);
      if (isFirstUser) {
        console.log('👑 First user - granted admin privileges');
      }
    } else {
      // Update existing user if needed
      let updated = false;
      if (email && user.email !== email) {
        user.email = email;
        updated = true;
      }
      if (name && user.name !== name) {
        user.name = name;
        updated = true;
      }
      if (picture && user.picture !== picture) {
        user.picture = picture;
        updated = true;
      }
      if (updated) {
        await user.save();
      }
    }

    // Attach MongoDB user to request
    req.mongoUser = user;
    next();
  } catch (error) {
    console.error('Error syncing user to database:', error);
    // Don't block the request, just log the error
    next();
  }
};

/**
 * Helper function to get or create user by Firebase UID
 * Use this in controllers when you need the MongoDB User ObjectId
 */
const getUserByFirebaseUid = async (firebaseUid, userData = {}) => {
  let user = await User.findOne({ firebaseUid });

  if (!user) {
    user = new User({
      firebaseUid,
      email: userData.email || `${firebaseUid}@firebase.user`,
      name: userData.name || 'User',
      picture: userData.picture,
      emailVerified: userData.email_verified || false,
      role: userData.role || 'renter',
    });
    await user.save();
    console.log('✅ User created:', user._id);
  }

  return user;
};

module.exports = {
  syncUserToDatabase,
  getUserByFirebaseUid,
};
