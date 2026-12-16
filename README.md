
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
