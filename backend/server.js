require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const Flight = require('./models/Flight');
const Booking = require('./models/Booking');
const { FLIGHT, BOOKING, SEAT_CLASSES, DEFAULT_SEAT_CLASS } = require('./fields');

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

// Serve the frontend from ../frontend so the site and API share one port.
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    db: mongoose.connection.name || null,
  });
});

// ---------------------------------------------------------------------------
// Flight API
// ---------------------------------------------------------------------------

// GET all flights. Optional filters: ?origin= and ?destination=, used together or alone.
app.get('/api/flights', async (req, res) => {
  const filter = {};

  const origin = optionalText(req.query[FLIGHT.origin], 'Origin');
  const destination = optionalText(req.query[FLIGHT.destination], 'Destination');

  if (origin) filter[FLIGHT.origin] = exactIgnoreCase(origin);
  if (destination) filter[FLIGHT.destination] = exactIgnoreCase(destination);

  const flights = await Flight.find(filter).sort({
    [FLIGHT.departureDate]: 1,
    [FLIGHT.departureTime]: 1,
  });

  res.status(200).json(flights);
});

// GET one flight
app.get('/api/flights/:id', async (req, res) => {
  requireValidId(req.params.id);

  const flight = await Flight.findById(req.params.id);
  if (!flight) throw new ApiError(404, 'Flight not found.');

  res.status(200).json(flight);
});

// POST create flight
app.post('/api/flights', async (req, res) => {
  const data = pickFlightFields(bodyOf(req));

  // Mongoose validation runs in create(); errors are handled centrally.
  const flight = await Flight.create(data);

  res.status(201).json(flight);
});

// PUT update flight
app.put('/api/flights/:id', async (req, res) => {
  requireValidId(req.params.id);

  const data = pickFlightFields(bodyOf(req));
  if (Object.keys(data).length === 0) {
    throw new ApiError(400, 'Provide at least one valid flight field to update.');
  }

  const flight = await Flight.findByIdAndUpdate(req.params.id, data, {
    new: true,
    runValidators: true,
  });
  if (!flight) throw new ApiError(404, 'Flight not found.');

  res.status(200).json(flight);
});

// DELETE flight
app.delete('/api/flights/:id', async (req, res) => {
  requireValidId(req.params.id);

  const flight = await Flight.findByIdAndDelete(req.params.id);
  if (!flight) throw new ApiError(404, 'Flight not found.');

  res.status(200).json({
    message: 'Flight deleted successfully.',
    id: flight._id,
  });
});

// ---------------------------------------------------------------------------
// Booking API
// ---------------------------------------------------------------------------

// GET all bookings with their flight populated, newest first.
// Optional ?reference= lookup, case-insensitive. Always returns an array.
app.get('/api/bookings', async (req, res) => {
  const filter = {};

  const reference = optionalText(req.query[BOOKING.reference], 'Reference');
  if (reference !== undefined) {
    if (!reference) throw new ApiError(400, 'Reference cannot be empty.');
    filter[BOOKING.reference] = reference.toUpperCase();
  }

  const bookings = await Booking.find(filter)
    .populate(BOOKING.flight)
    .sort({ [BOOKING.createdAt]: -1 });

  res.status(200).json(bookings);
});

// POST create booking
app.post('/api/bookings', async (req, res) => {
  const body = bodyOf(req);

  // The frontend sends the flight as `flight`. `flightId` is also accepted.
  // Either may be a string ID or an object with an _id.
  const rawFlight = body.flightId !== undefined ? body.flightId : body[BOOKING.flight];
  const flightId =
    rawFlight && typeof rawFlight === 'object' ? rawFlight._id : rawFlight;

  if (flightId === undefined || flightId === null || flightId === '') {
    throw new ApiError(400, 'A flight ID is required.');
  }
  if (!isValidId(flightId)) {
    throw new ApiError(400, 'Invalid flight ID.');
  }

  const passengerName = body[BOOKING.passengerName];
  if (typeof passengerName !== 'string' || !passengerName.trim()) {
    throw new ApiError(400, 'Passenger name is required.');
  }

  const email = body[BOOKING.email];
  if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
    throw new ApiError(400, 'A valid email address is required.');
  }

  const phone = optionalText(body[BOOKING.phone], 'Phone number');

  if (phone) {
    const digitCount = phone.replace(/\D/g, '').length;
    const validFormat = /^\+?[0-9][0-9\s().-]*$/.test(phone);

    if (!validFormat || digitCount < 7 || digitCount > 15) {
      throw new ApiError(
      400,
      'Phone number must contain 7 to 15 digits and may include +, spaces, hyphens, or parentheses.'
      );
    }
  }

  const passengers = parsePassengers(body[BOOKING.passengers]);

  const seatClass =
    body[BOOKING.seatClass] === undefined || body[BOOKING.seatClass] === null
      ? DEFAULT_SEAT_CLASS
      : body[BOOKING.seatClass];

  if (!SEAT_CLASSES.includes(seatClass)) {
    throw new ApiError(400, `Seat class must be one of: ${SEAT_CLASSES.join(', ')}.`);
  }

  const flight = await Flight.findById(flightId);
  if (!flight) throw new ApiError(404, 'Flight not found.');

  if (passengers > flight[FLIGHT.seatsAvailable]) {
    throw new ApiError(
      400,
      `Only ${flight[FLIGHT.seatsAvailable]} seat(s) are left on this flight.`
    );
  }

  // Store only the Flight reference. No flight snapshot is copied, and the
  // reference, status and createdAt are left to the model.
  const bookingData = {
    [BOOKING.flight]: flight._id,
    [BOOKING.passengerName]: passengerName.trim(),
    [BOOKING.email]: email.trim(),
    [BOOKING.passengers]: passengers,
    [BOOKING.seatClass]: seatClass,
  };
  if (phone !== undefined) bookingData[BOOKING.phone] = phone;

  const booking = await createBookingWithUniqueReference(bookingData);

  // Populate so the response includes the flight details, as the lookup page does.
  await booking.populate(BOOKING.flight);

  res.status(201).json(booking);
});

// ---------------------------------------------------------------------------
// Unknown routes and central error handling
// ---------------------------------------------------------------------------

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message });
  }

  // Malformed JSON in the request body (raised by express.json()).
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' });
  }

  // Mongoose validation: missing required fields, bad values, min/max, email format.
  if (err.name === 'ValidationError') {
    const reasons = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: reasons.join(' ') });
  }

  // Malformed value for a typed field.
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid value for ${err.path}.` });
  }

  // Duplicate key (unique index), for example a repeated flight number.
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0];
    const message =
      field === FLIGHT.flightNumber
        ? 'A flight with this flight number already exists.'
        : 'A record with this value already exists.';
    return res.status(400).json({ error: message });
  }

  // Unexpected error: log it on the server only, and send a generic message.
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

// ---------------------------------------------------------------------------
// Start: connect to MongoDB first, then listen
// ---------------------------------------------------------------------------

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