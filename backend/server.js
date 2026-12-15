require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
const { FLIGHT, BOOKING } = require('./fields');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve the Phase 1 site from ../frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', db: mongoose.connection.name });
});

// ----- STUB ROUTES: fixed responses so pages can call real URLs.

const sampleFlight = {
  _id: '000000000000000000000001',
  [FLIGHT.flightNumber]: 'WB101',
  [FLIGHT.airline]: 'WEBO Air',
  [FLIGHT.origin]: 'Cairo',
  [FLIGHT.destination]: 'Dubai',
  [FLIGHT.departureDate]: '2027-01-10',
  [FLIGHT.departureTime]: '09:00',
  [FLIGHT.arrivalTime]: '12:30',
  [FLIGHT.price]: 199,
  [FLIGHT.seatsAvailable]: 42,
  [FLIGHT.image]: 'images/hero.jpg',
};

app.get('/api/flights', (req, res) => res.status(200).json([sampleFlight]));
app.get('/api/flights/:id', (req, res) => res.status(200).json(sampleFlight));
app.post('/api/flights', (req, res) => res.status(201).json(sampleFlight));
app.put('/api/flights/:id', (req, res) => res.status(200).json(sampleFlight));
app.delete('/api/flights/:id', (req, res) => res.status(200).json({ message: 'Flight deleted (stub)' }));

app.get('/api/bookings', (req, res) => res.status(200).json([]));
app.post('/api/bookings', (req, res) => res.status(201).json({
  _id: '000000000000000000000002',
  [BOOKING.reference]: 'STUB123',
  [BOOKING.status]: 'Confirmed',
}));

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