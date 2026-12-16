const mongoose = require('mongoose');
const { BOOKING, SEAT_CLASSES, DEFAULT_SEAT_CLASS, DEFAULT_STATUS } = require('../fields');

const bookingSchema = new mongoose.Schema(
  {
    [BOOKING.reference]:     { type: String, required: true, unique: true, uppercase: true, trim: true },
    [BOOKING.flight]:        { type: mongoose.Schema.Types.ObjectId, ref: 'Flight', required: true },
    [BOOKING.passengerName]: { type: String, required: true, trim: true },
    [BOOKING.email]:         { type: String, required: true, trim: true, lowercase: true },
    [BOOKING.phone]:         { type: String, trim: true, default: '' },
    [BOOKING.passengers]:    { type: Number, required: true, min: 1, default: 1 },
    [BOOKING.seatClass]:     { type: String, enum: SEAT_CLASSES, default: DEFAULT_SEAT_CLASS },
    [BOOKING.status]:        { type: String, default: DEFAULT_STATUS },
    [BOOKING.createdAt]:     { type: Date, default: Date.now },
  },
  { timestamps: false }
);

module.exports = mongoose.model('Booking', bookingSchema);
