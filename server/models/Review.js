const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true,
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  revieweeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  vehicleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
  },
  reviewType: {
    type: String,
    enum: ['vehicle', 'renter', 'host'],
    required: true,
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
  },
  cleanliness: {
    type: Number,
    min: 1,
    max: 5,
  },
  communication: {
    type: Number,
    min: 1,
    max: 5,
  },
  accuracy: {
    type: Number,
    min: 1,
    max: 5,
  },
  value: {
    type: Number,
    min: 1,
    max: 5,
  },
  comment: {
    type: String,
    required: true,
    maxlength: 2000,
  },
  response: {
    type: String,
    maxlength: 1000,
  },
  respondedAt: {
    type: Date,
  },
  isPublic: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
}, { timestamps: true });

// Indexes for faster queries
reviewSchema.index({ vehicleId: 1, isPublic: 1 });
reviewSchema.index({ revieweeId: 1, reviewType: 1 });
reviewSchema.index({ bookingId: 1 });

module.exports = mongoose.model('Review', reviewSchema);
