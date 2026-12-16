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

```text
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
  screenshots/
    index_light.png, index_dark.png, flight-results_light.png, flight-results_dark.png,
    flight-details_light.png, flight-details_dark.png, ebooking_light.png, ebooking_dark.png,
    manage-booking_light.png, manage-booking_dark.png, manage-flights_light.png, manage-flights_dark.png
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
| Azmy | Mohammad Adel Zaki | 2406246737 | Landing page: HTML + CSS + Figma + light/dark mode | Database: models, `data.js` and `seed.js` (with Maro) |
| Joe | Youssef Taha Elsayed Shahien | 2406243222 | Manage booking page: JavaScript | Back-end and API: `server.js`, Mongo connection, middleware, config, models (`Flight.js`, `Booking.js`), all 7 routes, 400/404 handling, Postman tests (with Nour), and submission checks |
| Maro | Marwan Mohammad Shehata | 2406249854 | Landing page: JavaScript | Database & Manage Flights: `data.js`, `seed.js` (with Azmy), and `manage-flights.html/js` (CRUD and feedback) |
| Mo | Mahmoud Mostafa Mahmoud | 2406243612 | Manage booking, flight search results and e-ticket pages: HTML + CSS (with Mohand) | Dynamic landing page flight cards and flight search results listing connected to the API (preserving Figma light/dark) |
| Mohand | Mohnad Abdelaziz Mesbah | 2406246854 | Manage booking, flight search results and e-ticket pages: HTML + CSS (with Mo) | Flight details page (`flight-details.html/js`) and booking form submission (`POST /api/bookings`) |
| Nour | Nour Eldin Ehab Said Ali | 2406247640 | Flight search results page: JavaScript | Back-end/API support & Postman tests (with Joe); frontend helpers (`config.js`, `api.js`, `fields.js`, `adapters.js`, `states.js`), booking lookup integration (`manage-booking.html/js`), and README/submission preparation |

## Screenshots

### Landing Page (`index.html`)
| Light Mode | Dark Mode |
|---|---|
| ![Landing Page Light](screenshots/index_light.png) | ![Landing Page Dark](screenshots/index_dark.png) |

### Flight Search Results (`flight-results.html`)
| Light Mode | Dark Mode |
|---|---|
| ![Flight Results Light](screenshots/flight-results_light.png) | ![Flight Results Dark](screenshots/flight-results_dark.png) |

### Flight Details (`flight-details.html`)
| Light Mode | Dark Mode |
|---|---|
| ![Flight Details Light](screenshots/flight-details_light.png) | ![Flight Details Dark](screenshots/flight-details_dark.png) |

### E-Booking (`ebooking.html`)
| Light Mode | Dark Mode |
|---|---|
| ![E-Booking Light](screenshots/ebooking_light.png) | ![E-Booking Dark](screenshots/ebooking_dark.png) |

### Manage Booking (`manage-booking.html`)
| Light Mode | Dark Mode |
|---|---|
| ![Manage Booking Light](screenshots/manage-booking_light.png) | ![Manage Booking Dark](screenshots/manage-booking_dark.png) |

### Manage Flights (`manage-flights.html`)
| Light Mode | Dark Mode |
|---|---|
| ![Manage Flights Light](screenshots/manage-flights_light.png) | ![Manage Flights Dark](screenshots/manage-flights_dark.png) |