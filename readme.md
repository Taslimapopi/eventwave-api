# EventWave API

A scalable, modular backend for managing community events, ticket reservations with seat-count inventory, and role-based event organization. Built for **Assignment 2 (EventHive): Event & Ticket Booking Platform**.

## Links

| What              | Link                                           |
| ----------------- | ---------------------------------------------- |
| Live deployment   | https://YOUR-APP.vercel.app                    |
| GitHub repository | https://github.com/YOUR-USERNAME/eventwave-api |
| Interview video   | https://YOUR-VIDEO-LINK                        |

Base URL for every endpoint: `https://YOUR-APP.vercel.app/api/v1`

## Features

- Register and log in with JWT authentication (bcrypt password hashing)
- Role-based access control: `attendee` and `organizer`
- Organizers create, update and delete their own events
- Public event browsing with case-insensitive search on title and description
- Ticket booking with automatic price calculation and seat inventory
- Concurrency-safe booking and cancellation (database transactions with row locks, so seats are never oversold)
- Event update recalculates `available_seats` from the tickets already sold
- Centralized error handling with a custom `AppError` class

## Tech Stack

| Technology     | Usage                                            |
| -------------- | ------------------------------------------------ |
| Node.js (22.x) | Runtime                                          |
| TypeScript     | Strict mode enabled                              |
| Express 5      | Web framework                                    |
| PostgreSQL     | Database (hosted on Neon)                        |
| `pg` (Pool)    | Native driver with parameterized raw SQL, no ORM |
| bcrypt         | Password hashing                                 |
| jsonwebtoken   | JWT generation and verification                  |
| Zod            | Request validation                               |
| Vercel         | Backend deployment                               |

## Architecture

Feature-based (modular) and layered: `route -> controller -> service -> repository`. Only the repository layer runs SQL, and every query is parameterized (`$1, $2`).

```
.
├── README.md
├── schema.sql
├── .env.example
├── package.json
├── tsconfig.json
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── validate.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   └── express.d.ts
    ├── utils/
    │   ├── AppError.ts
    │   ├── parseId.ts
    │   └── sendResponse.ts
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

Each module contains its own route, controller, service, repository, validation schema and interface files.

## Setup

### Prerequisites

- Node.js 22 or newer
- A PostgreSQL database (local, or Neon / Supabase / Aiven)

### Steps

```bash
# 1. Clone and install
git clone https://github.com/YOUR-USERNAME/eventwave-api.git
cd eventwave-api
npm install

# 2. Create your environment file
cp .env.example .env
# then edit .env with your own values

# 3. Create the tables
psql "$DATABASE_URL" -f schema.sql
# (or paste schema.sql into the Neon SQL Editor and run it)

# 4. Start in development mode
npm run dev
```

The server runs at `http://localhost:5000` (or the `PORT` you set).

### Scripts

| Script              | Purpose                                 |
| ------------------- | --------------------------------------- |
| `npm run dev`       | Development server with auto-reload     |
| `npm run typecheck` | Type-check the project (`tsc --noEmit`) |
| `npm run build`     | Production build into `dist/`           |
| `npm start`         | Run the production build                |

### Environment Variables (`.env.example`)

```env
PORT=5000
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=replace_with_a_long_random_string
JWT_EXPIRES_IN=7d
```

| Variable         | Description                      |
| ---------------- | -------------------------------- |
| `PORT`           | Port the server listens on       |
| `DATABASE_URL`   | PostgreSQL connection string     |
| `JWT_SECRET`     | Secret used to sign JWTs         |
| `JWT_EXPIRES_IN` | Token lifetime, for example `7d` |

## Database Schema

The full schema with all constraints is in [`schema.sql`](./schema.sql).

**users**: `id`, `name`, `email` (unique), `password` (hashed), `role` (`attendee` or `organizer`, default `attendee`), `created_at`, `updated_at`

**events**: `id`, `title`, `description`, `category`, `date`, `location`, `total_seats` (> 0), `available_seats` (0 to `total_seats`), `price` (>= 0, 2 decimals), `organizer_id` (FK to users), `created_at`, `updated_at`

**bookings**: `id`, `event_id` (FK to events, `ON DELETE CASCADE`), `attendee_id` (FK to users), `tickets_booked` (> 0), `total_price` (2 decimals), `status` (`confirmed` or `cancelled`, default `confirmed`), `created_at`, `updated_at`

Integrity rules are enforced in the database as well (`CHECK`, `UNIQUE`, `NOT NULL`, foreign keys), in addition to the application checks.

## Authentication

- JWT payload: `{ "id": <user id>, "role": "<role>" }`
- Protected endpoints accept the token in the `Authorization` header in **either** format:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- Missing, malformed, expired or invalid token: `401`
- Valid token but wrong role: `403`
- For endpoints with an `:id`, the resource existence is checked first (`404`), then ownership or permission (`403`).

## Roles and Permissions

| Role        | Allowed actions                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `attendee`  | Register and log in, browse and search events, book tickets, view own bookings, cancel own bookings              |
| `organizer` | Everything an attendee can do (except booking their own events), plus create, update and delete their own events |

## Response Format

**Success**

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

**Error**

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

The `errors` array appears on validation failures. Stack traces and raw SQL errors are never exposed.

### Status Codes

| Code | Meaning                                                                                                                                            |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 200  | Successful GET, PATCH, DELETE                                                                                                                      |
| 201  | Resource created                                                                                                                                   |
| 400  | Validation failure, invalid id, insufficient seats, event already passed, `total_seats` below tickets sold, deletion blocked by confirmed bookings |
| 401  | Missing, expired or invalid token                                                                                                                  |
| 403  | Insufficient role, organizer booking their own event, resource owned by another user                                                               |
| 404  | Resource not found                                                                                                                                 |
| 409  | Duplicate email, or booking already cancelled                                                                                                      |
| 500  | Unexpected server error                                                                                                                            |

