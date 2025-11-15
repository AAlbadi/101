const express = require('express');
const { verifyFirebaseToken } = require('../middleware/firebase-auth');
const stripe = require('../config/stripe');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const { body, validationResult } = require('express-validator');
const {
  sendAdminApprovalToGuest,
  sendAdminRejectionToGuest,
  sendNewBookingNotificationToHost,
  sendHostApprovalEmail,
  sendHostRejectionEmail
} = require('../utils/emailService');
const { sendHostApprovalWhatsApp } = require('../utils/whatsappService');

const router = express.Router();

// Middleware to check admin role
const requireAdmin = async (req, res, next) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user || !user.isAdmin) {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.mongoUser = user;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Authorization failed' });
  }
};

// ============ DASHBOARD STATS ============
router.get('/stats', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const stats = {
      totalBookings: await Booking.countDocuments(),
      pendingBookings: await Booking.countDocuments({ status: 'pending' }),
      totalRevenue: await Booking.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$finalTotal' } } }
      ]).then(result => result[0]?.total || 0),
      totalPlatformFees: await Booking.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$serviceFee' } } }
      ]).then(result => result[0]?.total || 0),
      totalVehicles: await Vehicle.countDocuments(),
      pendingVehicles: await Vehicle.countDocuments({ approvalStatus: 'pending' }),
    };
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// ============ BOOKINGS ============
router.get('/bookings', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const query = status ? { status } : {};

    const bookings = await Booking.find(query)
      .populate('vehicleId', 'title type images price')
      .populate('renterId', 'name email')
      .populate('hostId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch bookings' });
  }
});

// ============ VEHICLE APPROVAL ============
router.get('/vehicles/all', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const vehicles = await Vehicle.find({})
      .populate('hostId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Vehicle.countDocuments({});
    res.json({
      vehicles,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch vehicles' });
  }
});

router.get('/vehicles/pending', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const vehicles = await Vehicle.find({ approvalStatus: 'pending' })
      .populate('hostId', 'name email')
      .sort({ createdAt: -1 });
    res.json({ vehicles });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pending vehicles' });
  }
});

router.post('/vehicles/:id/approve', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

    vehicle.approvalStatus = 'approved';
    vehicle.approvedBy = req.mongoUser._id;
    vehicle.approvedAt = new Date();
    vehicle.isActive = true;
    await vehicle.save();

    res.json({ message: 'Vehicle approved', vehicle });
  } catch (error) {
    res.status(500).json({ error: 'Failed to approve vehicle' });
  }
});

router.post('/vehicles/:id/reject', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const { reason } = req.body;
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found' });

    vehicle.approvalStatus = 'rejected';
    vehicle.rejectionReason = reason;
    vehicle.isActive = false;
    await vehicle.save();

    res.json({ message: 'Vehicle rejected', vehicle });
  } catch (error) {
    res.status(500).json({ error: 'Failed to reject vehicle' });
  }
});

// ============ BOOKING APPROVAL ============
router.get('/bookings/pending-admin', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const bookings = await Booking.find({ adminApprovalStatus: 'pending' })
      .populate('vehicleId', 'title type images price')
      .populate('renterId', 'name email picture')
      .populate('hostId', 'name email picture')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (error) {
    console.error('Error fetching pending bookings:', error);
    res.status(500).json({ error: 'Failed to fetch pending bookings' });
  }
});

router.post('/bookings/:id/approve', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('vehicleId')
      .populate('renterId', 'name email')
      .populate('hostId', 'name email');

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.adminApprovalStatus !== 'pending') {
      return res.status(400).json({ error: 'Booking already processed' });
    }

    // Update admin approval status
    booking.adminApprovalStatus = 'approved';
    booking.adminApprovedAt = new Date();
    booking.adminApprovedBy = req.user.email;
    await booking.save();

    console.log('✅ Admin approved booking:', booking._id);

    // Send emails in sequence
    try {
      // 1. Send approval email to guest
      await sendAdminApprovalToGuest(booking, booking.renterId, booking.vehicleId);

      // 2. Send notification to host
      await sendNewBookingNotificationToHost(booking, booking.renterId, booking.vehicleId, booking.hostId);
    } catch (emailError) {
      console.error('Error sending approval emails:', emailError);
      // Continue even if emails fail
    }

    res.json({
      message: 'Booking approved by admin. Host has been notified.',
      booking
    });
  } catch (error) {
    console.error('Error approving booking:', error);
    res.status(500).json({ error: 'Failed to approve booking' });
  }
});

