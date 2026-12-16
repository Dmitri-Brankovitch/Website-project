# WEBO Flight Booking

WEBO is a flight booking website. Visitors can browse and search flights, open a flight's details page, book a seat, and look up an existing booking using its reference. A Manage Flights page lets the team add, edit and delete flights. Flights and bookings are stored in MongoDB and served through a REST API built with Node.js and Express.

The project was built in two phases:

- **Phase 1:** the front-end pages (landing page, flight search results, manage booking, e-ticket) with light and dark themes.
- **Phase 2:** the back-end (Express + MongoDB), the 7 API routes, and connecting every page to the API with `fetch()`.

## Tech stack

**Front-end**

- HTML, CSS, vanilla JavaScript
- `fetch()` for all data (no hard-coded flight data)
- Light and dark themes

**Back-end**

- Node.js and Express
- Mongoose (MongoDB object modelling)
- cors, dotenv, nodemon (development)

**Database**

- MongoDB Community Server (local)

**Testing**

- Postman collection in `backend/postman/`

## How to run

### Requirements

- Node.js
- MongoDB Community Server installed and running locally on port 27017

### Environment variables

Copy `backend/.env.example` to `backend/.env`:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/webo
```

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `PORT` | Port the server listens on |

`.env`, `node_modules` and database credentials are never committed (see `.gitignore`).

### Commands

```bash
cd backend
npm install
npm run seed
npm run dev
```

- `npm install` installs the dependencies.
- `npm run seed` clears the flights collection and inserts the seed flights.
- `npm run dev` starts the Express server with nodemon.

Then open `http://localhost:3000` in the browser. Do not open the HTML files by double-clicking them: the pages must be served by Express so that the `/api` routes work.

## Database

The database has two collections.

**Flight** (main collection)

| Field | Type | Rules |
|---|---|---|
| `flightNumber` | String | required, unique |
| `airline` | String | required |
| `origin` | String | required |
| `destination` | String | required |
| `departureDate` | Date | required |
| `departureTime` | String | required |
| `arrivalTime` | String | required |
| `price` | Number | required, min 0 |
| `seatsAvailable` | Number | required, min 0 |
| `image` | String | optional (image path) |

**Booking** (created by the visitor)

| Field | Type | Rules |
|---|---|---|
| `reference` | String | auto-generated, unique (used by the lookup page) |
| `flight` | ObjectId | required, ref `Flight` |
| `passengerName` | String | required |
| `email` | String | required, email format |
| `phone` | String | optional |
| `passengers` | Number | required, min 1 |
| `seatClass` | String | `Economy` or `Business`, default `Economy` |
| `status` | String | default `Confirmed` |
| `createdAt` | Date | automatic (timestamps) |

Bookings are not seeded: visitors create them. Running the seed again only resets the flights.

## API routes

All routes are in `backend/server.js`. Errors always use the body `{ "error": "message" }`.

| # | Method | Route | What it does | Success | Errors |
|---|---|---|---|---|---|
| 1 | GET | `/api/flights` | Get all flights. Optional filters: `?origin=` and `?destination=` | 200 array | none |
| 2 | GET | `/api/flights/:id` | Get one flight | 200 flight | 400 wrong id, 404 not found |
| 3 | POST | `/api/flights` | Add a flight | 201 created flight | 400 missing or invalid data |
| 4 | PUT | `/api/flights/:id` | Edit a flight | 200 updated flight | 400 wrong id or data, 404 not found |
| 5 | DELETE | `/api/flights/:id` | Delete a flight | 200 message | 400 wrong id, 404 not found |
| 6 | GET | `/api/bookings` | Get all bookings with their flight details. Optional `?reference=` for the lookup page (always returns an array) | 200 array | none |
| 7 | POST | `/api/bookings` | Create a booking (the server generates the reference) | 201 created booking | 400 missing data, 404 flight not found |

Example body for `POST /api/bookings`:

```json
{
  "flight": "<flight _id>",
  "passengerName": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+201000000000",
  "passengers": 2,
  "seatClass": "Economy"
}
```

## Project structure

```
project/
  backend/
    server.js
    models/        Flight.js, Booking.js
    data.js        seed data
    seed.js        seed script
    postman/       Postman collection
    package.json
    .env.example
  frontend/
    index.html, flight-results.html, ebooking.html, manage-booking.html,
    flight-details.html, manage-flights.html
    config.js (API_BASE), api.js, fields.js, adapters.js, states.js
    CSS, JS, images/
  .gitignore
  README.md
```

## Pages

| Page | Purpose | API used |
|---|---|---|
| `index.html` | Landing page with flight cards loaded from the API | `GET /api/flights` |
| `flight-results.html` | Flight listing and search | `GET /api/flights?origin=&destination=` |
| `flight-details.html` | One flight on its own page, with a booking form | `GET /api/flights/:id`, `POST /api/bookings` |
| `ebooking.html` | e-ticket booking page | `POST /api/bookings` |
| `manage-booking.html` | Booking lookup by reference | `GET /api/bookings?reference=` |
| `manage-flights.html` | Add, edit and delete flights | `GET`, `POST`, `PUT`, `DELETE /api/flights` |

## Team

| Member | Full name | Student ID | Phase 1 contribution | Phase 2 contribution |
|---|---|---|---|---|
| Azmy |  |  | Landing page: HTML + CSS + Figma + light/dark mode | Database foundation: `Flight.js` and `Booking.js` models, `data.js` and `seed.js` (with Maro) |
| Maro |  |  | Landing page: JavaScript | Database & Front-end: `Flight.js` and `Booking.js` models, `data.js` (12 flights) and `seed.js` (with Azmy), `manage-flights.html` & `manage-flights.js` (full flight CRUD), end-to-end persistence testing |
| Joe |  |  | Manage booking page: JavaScript | Back-end & API: GitHub repo sync, `Flight.js` & `Booking.js` schema validation/timestamps, `server.js`, all 7 API routes, 400/404 error handling, Postman tests, end-to-end testing and final submission (with Nour) |
| Nour |  |  | Flight search results page: JavaScript | Front-end architecture & integration: `config.js`, `api.js`, `fields.js`, `adapters.js`, `states.js`, booking lookup integration (`manage-booking.html/js`), navigation wiring, end-to-end testing, README and final submission (with Joe) |
| Mo |  |  | Manage booking, flight search results and e-ticket pages: HTML + CSS (with Mohand) | Front-end: dynamic landing page flight cards (`index.html`) and dynamic flight listing (`flight-results.html/js`) while preserving Figma light/dark designs |
| Mohand |  |  | Manage booking, flight search results and e-ticket pages: HTML + CSS (with Mo) | Front-end: `flight-details.html` (fetch individual flight details) and booking form integration (`POST /api/bookings` with generated reference display) |
| Mazen |  |  | e-ticket page: JavaScript | Back-end & Testing assets: initial backend ZIP structure and Postman collection (`backend/postman/`) |