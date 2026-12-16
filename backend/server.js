require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { FLIGHT, BOOKING, DEFAULT_SEAT_CLASS, DEFAULT_STATUS } = require('./fields');
const Flight = require('./models/Flight');
const Booking = require('./models/Booking');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.name });
});

// ----- FLIGHTS -----
app.get('/api/flights', async (req, res) => {
  try {
    const filter = {};
    if (req.query.origin) filter[FLIGHT.origin] = req.query.origin;
    if (req.query.destination) filter[FLIGHT.destination] = req.query.destination;
    const flights = await Flight.find(filter).sort({ [FLIGHT.price]: 1 });
    res.status(200).json(flights);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/flights/:id', async (req, res) => {
  try {
    const flight = await Flight.findById(req.params.id);
    if (!flight) return res.status(404).json({ error: 'Flight not found' });
    res.status(200).json(flight);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/flights', async (req, res) => {
  try {
    const flight = await Flight.create(req.body);
    res.status(201).json(flight);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/flights/:id', async (req, res) => {
  try {
    const flight = await Flight.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!flight) return res.status(404).json({ error: 'Flight not found' });
    res.status(200).json(flight);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/flights/:id', async (req, res) => {
  try {
    const flight = await Flight.findByIdAndDelete(req.params.id);
    if (!flight) return res.status(404).json({ error: 'Flight not found' });
    res.status(200).json({ message: 'Flight deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ----- BOOKINGS -----
app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate(BOOKING.flight)
      .sort({ [BOOKING.createdAt]: -1 });
    res.status(200).json(bookings);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/bookings/:reference', async (req, res) => {
  try {
    const booking = await Booking.findOne({
      [BOOKING.reference]: req.params.reference.toUpperCase(),
    }).populate(BOOKING.flight);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const body = req.body;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let reference;
    do {
      reference = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    } while (await Booking.exists({ [BOOKING.reference]: reference }));

    const flightId = body[BOOKING.flight];
    if (!flightId || !mongoose.isValidObjectId(flightId)) {
      return res.status(400).json({ error: 'A valid flight ID is required' });
    }

    const flightExists = await Flight.findById(flightId);
    if (!flightExists) return res.status(404).json({ error: 'Flight not found' });

    const passengerName =
      body[BOOKING.passengerName] ||
      `${body.first || ''} ${body.last || ''}`.trim();

    const booking = await Booking.create({
      [BOOKING.reference]: body[BOOKING.reference] || reference,
      [BOOKING.flight]: flightId,
      [BOOKING.passengerName]: passengerName,
      [BOOKING.email]: body[BOOKING.email],
      [BOOKING.phone]: body[BOOKING.phone] || '',
      [BOOKING.passengers]: Number(body[BOOKING.passengers]) || 1,
      [BOOKING.seatClass]: body[BOOKING.seatClass] || DEFAULT_SEAT_CLASS,
      [BOOKING.status]: body[BOOKING.status] || DEFAULT_STATUS,
      [BOOKING.createdAt]: body[BOOKING.createdAt] ? new Date(body[BOOKING.createdAt]) : new Date(),
    });

    const populated = await Booking.findById(booking._id).populate(BOOKING.flight);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/bookings/:reference/cancel', async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      { [BOOKING.reference]: req.params.reference.toUpperCase() },
      { [BOOKING.status]: 'Cancelled' },
      { new: true }
    ).populate(BOOKING.flight);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json(booking);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/bookings/:reference/flight', async (req, res) => {
  try {
    const flightId = req.body[BOOKING.flight];
    if (!flightId || !mongoose.isValidObjectId(flightId)) {
      return res.status(400).json({ error: 'A valid flight ID is required' });
    }
    const flightExists = await Flight.findById(flightId);
    if (!flightExists) return res.status(404).json({ error: 'Flight not found' });

    const booking = await Booking.findOneAndUpdate(
      { [BOOKING.reference]: req.params.reference.toUpperCase() },
      { [BOOKING.flight]: flightId },
      { new: true, runValidators: true }
    ).populate(BOOKING.flight);
    if (!booking) return res.status(404).json({ error: 'Booking not found' });
    res.status(200).json(booking);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

async function start() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB:', mongoose.connection.name);
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

start();
