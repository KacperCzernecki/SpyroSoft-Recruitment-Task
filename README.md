# EV Charging Planner

A full-stack application for exploring the UK's electricity generation mix, finding cleaner charging periods, and managing electric vehicle charging reservations.

The application uses real electricity generation data from the UK Carbon Intensity API and allows users to compare clean energy availability across three selected calendar days.

## Features

### Energy Mix

- View the electricity generation mix for three consecutive UTC calendar days.
- Compare the percentage of clean energy sources.
- See the contribution of individual generation sources.
- Identify the day with the highest clean energy share.
- Display data completeness and the number of available half-hourly intervals.
- Select a custom reference date for the analysis.

### Best Charging Window

- Select a charging duration between 1 and 6 hours.
- Find the time window with the highest average clean energy share.
- Analyze half-hourly electricity generation data.
- Support charging windows that cross calendar-day boundaries.

### Charging Reservations

- Browse available charging stations.
- Create reservations for a selected charging station.
- View personal reservations.
- Cancel existing reservations.
- Display reservations in list and calendar views.
- Prevent overlapping reservations for the same charging station.

## Tech Stack

**Frontend**

- React
- TypeScript
- Vite
- Tailwind CSS v4
- Vitest
- React Testing Library

**Backend**

- Node.js
- TypeScript
- Native `node:http` module
- PostgreSQL
- Neon

**External API**

[UK Carbon Intensity API](https://carbon-intensity.github.io/api-definitions/)

## Project Structure

```text
project/
├── backend/
│   └── src/
│       ├── chargers/
│       ├── charging/
│       ├── database/
│       │   └── migrations/
│       ├── energy/
│       ├── reservations/
│       └── index.ts
│
└── frontend/
    └── src/
        ├── components/
        ├── services/
        ├── types/
        ├── test/
        ├── App.tsx
        └── main.tsx
```

## Running Locally

### Prerequisites

- Node.js
- npm
- A Neon PostgreSQL database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/KacperCzernecki/SpyroSoft-Recruitment-Task.git
cd SpyroSoft-Recruitment-Task
```

### 2. Configure the database

1. Create a PostgreSQL database using [Neon](https://neon.tech/).
2. Copy your database connection string from the Neon dashboard.
3. Create a `.env` file in the `backend/` directory.
4. Add your connection string:

```env
DATABASE_URL=your_neon_connection_string
```

5. Apply the SQL migration files from `backend/src/database/migrations/` in the correct order using the Neon SQL Editor or another PostgreSQL client.

The migrations create the required database tables, constraints, and demo charging station data.

**Important:** Keep your `.env` file private. Never commit database credentials or environment files to Git.

### 3. Start the backend

Open a terminal:

```bash
cd backend
npm install
npm run build
npm start
```

The backend runs at:

`http://localhost:3000`

#### Development mode

For automatic recompilation and server restarts, use two terminals:

Terminal 1:

```bash
npm run dev
```

Terminal 2:

```bash
npm run start:dev
```

### 4. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite displays the local frontend URL in the terminal.

The frontend uses the Vite development proxy to forward `/api` requests to the backend.

## Running Tests

### Backend

```bash
cd backend
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

### Frontend

```bash
cd frontend
npm test -- --run
```

The frontend currently includes 15 tests covering the reservation form and energy mix component.

Tests focus on important application behavior, including:

- Data loading and error handling.
- Form validation.
- Successful reservation creation.
- Reservation conflicts.
- Date selection.
- Incomplete energy data.
- Empty API responses.

## Key Design Decisions

### Native Node.js HTTP server

The backend uses Node.js native `http` instead of a framework such as Express.

This was a deliberate learning decision. It provides a better understanding of HTTP requests, responses, routing, request body parsing, and server-side error handling.

### PostgreSQL reservation integrity

Reservation conflicts are prevented at the database level using a PostgreSQL exclusion constraint and `tstzrange`.

Reservations use half-open time ranges `[start, end)`, which means adjacent reservations are allowed while overlapping reservations are rejected.

This ensures consistency even when multiple requests attempt to reserve the same charging station simultaneously.

### Anonymous reservation ownership

The application does not require user registration or login.

Instead, the backend generates an anonymous UUID stored in an HTTP-only cookie. Reservations are associated with this identifier, allowing users to retrieve and cancel their own reservations.

The cookie is an anonymous ownership mechanism, not a full authentication system.

### Time zone handling

The application uses two different time-handling approaches depending on the feature:

- **Energy analysis:** UTC calendar days are used to keep electricity generation intervals consistent.
- **Reservations:** Users select dates and times in the `Europe/London` time zone. The backend and database store timestamps as `timestamptz`.

The frontend uses the Temporal API to convert UK local times into UTC instants and to handle daylight saving time transitions.

Reservation start and end times must use half-hour increments, while reservation duration must be between 1 and 6 whole hours.

### Incomplete energy data

The application does not treat missing generation intervals as zero.

Each day displays the number of available intervals and whether the data is complete. This avoids presenting misleading averages when the API returns incomplete data.

### Separation of responsibilities

The backend is divided into feature-based modules:

- `energy`
- `charging`
- `chargers`
- `reservations`

HTTP controllers handle requests and responses, services contain application logic, and database access is kept separate from business logic.

Database migrations are maintained as plain SQL files rather than relying on an ORM or migration framework.

## Additional Improvements

Beyond the core functionality, the project includes:

- Custom reference date selection for energy analysis.
- Comparison of three consecutive days.
- Half-hourly charging time selection.
- UK daylight saving time validation, including ambiguous and nonexistent local times.
- Detection of incomplete electricity generation data.
- Charging windows that can span multiple days.
- Database-level protection against overlapping reservations.
- Anonymous reservation ownership without requiring user accounts.
- Both list and calendar views for managing reservations.
- Automated tests for important frontend and backend behavior.
- Explicit error handling for API failures and reservation conflicts.

## API Endpoints

| Method | Endpoint                    | Description                          |
| ------ | --------------------------- | ------------------------------------ |
| GET    | `/api/energy/mix`           | Retrieve daily energy generation mix |
| GET    | `/api/charging/best-window` | Find the cleanest charging window    |
| GET    | `/api/chargers`             | Retrieve available charging stations |
| GET    | `/api/reservations`         | Retrieve the client's reservations   |
| POST   | `/api/reservations`         | Create a reservation                 |
| DELETE | `/api/reservations/:id`     | Cancel a reservation                 |

## Future Improvements

- More comprehensive integration and end-to-end tests.
- Runtime validation of external API responses.
- Stronger reservation ownership and authentication mechanisms.
- Improved reservation availability checking.
- Additional error reporting and monitoring.
