const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { checkJwt, attachUser } = require('../middleware/auth');
const { verifyFirebaseToken } = require('../middleware/firebase-auth');
const { getUserByFirebaseUid } = require('../middleware/user-sync');
const { sendAdminHostRequestEmail } = require('../services/emailService');

// Get user profile
router.get('/profile', checkJwt, attachUser, async (req, res) => {
  try {
    res.json({ user: req.user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// Update user profile
router.put('/profile', checkJwt, attachUser, async (req, res) => {
  try {
    const { name, bio, phone, address } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (bio) updateData['hostProfile.bio'] = bio;
    if (phone) updateData['hostProfile.phone'] = phone;
    if (address) updateData['hostProfile.address'] = address;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true }
    );

    res.json({
      message: 'Profile updated successfully',
      user,
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Get public user profile
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select(
      'name picture hostProfile.bio hostProfile.address rating createdAt'
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Request to become a host (Simplified for MVP)
router.post('/request-host', verifyFirebaseToken, async (req, res) => {
  try {
    const { name, phone, whatsapp, email, rvDetails, location, notes } = req.body;

    // Get or create user
    const user = await getUserByFirebaseUid(req.user.uid, {
      email: req.user.email,
      name: req.user.name,
      picture: req.user.picture,
      email_verified: req.user.email_verified,
    });

    // Check if already a host or has pending request
    if (user.isHost) {
      return res.status(400).json({ error: 'You are already approved as a host' });
    }

    if (user.hostProfile && user.hostProfile.status === 'pending') {
      return res.status(400).json({ error: 'You already have a pending host request' });
    }

    // Update host profile with schema-compliant data
    user.hostProfile = {
      status: 'pending',
      requestedAt: new Date(),
      phone: phone || '',
      bio: `RV Details: ${rvDetails}\n\nNotes: ${notes}`, // Combine RV details and notes into bio
      address: {
        street: location,
        city: '',
        state: '',
        zipCode: '',
        country: '',
      }
    };

    await user.save();

    console.log('📝 Host request submitted:', user.email);
    console.log('📞 Contact: Phone:', phone, '| WhatsApp:', whatsapp);
    console.log('🚐 RV:', rvDetails);

    // Send email to admin
    try {
      await sendAdminHostRequestEmail(user);
    } catch (emailError) {
      console.error('Error sending admin host request email:', emailError);
      // Continue even if email fails
    }

    res.json({
      message: 'Host request submitted successfully. Admin will contact you soon.',
      user
    });
  } catch (error) {
    console.error('Error submitting host request:', error);
    res.status(500).json({ error: 'Failed to submit host request' });
  }
});

module.exports = router;
