const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const { checkJwt, attachUser } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

// Create a review
router.post(
  '/',
  checkJwt,
  attachUser,
  [
    body('bookingId').isMongoId().withMessage('Valid booking ID required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment').trim().notEmpty().withMessage('Comment is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        bookingId,
        rating,
        comment,
        cleanliness,
        communication,
        accuracy,
        value,
      } = req.body;

      // Get booking details
      const booking = await Booking.findById(bookingId);
      if (!booking) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      // Check if booking is completed
      if (booking.status !== 'completed') {
        return res.status(400).json({ error: 'Can only review completed bookings' });
      }

      // Determine review type and parties
      const isRenter = booking.renterId.toString() === req.user._id.toString();
      const isHost = booking.hostId.toString() === req.user._id.toString();

      if (!isRenter && !isHost) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Check if review already exists
      const existingReview = await Review.findOne({
        bookingId,
        reviewerId: req.user._id,
      });

      if (existingReview) {
        return res.status(400).json({ error: 'You have already reviewed this booking' });
      }

      // Create review
      const reviewData = {
        bookingId,
        reviewerId: req.user._id,
        revieweeId: isRenter ? booking.hostId : booking.renterId,
        rating,
        comment,
        cleanliness,
        communication,
        accuracy,
        value,
      };

      if (isRenter) {
        reviewData.reviewType = 'vehicle';
        reviewData.vehicleId = booking.vehicleId;
      } else {
        reviewData.reviewType = 'renter';
      }

      const review = new Review(reviewData);
      await review.save();

      // Update booking with review reference
      if (isRenter) {
        booking.reviewByRenter = review._id;
      } else {
        booking.reviewByHost = review._id;
      }
      await booking.save();

      // Update vehicle rating if it's a vehicle review
      if (isRenter) {
        await updateVehicleRating(booking.vehicleId);
      }

      await review.populate(['reviewerId', 'revieweeId', 'vehicleId']);

      res.status(201).json({
        message: 'Review submitted successfully',
        review,
      });
    } catch (error) {
      console.error('Create review error:', error);
      res.status(500).json({ error: 'Failed to create review' });
    }
  }
);

// Get reviews for a vehicle
router.get('/vehicle/:vehicleId', async (req, res) => {
  try {
    const reviews = await Review.find({
      vehicleId: req.params.vehicleId,
      reviewType: 'vehicle',
      isPublic: true,
    })
      .populate('reviewerId', 'name picture')
      .sort({ createdAt: -1 });

    res.json({ reviews });
  } catch (error) {
    console.error('Get vehicle reviews error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Get reviews for a user
router.get('/user/:userId', async (req, res) => {
  try {
    const { reviewType } = req.query;
    const query = {
      revieweeId: req.params.userId,
      isPublic: true,
    };

    if (reviewType) {
      query.reviewType = reviewType;
    }

    const reviews = await Review.find(query)
      .populate('reviewerId', 'name picture')
      .sort({ createdAt: -1 });

    res.json({ reviews });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ error: 'Failed to fetch reviews' });
  }
});

// Respond to a review
router.put('/:id/respond', checkJwt, attachUser, async (req, res) => {
  try {
    const { response } = req.body;

    if (!response || response.trim().length === 0) {
      return res.status(400).json({ error: 'Response text is required' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ error: 'Review not found' });
    }

    // Check if user is the reviewee
    if (review.revieweeId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can only respond to reviews about you' });
    }

    if (review.response) {
      return res.status(400).json({ error: 'You have already responded to this review' });
    }

    review.response = response.trim();
    review.respondedAt = new Date();
    await review.save();

    await review.populate(['reviewerId', 'revieweeId', 'vehicleId']);

    res.json({
      message: 'Response added successfully',
      review,
    });
  } catch (error) {
    console.error('Respond to review error:', error);
    res.status(500).json({ error: 'Failed to respond to review' });
  }
});

// Helper function to update vehicle rating
async function updateVehicleRating(vehicleId) {
  try {
    const reviews = await Review.find({
      vehicleId,
      reviewType: 'vehicle',
      isPublic: true,
    });

    if (reviews.length === 0) return;

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    await Vehicle.findByIdAndUpdate(vehicleId, {
      'rating.average': Math.round(averageRating * 10) / 10,
      'rating.count': reviews.length,
    });
  } catch (error) {
    console.error('Update vehicle rating error:', error);
  }
}

module.exports = router;