router.post('/bookings/:id/reject', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const { reason } = req.body;
    const booking = await Booking.findById(req.params.id)
      .populate('vehicleId')
      .populate('renterId', 'name email');

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    if (booking.adminApprovalStatus !== 'pending') {
      return res.status(400).json({ error: 'Booking already processed' });
    }

    // Update admin approval status
    booking.adminApprovalStatus = 'rejected';
    booking.adminRejectionReason = reason;
    booking.status = 'cancelled';
    booking.cancelledBy = 'admin';
    booking.cancelledAt = new Date();

    // Process refund if payment was made
    if (booking.paymentIntentId && booking.paymentStatus === 'paid') {
      try {
        const refund = await stripe.refunds.create({
          payment_intent: booking.paymentIntentId,
          reason: 'requested_by_customer',
        });
        booking.paymentStatus = 'refunded';
        console.log('💰 Refund processed:', refund.id);
      } catch (refundError) {
        console.error('Error processing refund:', refundError);
        // Continue even if refund fails - can be handled manually
      }
    }

    await booking.save();

    console.log('❌ Admin rejected booking:', booking._id);

    // Send rejection email to guest
    try {
      await sendAdminRejectionToGuest(booking, booking.renterId, booking.vehicleId, reason);
    } catch (emailError) {
      console.error('Error sending rejection email:', emailError);
    }

    res.json({
      message: 'Booking rejected. Guest has been notified and refund processed.',
      booking
    });
  } catch (error) {
    console.error('Error rejecting booking:', error);
    res.status(500).json({ error: 'Failed to reject booking' });
  }
});

// ============ HOST APPROVAL ============
router.get('/hosts/pending', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({
      'hostProfile.status': 'pending'
    }).sort({ 'hostProfile.requestedAt': -1 });

    res.json({ hosts: users });
  } catch (error) {
    console.error('Error fetching pending hosts:', error);
    res.status(500).json({ error: 'Failed to fetch pending hosts' });
  }
});

router.post('/hosts/:userId/approve', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.hostProfile || user.hostProfile.status !== 'pending') {
      return res.status(400).json({ error: 'Invalid host application status' });
    }

    user.hostProfile.status = 'approved';
    user.hostProfile.approvedAt = new Date();
    user.hostProfile.approvedBy = req.user.email;
    user.isHost = true;
    await user.save();

    console.log('✅ Host approved:', user.email);

    // Send notifications
    try {
      // Email to host
      await sendHostApprovalEmail(user);
      // WhatsApp to host
      await sendHostApprovalWhatsApp(user);
    } catch (notificationError) {
      console.error('Error sending host approval notifications:', notificationError);
    }

    res.json({ message: 'Host application approved', user });
  } catch (error) {
    console.error('Error approving host:', error);
    res.status(500).json({ error: 'Failed to approve host' });
  }
});

router.post('/hosts/:userId/reject', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const { reason } = req.body;
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.hostProfile || user.hostProfile.status !== 'pending') {
      return res.status(400).json({ error: 'Invalid host application status' });
    }

    user.hostProfile.status = 'rejected';
    user.hostProfile.rejectionReason = reason;
    user.isHost = false;
    await user.save();

    console.log('❌ Host rejected:', user.email);

    // Send host rejection email
    try {
      await sendHostRejectionEmail(user, reason);
    } catch (emailError) {
      console.error('Error sending host rejection email:', emailError);
      // Continue even if email fails
    }

    res.json({ message: 'Host application rejected', user });
  } catch (error) {
    console.error('Error rejecting host:', error);
    res.status(500).json({ error: 'Failed to reject host' });
  }
});

// ============ VEHICLE MANAGEMENT (ADMIN) ============
router.post(
  '/vehicles',
  verifyFirebaseToken,
  requireAdmin,
  [
    body('hostId').isMongoId(),
    body('title').trim().notEmpty(),
    body('description').trim().notEmpty(),
    body('type').isIn(['Class A', 'Class B', 'Class C', 'Travel Trailer', 'Fifth Wheel', 'Camper Van', 'Toy Hauler', 'Pop-up Camper']),
    body('year').isInt({ min: 1950, max: new Date().getFullYear() + 1 }),
    body('make').trim().notEmpty(),
    body('model').trim().notEmpty(),
    body('length').isFloat({ min: 0 }),
    body('sleeps').isInt({ min: 1 }),
    body('price').isFloat({ min: 0 }),
    body('location.address').trim().notEmpty(),
    body('location.city').trim().notEmpty(),
    body('location.state').trim().notEmpty(),
    body('location.zipCode').trim().notEmpty(),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const vehicleData = {
        ...req.body,
        approvalStatus: 'approved',
        approvedBy: req.mongoUser._id,
        approvedAt: new Date(),
        isActive: true,
      };

      const vehicle = new Vehicle(vehicleData);
      await vehicle.save();

      res.status(201).json({
        message: 'Vehicle created successfully by admin',
        vehicle,
      });
    } catch (error) {
      console.error('Admin create vehicle error:', error);
      res.status(500).json({ error: 'Failed to create vehicle' });
    }
  }
);

// ============ HOSTS ============
router.get('/hosts/all', verifyFirebaseToken, requireAdmin, async (req, res) => {
  try {
    const hosts = await User.find({ isHost: true }).select('_id name email').sort({ name: 1 });
    res.json({ hosts });
  } catch (error) {
    console.error('Error fetching all hosts:', error);
    res.status(500).json({ error: 'Failed to fetch hosts' });
  }
});


module.exports = router;