---

## API Documentation

### Authentication

#### 1. Register

`POST /api/v1/auth/signup` &nbsp;|&nbsp; Access: Public

`role` is optional and defaults to `attendee`. Only `attendee` and `organizer` are accepted.

Request body:

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

Success `201 Created`:

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

Errors: `400` validation failure, `409` email already registered

#### 2. Login

`POST /api/v1/auth/login` &nbsp;|&nbsp; Access: Public

Request body:

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

Success `200 OK`:

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

Errors: `400` validation failure, `401` invalid email or password (same message for both cases)

### Events

#### 3. Create Event

`POST /api/v1/events` &nbsp;|&nbsp; Access: Protected (organizer only)

Header: `Authorization: Bearer <JWT_TOKEN>`

`organizer_id` is taken from the token (`req.user.id`), never from the request body. `available_seats` starts equal to `total_seats`.

Request body:

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.0
}
```

Success `201 Created`:

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` validation failure, `401` missing or invalid token, `403` caller is not an organizer

#### 4. Get All Events (with optional search)

`GET /api/v1/events` or `GET /api/v1/events?search=TypeScript` &nbsp;|&nbsp; Access: Public

| Query parameter     | Description                                                          |
| ------------------- | -------------------------------------------------------------------- |
| `search` (optional) | Case-insensitive partial match (`ILIKE`) on `title` or `description` |

Events are ordered by `created_at` descending (newest first). An empty result returns `200` with `"data": []`.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

#### 5. Get Single Event

`GET /api/v1/events/:id` &nbsp;|&nbsp; Access: Public

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

Errors: `400` invalid id, `404` event not found

#### 6. Update Event

`PATCH /api/v1/events/:id` &nbsp;|&nbsp; Access: Protected (organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

Updatable fields: `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`. At least one is required, and only the fields present in the body are changed.

Request body (example):

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

Seat adjustment rule: when `total_seats` is updated, `available_seats = new_total_seats - tickets_sold`, where `tickets_sold` is the sum of `tickets_booked` of confirmed bookings. If the result would be negative, the request is rejected with `400`. If `total_seats` is not in the body, `available_seats` is unchanged. Changing `price` only affects future bookings.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

Errors: `400` validation failure, empty body, or `total_seats` below tickets sold; `401`; `403` not the owner; `404` event not found

#### 7. Delete Event

`DELETE /api/v1/events/:id` &nbsp;|&nbsp; Access: Protected (organizer who created the event)

Header: `Authorization: Bearer <JWT_TOKEN>`

An event with any `confirmed` booking cannot be deleted (`400`). Otherwise it is deleted together with its remaining cancelled bookings (cascade).

Success `200 OK`:

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

Errors: `400` event has confirmed bookings, `401`, `403` not the owner, `404` event not found

### Bookings

#### 8. Book Event Tickets

`POST /api/v1/bookings` &nbsp;|&nbsp; Access: Protected (attendee or organizer)

Header: `Authorization: Bearer <JWT_TOKEN>`

Request body:

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

Business rules, in order:

1. Event not found: `404`
2. The caller is the event's organizer: `403`
3. The event date has already passed: `400`
4. `available_seats < tickets_booked`: `400` (insufficient seats)
5. `total_price = event.price * tickets_booked`, `available_seats` is decremented and the booking is created with status `confirmed`

Success `201 Created`:

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

Errors: `400` validation failure, insufficient seats, or event already passed; `401`; `403` organizer booking their own event; `404` event not found

#### 9. Get My Bookings

`GET /api/v1/bookings` &nbsp;|&nbsp; Access: Protected (any authenticated user)

Header: `Authorization: Bearer <JWT_TOKEN>`

Returns only the bookings of the authenticated user, newest first. An empty list returns `200` with `"data": []`.

Success `200 OK`:

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

Errors: `401` missing or invalid token

#### 10. Cancel Booking

`PATCH /api/v1/bookings/:id/cancel` &nbsp;|&nbsp; Access: Protected (the user who owns the booking)

Header: `Authorization: Bearer <JWT_TOKEN>`

Business rules, in order:

1. Booking not found: `404`
2. The booking belongs to another user: `403`
3. The booking is already cancelled: `409`
4. The event date has already passed: `400`
5. The status becomes `cancelled` and `tickets_booked` is added back to the event's `available_seats`

Success `200 OK`:

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

Errors: `400` invalid id or event already passed, `401`, `403` booking belongs to another user, `404` booking not found, `409` already cancelled

---

## Design Notes

- **Concurrency:** booking, cancellation, event update and event delete run inside a database transaction. The event row is locked with `SELECT ... FOR UPDATE`, so two people booking the last seat at the same time cannot oversell it.
- **Price calculation:** `total_price` is computed in PostgreSQL with `NUMERIC`, which avoids floating point rounding errors.
- **SQL injection:** all queries use parameterized placeholders. Dynamic `UPDATE` queries use a fixed whitelist of column names, and values are always parameters.
- **Error handling:** a single global error middleware turns `ZodError`, `AppError` and unexpected errors into the standard response shape.

## Deployment

- Backend: Vercel
- Database: Neon (PostgreSQL)

Environment variables (`DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`) are configured in the Vercel project settings. Run `schema.sql` once on the hosted database before the first request.

## Interview Video

Video link:

Questions answered:

1. QUESTION 1 TITLE
2. QUESTION 2 TITLE

## Author

Taslima Akter
