const crypto = require('crypto');
const mongoose = require('mongoose');
const { BOOKING, SEAT_CLASSES, DEFAULT_SEAT_CLASS, DEFAULT_STATUS } = require('../fields');

// Simple, practical email check: something@something.something, no spaces.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 6 random bytes = 48 bits of randomness, shown as 12 uppercase hex characters.
// Visitors never supply this value; the server generates it.
function generateReference() {
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

const bookingSchema = new mongoose.Schema(
  {
    [BOOKING.reference]: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      default: generateReference,
    },
    [BOOKING.flight]: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Flight',
    },
    [BOOKING.passengerName]: { type: String, required: true, trim: true },
    [BOOKING.email]: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [EMAIL_PATTERN, 'Please enter a valid email address'],
    },
    [BOOKING.phone]: { type: String, trim: true, default: '' },
    [BOOKING.passengers]: { type: Number, required: true, min: 1, default: 1 },
    [BOOKING.seatClass]: {
      type: String,
      enum: SEAT_CLASSES,
      default: DEFAULT_SEAT_CLASS,
    },
    [BOOKING.status]: { type: String, default: DEFAULT_STATUS },
  },
  {
    // Automatic createdAt (named from the field map); no updatedAt in this project.
    timestamps: { createdAt: BOOKING.createdAt, updatedAt: false },
  }
);

module.exports = mongoose.model('Booking', bookingSchema);