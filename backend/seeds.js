require('dotenv').config();
const mongoose = require('mongoose');
const Flight = require('./models/Flight');
const { FLIGHT } = require('./fields');

const flights = [
  { flightNumber: 'WB101', airline: 'WEBO Air', origin: 'Cairo', destination: 'Dubai', departureDate: '2027-01-10', departureTime: '09:00', arrivalTime: '12:30', price: 199, seatsAvailable: 42, image: 'images/hero.jpg' },
  { flightNumber: 'MS985', airline: 'EgyptAir', origin: 'Cairo', destination: 'London', departureDate: '2027-01-12', departureTime: '09:30', arrivalTime: '14:00', price: 8500, seatsAvailable: 28, image: 'images/stamp-Venice.jpg' },
  { flightNumber: 'BA154', airline: 'British Airways', origin: 'Cairo', destination: 'London', departureDate: '2027-01-15', departureTime: '11:15', arrivalTime: '16:25', price: 10200, seatsAvailable: 15, image: 'images/stamp-Amsterdam.jpg' },
  { flightNumber: 'TK691', airline: 'Turkish Airlines', origin: 'Cairo', destination: 'Istanbul', departureDate: '2027-01-18', departureTime: '15:40', arrivalTime: '19:00', price: 4900, seatsAvailable: 33, image: 'images/stamp-Istanbul.jpg' },
  { flightNumber: 'LH581', airline: 'Lufthansa', origin: 'Cairo', destination: 'Frankfurt', departureDate: '2027-01-20', departureTime: '18:20', arrivalTime: '22:05', price: 11500, seatsAvailable: 9, image: 'images/stamp-Switzerland.jpg' },
  { flightNumber: 'AF552', airline: 'Air France', origin: 'Alexandria', destination: 'Paris', departureDate: '2027-01-22', departureTime: '08:10', arrivalTime: '12:40', price: 9300, seatsAvailable: 21, image: 'images/stamp-Venice.jpg' },
  { flightNumber: 'KL554', airline: 'KLM', origin: 'Cairo', destination: 'Amsterdam', departureDate: '2027-01-25', departureTime: '07:45', arrivalTime: '12:15', price: 8800, seatsAvailable: 18, image: 'images/stamp-Amsterdam.jpg' },
  { flightNumber: 'SV312', airline: 'Saudia', origin: 'Cairo', destination: 'Jeddah', departureDate: '2027-02-01', departureTime: '06:30', arrivalTime: '08:45', price: 3900, seatsAvailable: 50, image: 'images/stamp-jeddah.jpg' },
  { flightNumber: 'RJ508', airline: 'Royal Jordanian', origin: 'Cairo', destination: 'Amman', departureDate: '2027-02-03', departureTime: '10:20', arrivalTime: '11:35', price: 2100, seatsAvailable: 40, image: 'images/stamp-Jordan.jpg' },
  { flightNumber: 'TG905', airline: 'Thai Airways', origin: 'Cairo', destination: 'Bangkok', departureDate: '2027-02-08', departureTime: '16:00', arrivalTime: '09:15', price: 12900, seatsAvailable: 12, image: 'images/stamp-bangkok.jpg' },
  { flightNumber: 'LX163', airline: 'Swiss', origin: 'Cairo', destination: 'Zurich', departureDate: '2027-02-12', departureTime: '13:05', arrivalTime: '17:30', price: 10900, seatsAvailable: 16, image: 'images/stamp-Switzerland.jpg' },
  { flightNumber: 'QF202', airline: 'Qantas', origin: 'San Francisco', destination: 'Austin', departureDate: '2027-02-16', departureTime: '08:00', arrivalTime: '11:40', price: 5300, seatsAvailable: 24, image: 'images/stamp-Austin.jpg' },

  // --- Added to match homepage / ebooking destination links ---
  { flightNumber: 'AZ781', airline: 'ITA Airways', origin: 'Cairo', destination: 'Rome', departureDate: '2027-02-20', departureTime: '10:00', arrivalTime: '13:20', price: 7600, seatsAvailable: 22, image: 'ebooking-images/rome.jpg' },
  { flightNumber: 'WB204', airline: 'WEBO Air', origin: 'Cairo', destination: 'Venice', departureDate: '2027-02-22', departureTime: '14:30', arrivalTime: '18:10', price: 8100, seatsAvailable: 19, image: 'images/stamp-Venice.jpg' },
  { flightNumber: 'WB305', airline: 'WEBO Air', origin: 'Cairo', destination: 'Sfax', departureDate: '2027-02-25', departureTime: '07:15', arrivalTime: '09:00', price: 1800, seatsAvailable: 36, image: 'images/stamp-sfax.jpg' },
  { flightNumber: 'WB410', airline: 'WEBO Air', origin: 'Cairo', destination: 'Maldives', departureDate: '2027-03-01', departureTime: '20:00', arrivalTime: '08:30', price: 13400, seatsAvailable: 14, image: 'ebooking-images/maldives.jpg' },
];

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB:', mongoose.connection.name);

  await Flight.deleteMany({});
  const docs = flights.map(f => {
    const doc = {};
    for (const [key, field] of Object.entries(FLIGHT)) {
      if (field === FLIGHT.departureDate) {
        doc[field] = new Date(f[key] + 'T00:00:00.000Z');
      } else {
        doc[field] = f[key];
      }
    }
    return doc;
  });
  const inserted = await Flight.insertMany(docs);
  console.log(`Seeded ${inserted.length} flights.`);

  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
