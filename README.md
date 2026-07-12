# TransitOps_Solution_Team_Tech_Titans-
Smart Transport Operations Platform for vehicle, driver, trip, maintenance and fleet analytics management.
TransitOps

Smart Transport Operations Platform — vehicle, driver, trip, maintenance, and fleet analytics management for logistics operators still running dispatch off spreadsheets and paper logs.

Built for the hackathon by Team Tech Titans.


The Problem

Logistics companies routinely lose track of their fleet through manual processes: vehicles get double-booked, drivers with expired licenses get sent out anyway, maintenance gets missed until something breaks down mid-route, and nobody has real visibility into which vehicles are actually profitable.

The Solution

TransitOps centralizes the full lifecycle of fleet operations — vehicle registry, driver management, trip dispatch, maintenance, fuel/expense logging, and reporting — behind a rules engine that enforces itself. A vehicle or driver can't be double-booked. A trip can't exceed a vehicle's load capacity. A vehicle in maintenance is automatically pulled out of the dispatch pool. None of this depends on someone remembering to check.


Tech Stack

LayerTechnologyFrontendReact (Vite) + Tailwind CSS + React RouterBackendNode.js + ExpressDatabaseMongoDB + MongooseAuthJWT + bcrypt, Role-Based Access Control

No AI/LLM integration and no third-party APIs are used — every feature runs on data the app itself owns.


User Roles


Fleet Manager — oversees the fleet, registers vehicles, manages maintenance
Driver — assigned to trips, subject to license and status checks
Safety Officer — monitors driver compliance and license validity
Financial Analyst — reviews operational cost, fuel spend, and ROI


Any of the four roles can be selected at signup for this MVP.


Core Features


Authentication & RBAC — JWT-based login/signup with role-scoped access
Dashboard — live KPIs: Active Vehicles, Available Vehicles, Vehicles in Maintenance, Active Trips, Pending Trips, Drivers On Duty, Fleet Utilization (%)
Vehicle Registry — CRUD with a unique registration number, status lifecycle (Available → OnTrip → InShop → Retired)
Driver Management — CRUD with a unique license number, license expiry tracking, status lifecycle (Available → OnTrip → OffDuty → Suspended)
Trip Management — full lifecycle (Draft → Dispatched → Completed/Cancelled) with validation on every dispatch
Maintenance — logging a maintenance record automatically pulls a vehicle out of the dispatch pool; closing it restores availability
Fuel & Expense Tracking — per-vehicle logs feeding automatic operational cost calculations
Reports — Fuel Efficiency, Fleet Utilization, Operational Cost, Vehicle ROI, with CSV export


Enforced Business Rules


Vehicle registration numbers and driver license numbers must be unique.
Retired or in-maintenance vehicles never appear in trip dispatch options.
Drivers with an expired license or Suspended status cannot be assigned to a trip.
A vehicle or driver already OnTrip cannot be assigned to another trip.
Cargo weight cannot exceed the assigned vehicle's maximum load capacity.
Dispatching a trip sets both the vehicle and driver to OnTrip.
Completing a trip returns both to Available and records final odometer/fuel figures.
Cancelling a dispatched trip restores both to Available.
Opening a maintenance record sets the vehicle to InShop.
Closing a maintenance record restores the vehicle to Available (unless it's Retired).



Project Structure

/
├── frontend/     React SPA (Vite + Tailwind)
├── backend/      Express API + Mongoose models
├── database/     Seed script
├── docs/         Architecture notes, demo script, QA checklist
└── demo/         Demo recording assets


Getting Started

Prerequisites


Node.js 18+
A MongoDB instance — either local (mongod) or a free MongoDB Atlas cluster


1. Backend

bashcd backend
cp .env.example .env      # fill in MONGO_URI, JWT_SECRET, PORT, CORS_ORIGIN
npm install
npm run dev                # runs on http://localhost:5000

2. Seed demo data

bashnpm run seed                # from /backend — creates demo users, vehicles, and drivers

3. Frontend

bashcd frontend
cp .env.example .env      # VITE_API_URL, defaults to http://localhost:5000
npm install
npm run dev                # runs on http://localhost:5173

4. Verify

GET http://localhost:5000/health   →  { "status": "ok", "db": "connected" }

Then open http://localhost:5173 in your browser, sign up, and log in.


API Overview

POST   /api/auth/signup
POST   /api/auth/login
GET    /api/dashboard/kpis

GET    /api/vehicles            POST /api/vehicles           PATCH /api/vehicles/:id
GET    /api/drivers             POST /api/drivers            PATCH /api/drivers/:id

GET    /api/trips               POST /api/trips
POST   /api/trips/:id/dispatch
POST   /api/trips/:id/complete
POST   /api/trips/:id/cancel

POST   /api/maintenance         POST /api/maintenance/:id/close
POST   /api/fuel-logs
POST   /api/expenses

GET    /api/reports/fuel-efficiency
GET    /api/reports/fleet-utilization
GET    /api/reports/operational-cost
GET    /api/reports/vehicle-roi
GET    /api/reports/export.csv


Assumptions


Vehicle ROI is calculated as (Revenue − (Maintenance + Fuel)) / Acquisition Cost. Since the problem statement doesn't define a revenue source, revenue is captured as a manually entered field per vehicle rather than derived automatically.
Signup allows direct role selection for MVP simplicity, rather than an approval workflow.



Out of Scope (this build)

PDF export, email reminders for expiring licenses, vehicle document uploads, dark mode, live GPS tracking, and any AI/LLM-powered features. These are natural next steps but weren't necessary for a working core MVP within the hackathon window.


Team — Tech Titans

AreaOwnerDatabase / Auth—Backend / API—Frontend / UI—Testing / QA—Deployment / Demo—

(Fill in names before submission.)


License

This project was built for hackathon submission purposes.
