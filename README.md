# WEBO Flight Booking

WEBO is a flight booking website. Visitors can browse and search flights, open a flight's details page, book a seat, and look up an existing booking using its reference. A Manage Flights page lets the team add, edit and delete flights. Flights and bookings are stored in MongoDB and served through a REST API built with Node.js and Express.

The project was built in two phases:

- **Phase 1:** the front-end pages (landing page, flight search results, manage booking, e-ticket) with light and dark themes.
- **Phase 2:** the Express + MongoDB backend, seven API routes, and integration of the data-driven frontend pages with the backend using `fetch()`.

## Tech stack

**Front-end**

- HTML, CSS, vanilla JavaScript
- `fetch()` for flight and booking data from the backend API
- Static frontend content and city suggestions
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
| `phone` | String | optional; if provided, must contain 7–15 digits (may include +, spaces, hyphens or parentheses) |
| `passengers` | Number | required, min 1 |
| `seatClass` | String | `Economy`, `Business` or `First Class`, default `Economy` |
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
| 6 | GET | `/api/bookings` | Get all bookings with their flight details. Optional `?reference=` for the lookup page (always returns an array) | 200 array | 400 invalid or empty reference query |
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
    fields.js
    models/
      Flight.js
      Booking.js
    seeds.js
    package.json
    package-lock.json
    .env.example
    postman/
      Flight Booking API Tests.postman_collection.json
  frontend/
    index.html
    landing.js
    flight-results.html
    flight-results.js
    flight-details.html
    flight-details.js
    ebooking.html
    ebooking.js
    manage-booking.html
    manage-booking.js
    manage-flights.html
    manage-flights.js
    components.js
    config.js
    api.js
    fields.js
    adapters.js
    states.js
    style.css
    pages.css
    images/
    ebooking-images/
  screenshots/
  .gitignore
  README.md
```

## Pages

| Page | Purpose | API used |
|---|---|---|
| `index.html` | Landing page with flight cards loaded from the API | `GET /api/flights` |
| `flight-results.html` | Flight search results and filtering | `GET /api/flights?origin=&destination=` |
| `flight-details.html` | Displays an individual flight and provides its booking form | `GET /api/flights/:id`, `POST /api/bookings` |
| `ebooking.html` | Flight search form and popular destination selection | No direct API call; submits search to `flight-results.html` |
| `manage-booking.html` | Booking lookup and e-ticket display using a reference | `GET /api/bookings?reference=` |
| `manage-flights.html` | Add, edit and delete flights | `GET`, `POST`, `PUT`, `DELETE /api/flights` |

## Team

| Member | Full name | Student ID | Phase 1 contribution | Phase 2 contribution |
|---|---|---|---|---|
| Azmy | Mohammad Adel Zaki | 2406246737 | Landing page: HTML, CSS, Figma design, and light/dark mode. | Database development with Maro: Flight and Booking models, seed data, and `seeds.js`. |
| Maro | Marwan Mohammad Shehata | 2406249854 | Landing page: JavaScript. | Database and seeding with Azmy; developed the Manage Flights page (`manage-flights.html/js`), including flight CRUD operations and user feedback. |
| Joe | Youssef Taha Elsayed Shahien | 2406243222 | Manage Booking page: JavaScript. | Back-end and API development with Nour: repository organization, MongoDB connection, Express middleware, `server.js`, all seven API routes, validation and error handling, and Postman testing. |
| Nour | Nour Eldin Ehab Said Ali | 2406247640 | Flight Search Results page: JavaScript. | Back-end and API development with Joe; frontend integration helpers (`config.js`, `api.js`, `fields.js`, `adapters.js`, `states.js`), API integration and testing, booking lookup integration, and documentation/screenshots preparation. |
| Mo | Mahmoud Mostafa Mahmoud | 2406243612 | HTML and CSS for the Manage Booking, Flight Search Results, and E-Ticket pages (with Mohand). | Connected the landing page flight cards and flight search results to the backend API while preserving the original Figma design and light/dark themes. |
| Mohand | Mohnad Abdelaziz Mesbah | 2406246854 | HTML and CSS for the Manage Booking, Flight Search Results, and E-Ticket pages (with Mo). | Developed the Flight Details page (`flight-details.html/js`) and integrated the booking form with `POST /api/bookings`. |
| Mazen | Mazen Amr Mahmoud Fouad | 2406248857 | E-Ticket page: JavaScript. | Booking lookup page (`manage-booking.html/js`) and final submission responsibilities, including README, screenshots, `.gitignore`, Google Form preparation, and final repository checks (in collaboration with Nour). |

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