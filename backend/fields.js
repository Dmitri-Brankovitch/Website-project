// Field names used by the server. Nour copies these into frontend/fields.js.
// Change a name here and in frontend/fields.js in the same commit.

const FLIGHT = {
  flightNumber: 'flightNumber',
  airline: 'airline',
  origin: 'origin',
  destination: 'destination',
  departureDate: 'departureDate',
  departureTime: 'departureTime',
  arrivalTime: 'arrivalTime',
  price: 'price',
  seatsAvailable: 'seatsAvailable',
  image: 'image',
};

const BOOKING = {
  reference: 'reference',
  flight: 'flight',
  passengerName: 'passengerName',
  email: 'email',
  phone: 'phone',
  passengers: 'passengers',
  seatClass: 'seatClass',
  status: 'status',
  createdAt: 'createdAt',
};

// Enum and default values shared by models and routes
const SEAT_CLASSES = ['Economy', 'Business'];
const DEFAULT_SEAT_CLASS = 'Economy';
const DEFAULT_STATUS = 'Confirmed';

module.exports = { FLIGHT, BOOKING, SEAT_CLASSES, DEFAULT_SEAT_CLASS, DEFAULT_STATUS };