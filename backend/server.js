require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { FLIGHT, BOOKING, DEFAULT_SEAT_CLASS, DEFAULT_STATUS } = require('./fields');
const Flight = require('./models/Flight');
const Booking = require('./models/Booking');

const app = express();
const PORT = process.env.PORT || 3000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FLIGHT_FIELDS = Object.values(FLIGHT);
const MAX_REFERENCE_ATTEMPTS = 3;

// ---------------------------------------------------------------------------
// Errors and helpers
// ---------------------------------------------------------------------------

// An error with an HTTP status that is safe to show to the client.
class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// A valid MongoDB ObjectId: 24 hex characters. mongoose.isValidObjectId() is
// checked first, as the plan requires; the regex rejects 12-character strings,
// which isValidObjectId() also accepts.
function isValidId(id) {
  return typeof id === 'string' && mongoose.isValidObjectId(id) && /^[0-9a-fA-F]{24}$/.test(id);
}

function requireValidId(id) {
  if (!isValidId(id)) {
    throw new ApiError(400, 'Invalid ID. It must be a 24-character MongoDB ID.');
  }
}

// The request body must be a JSON object. Express 5 leaves req.body undefined
// when no body is sent, so that case is treated as an empty object.
function bodyOf(req) {
  const body = req.body;
  if (body === undefined) return {};
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'Request body must be a JSON object.');
  }
  return body;
}

// Copy only the known Flight fields, so a client cannot set _id, __v and so on.
function pickFlightFields(body) {
  const data = {};
  for (const field of FLIGHT_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

// Returns undefined when the value is absent, otherwise the trimmed text.
// Repeated query parameters arrive as arrays and are rejected.
function optionalText(value, label) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new ApiError(400, `${label} must be a single text value.`);
  }
  return value.trim();
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Case-insensitive exact match, used for the ?origin= and ?destination= filters.
function exactIgnoreCase(text) {
  return new RegExp(`^${escapeRegex(text)}$`, 'i');
}

// Passengers default to 1 when absent. Numeric strings are accepted because
// form inputs send text. The value must be a whole number of at least 1.
function parsePassengers(value) {
  if (value === undefined || value === null) return 1;

  const count = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;

  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) {
    throw new ApiError(400, 'Passengers must be a whole number of at least 1.');
  }
  return count;
}

// The model generates the booking reference. A collision is extremely rare,
// but if the unique index rejects one, a new reference is generated and the
// save is retried.
async function createBookingWithUniqueReference(data) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await Booking.create(data);
    } catch (err) {
      const isReferenceClash =
        err.code === 11000 && err.keyPattern && err.keyPattern[BOOKING.reference];

      if (!isReferenceClash || attempt >= MAX_REFERENCE_ATTEMPTS) throw err;
    }
  }
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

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
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing from backend/.env.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }

  console.log('Connected to MongoDB:', mongoose.connection.name);

  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

start();
