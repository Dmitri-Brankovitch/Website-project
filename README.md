# WEBO Flight Booking

A flight booking website where visitors can search flights, view flight details, book a seat, and look up an existing booking by its reference. Flights and bookings are stored in MongoDB and served through a REST API built with Express.

## Tech stack

- Front-end: HTML, CSS, vanilla JavaScript (`fetch()` for all data)
- Back-end: Node.js, Express, Mongoose
- Database: MongoDB

## Requirements

- Node.js
- MongoDB (local instance or a MongoDB Atlas connection string)

## Environment variables

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `PORT` | Port the server listens on |

## How to run

```bash
cd backend
npm install
npm run seed
npm run dev
```

Then open `http://localhost:PORT` in the browser. Do not open the HTML files by double-clicking them, the pages must be served by the Express server so that `/api` works.

## API routes

_To be completed by Mazen._

## Team

_To be completed by Mazen, each member fills their own row (full name, student ID, main contribution)._

## Screenshots

_To be completed by Mazen (main pages in light and dark mode)._

## Database Setup (MongoDB)
This project uses MongoDB with two collections:
- `flights` — main collection (seeded with 12 flights)
- `bookings` — created when visitors book a flight

### 1. Start MongoDB
Make sure MongoDB is running locally on port 27017 (or use MongoDB Compass / Atlas).

### 2. Configure environment
Copy `backend/.env.example` to `backend/.env`:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/webo
```

### 3. Install dependencies

```sh
cd backend
npm install
```

### 4. Seed the main collection (12 flights)

```bash
npm run seed
```

### 5. Run the server

```bash
npm run dev
```

Open `http://localhost:3000`.
