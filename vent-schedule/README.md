# VentSchedule

A web app for building-services engineers to organise room ventilation calculations in a
**Project > Building > Floor > Room** hierarchy and see the resulting supply and extract airflow
at every level.

## Features

- **Hierarchy:** create, rename, delete and (for projects) archive/restore projects, buildings, floors and rooms.
- **Reusable criteria templates:** name your own room types (bathroom, office, ...) built from
  air changes per hour, L/s per m², L/s per person or a fixed flow rate. Combine criteria by
  adding them together or by comparing and choosing one.
- **Per-room control:** assign a template or override with room-specific criteria, set occupancy,
  and choose supply, extract or both. For both, set the opposing flow as a percentage of the
  reference side (e.g. supply 100 L/s with extract at 90% gives 90 L/s extract).
- **Airflow results:** a large supply (green) / extract (red) card per room, plus totals for each
  floor, building, project and ventilation system.
- **Ventilation systems:** group any rooms, whole floors or whole buildings into a named system.
- **Excel export:** download a project's room schedule, totals and system totals as `.xlsx`.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot (Spring MVC), Spring Data JPA, Bean Validation |
| Database | PostgreSQL, schema managed with Flyway migrations |
| Frontend | React, TypeScript, Vite, Bootstrap |
| Testing | JUnit 5, Testcontainers, Vitest, Testing Library |
| Export | Apache POI |

## How it is built

The project was built test-first (TDD). The calculation engine lives in
`src/main/java/io/github/shafihi/ventschedule/calculation` as plain Java with no Spring or
database dependencies, so the engineering logic can be tested in isolation. Controllers,
services and repositories sit around it.

## Running it locally

You need Java 21+, Node.js and Docker (Testcontainers starts a temporary PostgreSQL).

**Backend** (from `vent-schedule/`):

```bash
./mvnw spring-boot:test-run
```

This starts the API on `http://localhost:8080` with a temporary database that is wiped on restart.

**Frontend** (from `vent-schedule/frontend/`):

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Requests to `/api` are proxied to the backend.

## Running it with Docker

One command runs the whole app (Spring Boot + React + PostgreSQL + a Caddy HTTPS proxy):

```bash
cp .env.example .env        # then set POSTGRES_PASSWORD
docker compose up -d --build
```

Open `http://localhost` (or the `HTTP_PORT` you set). Data is kept in a Docker volume. On a
server, set `DOMAIN` to your domain and `COOKIE_SECURE=true` in `.env`; Caddy then obtains an
HTTPS certificate automatically.

## Tests

```bash
./mvnw test          # backend, from vent-schedule/
npm test             # frontend, from vent-schedule/frontend/
```

## Status and limitations

- Accounts use email and password. There is no password reset or email verification yet.
- The calculations are an aid, not a substitute for professional judgement. Results must be
  checked by a qualified engineer.

## Licence

Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). You are welcome to
read, run and learn from the code for noncommercial purposes. For commercial use, please get in
touch to arrange a licence.
