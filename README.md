# Inventory Reservation System

A production-grade backend system for handling high-concurrency inventory reservations safely using PostgreSQL row-level locking, PgBouncer connection pooling, and idempotency guarantees.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Database Schema](#database-schema)
- [Concurrency Strategy](#concurrency-strategy)
- [Idempotency Support](#idempotency-support)
- [PgBouncer Configuration](#pgbouncer-configuration)
- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Running with Docker (Infrastructure Only)](#running-with-docker-infrastructure-only)
- [Running Fully Dockerized](#running-fully-dockerized)
- [API Reference](#api-reference)
- [Load Testing](#load-testing)
- [Logging](#logging)
- [Failure Handling](#failure-handling)
- [Assumptions & Tradeoffs](#assumptions--tradeoffs)
- [Future Improvements](#future-improvements)
- [Author](#author)

---

## Features

- Safe inventory reservation with stock consistency guarantees
- Wallet balance deduction with atomic transactions
- PostgreSQL row-level locking (`SELECT ... FOR UPDATE`)
- Idempotency support via request header key
- PgBouncer transaction pooling for high-concurrency scalability
- Structured logging with Winston
- Load testing support via autocannon
- Fully Dockerized infrastructure

---

## Tech Stack

| Technology     | Purpose                      |
| -------------- | ---------------------------- |
| Node.js        | Backend runtime              |
| Express.js     | API framework                |
| PostgreSQL 16  | Primary database             |
| PgBouncer      | Connection pooling           |
| Redis 7        | Future queue / cache support |
| TypeScript     | Type safety                  |
| Docker Compose | Local infrastructure         |
| Winston        | Structured logging           |
| Yup            | Request validation           |
| autocannon     | Load testing                 |

---

## Architecture

```
Client Request
      ↓
Express API  (Port 3000)
      ↓
PgBouncer    (Port 6432 → internal 5432)
      ↓
PostgreSQL   (Port 5432)
```

**Docker Network Layout:**

```
┌─────────────────────────────────────────────┐
│              Docker Network                 │
│                                             │
│  ┌──────────┐    ┌───────────┐              │
│  │   app    │───▶│ pgbouncer │              │
│  │ :3000    │    │ :5432     │              │
│  └──────────┘    └─────┬─────┘              │
│                        │                    │
│                  ┌─────▼─────┐              │
│                  │ postgres  │              │
│                  │ :5432     │              │
│                  └───────────┘              │
│                                             │
│  ┌──────────┐                               │
│  │  redis   │                               │
│  │ :6379    │                               │
│  └──────────┘                               │
└─────────────────────────────────────────────┘
```

> **Note:** Inside the Docker network, the app connects to `pgbouncer:5432` (container port).
> The `6432` port is only exposed to the host machine.

---

## Database Schema

### users

| Column         | Type      | Notes                  |
| -------------- | --------- | ---------------------- |
| id             | BIGSERIAL | Primary key            |
| name           | VARCHAR   | User display name      |
| wallet_balance | NUMERIC   | Prepaid wallet balance |

### items

| Column         | Type      | Notes                       |
| -------------- | --------- | --------------------------- |
| id             | BIGSERIAL | Primary key                 |
| name           | VARCHAR   | Item name                   |
| stock          | INTEGER   | Total available stock       |
| reserved_stock | INTEGER   | Currently reserved quantity |
| price          | NUMERIC   | Price per unit              |

### reservations

| Column          | Type    | Notes                        |
| --------------- | ------- | ---------------------------- |
| id              | UUID    | Primary key                  |
| user_id         | BIGINT  | FK → users.id                |
| item_id         | BIGINT  | FK → items.id                |
| quantity        | INTEGER | Reserved quantity            |
| item_price      | NUMERIC | Unit price at reservation    |
| total_amount    | NUMERIC | Total charged amount         |
| status          | VARCHAR | pending / confirmed / failed |
| idempotency_key | VARCHAR | Unique per client request    |

---

## Concurrency Strategy

The system uses PostgreSQL row-level locking inside transactions:

```sql
BEGIN;
  SELECT * FROM items WHERE id = $1 FOR UPDATE;
  SELECT * FROM users WHERE id = $2 FOR UPDATE;
  -- check stock and wallet
  -- deduct and insert reservation
COMMIT;
```

This guarantees:

- Stock never becomes negative under concurrent load
- Wallet deductions are always accurate
- Concurrent updates are serialized safely

### Why Not Redis Distributed Locking?

Both inventory state and wallet balance live in PostgreSQL. Using database-level transactions provides strong consistency and atomicity without adding Redis as a distributed coordination layer. This keeps the architecture simple and correct.

---

## Idempotency Support

Every reservation request requires an `idempotency-key` header.

```http
idempotency-key: <unique-client-generated-key>
```

If the same key is sent again, the original response is returned without re-processing the transaction. This prevents:

- Duplicate reservations
- Double wallet deductions
- Retry-related inconsistencies

---

## PgBouncer Configuration

### Pool Mode: Transaction

```ini
pool_mode = transaction
```

Transaction pooling assigns a database connection only for the duration of a single transaction, not the entire client session. This allows thousands of clients with far fewer PostgreSQL connections.

**Tradeoff:** Session-level state (prepared statements, session variables) is not preserved between queries. This is acceptable because the API is stateless.

---

## Prerequisites

Ensure the following are installed before running locally:

| Tool           | Version | Install                            |
| -------------- | ------- | ---------------------------------- |
| Node.js        | >= 20.x | https://nodejs.org                 |
| npm            | >= 10.x | Included with Node.js              |
| Docker         | >= 24.x | https://docs.docker.com/get-docker |
| Docker Compose | >= 2.x  | Included with Docker Desktop       |

---

## Local Development Setup

This runs the **API locally** (on your machine) while PostgreSQL, PgBouncer, and Redis run in Docker.

### 1. Clone the Repository

```bash
git clone <repository-url>
cd inventory-reservation-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Environment File

Create a `.env` file in the root of the project:

```env
PORT=3000

# For local dev — connects via host-exposed PgBouncer port
DATABASE_URL=postgresql://postgres:postgres@localhost:6432/inventory_db

REDIS_HOST=localhost
REDIS_PORT=6379

NODE_ENV=development
```

> **Note:** When running the app locally (outside Docker), use `localhost:6432` to reach PgBouncer via its host-exposed port.

### 4. Start Infrastructure (Docker)

```bash
docker compose up -d postgres redis pgbouncer
```

This starts only the infrastructure services, not the app container.

Verify all three containers are running:

```bash
docker compose ps
```

Expected output:

```
NAME                     STATUS
inventory_postgres       running
inventory_pgbouncer      running
inventory_redis          running
```

### 5. Run Migrations

```bash
npm run migrate
```

### 6. Seed the Database

```bash
npm run seed
```

### 7. Start the Development Server

```bash
npm run dev
```

The API will be available at: `http://localhost:3000`

---

## Running Fully Dockerized

This runs **everything** inside Docker including the app container.

### 1. Create Environment File

Create a `.env` file in the root of the project:

```env
PORT=3000

# For Docker — app communicates with pgbouncer on its internal container port
DATABASE_URL=postgresql://postgres:postgres@pgbouncer:5432/inventory_db

REDIS_HOST=redis
REDIS_PORT=6379

NODE_ENV=development
```

> **Important:** Inside Docker, use `pgbouncer:5432` (internal container port), **not** `pgbouncer:6432`. The `6432` port is only exposed to the host machine.

### 2. Start All Services

```bash
docker compose up -d
```

### 3. Run Migrations

```bash
docker compose exec app npm run migrate
```

### 4. Seed the Database

```bash
docker compose exec app npm run seed
```

The API will be available at: `http://localhost:3000`

---

## Environment Variables Reference

| Variable       | Description                  | Local Dev Value                                              | Docker Value                                                 |
| -------------- | ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| `PORT`         | Port the API listens on      | `3000`                                                       | `3000`                                                       |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:6432/inventory_db` | `postgresql://postgres:postgres@pgbouncer:5432/inventory_db` |
| `REDIS_HOST`   | Redis hostname               | `localhost`                                                  | `redis`                                                      |
| `REDIS_PORT`   | Redis port                   | `6379`                                                       | `6379`                                                       |
| `NODE_ENV`     | Node environment             | `development`                                                | `development`                                                |

---

## API Reference

### Reserve Inventory

**Endpoint**

```
POST /api/v1/reservations/reserve-item
```

**Headers**

```http
Content-Type: application/json
idempotency-key: <unique-key>
```

**Request Body**

```json
{
  "userId": 1,
  "itemId": 1,
  "quantity": 1
}
```

**Success Response** `200 OK`

```json
{
  "success": true,
  "message": "Inventory reserved successfully",
  "data": {
    "userId": 1,
    "itemId": 1,
    "quantity": 1
  }
}
```

**Error — Insufficient Stock** `400`

```json
{
  "success": false,
  "message": "Insufficient stock available"
}
```

**Error — Insufficient Wallet Balance** `400`

```json
{
  "success": false,
  "message": "Insufficient wallet balance"
}
```

---

## Load Testing

Run the load test against the reservation endpoint:

```bash
npm run load:test
```

### Concurrency Validation Results

Scenario: 100+ concurrent users attempting to reserve from 5 remaining stock units.

| Check                                       | Result  |
| ------------------------------------------- | ------- |
| Stock never went negative                   | ✅ Pass |
| No duplicate reservations                   | ✅ Pass |
| Wallet balance stayed accurate              | ✅ Pass |
| Conflicting transactions rolled back safely | ✅ Pass |

---

## Logging

Structured logs are emitted via Winston and include:

- Request identifiers
- Transaction start / commit / rollback events
- Database errors
- Deadlock detection
- Lock timeout warnings
- Duplicate idempotency key hits

---

## Failure Handling

| Failure Type         | Behavior                                 |
| -------------------- | ---------------------------------------- |
| Deadlock             | Transaction rolled back, error logged    |
| Lock timeout         | Transaction rolled back, error logged    |
| Insufficient stock   | Transaction rolled back, 400 returned    |
| Insufficient balance | Transaction rolled back, 400 returned    |
| Duplicate request    | Previous response returned (idempotency) |
| Invalid payload      | Validation error, 422 returned           |

---

## Assumptions & Tradeoffs

### Assumptions

- Wallet balance is prepaid (no payment gateway involved)
- Inventory reservation is immediate (no async queue)
- Reservation expiration is out of scope for this version
- PostgreSQL is the single source of truth for stock and wallet state

### Tradeoffs

**PostgreSQL row locking vs Redis distributed locking**

Redis distributed locks add network round-trips and split-brain failure modes. Since both inventory and wallet state live in PostgreSQL, row-level locking inside transactions provides all required consistency guarantees at lower complexity.

**Transaction pooling vs session pooling**

Transaction pooling was chosen for better scalability under high-concurrency workloads. The tradeoff is that session-level features (prepared statements, `SET` variables) are unavailable between queries. This is acceptable given the API is fully stateless.

---

## Docker Compose Services

| Service   | Image               | Internal Port | Host Port |
| --------- | ------------------- | ------------- | --------- |
| app       | Custom (Dockerfile) | 3000          | 3000      |
| postgres  | postgres:16         | 5432          | 5432      |
| pgbouncer | edoburu/pgbouncer   | 5432          | 6432      |
| redis     | redis:7-alpine      | 6379          | 6379      |

---

## Future Improvements

- Reservation expiration via scheduled jobs
- BullMQ background workers for async processing
- Prometheus metrics endpoint
- OpenTelemetry distributed tracing
- Redis caching for read-heavy inventory queries
- Horizontal API scaling with load balancer
- Distributed event processing

---

## Author

**Gaurav Jethva**
