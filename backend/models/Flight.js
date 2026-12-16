const mongoose = require('mongoose');
const { FLIGHT } = require('../fields');

const flightSchema = new mongoose.Schema(
  {
    [FLIGHT.flightNumber]:   { type: String, required: true, trim: true, unique: true },
    [FLIGHT.airline]:        { type: String, required: true, trim: true },
    [FLIGHT.origin]:         { type: String, required: true, trim: true },
    [FLIGHT.destination]:    { type: String, required: true, trim: true },
    [FLIGHT.departureDate]:  { type: String, required: true },
    [FLIGHT.departureTime]:  { type: String, required: true },
    [FLIGHT.arrivalTime]:    { type: String, required: true },
    [FLIGHT.price]:          { type: Number, required: true, min: 0 },
    [FLIGHT.seatsAvailable]: { type: Number, required: true, min: 0 },
    [FLIGHT.image]:          { type: String, default: 'images/hero.jpg' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Flight', flightSchema);
