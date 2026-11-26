# TripSphere 🌍✈️
> **Travel Search, Hotel Inventory & Reservation Platform**  
> Technical Skills Evaluation Cohort | Orion LMS Advanced Assessment (Project 11)

TripSphere is a travel search, inventory hold, and hotel reservation platform engineered with Next.js, Express.js REST APIs, PostgreSQL, Redis, and a Python FastAPI domain pricing and recommendation engine.

---

## 🌟 Key Features & Architectural Highlights

- **Dynamic Search & Vector-Based Ranking**: Multi-factor property ranking taking into account guest review score (40%), price competitiveness (20%), geographic proximity (15%), popularity (15%), amenities (10%), and featured promotions.
- **Atomic Inventory Holds & Concurrency Protection**: High-throughput date-based room inventory locking with 10-minute TTL expiry preventing race conditions and double bookings.
- **Precision Pricing Engine**: Currency calculations implemented in Python with `Decimal` and `ROUND_HALF_UP` (zero floating-point drift), factoring seasonal multipliers, promo codes (`TRAVEL20`), occupancy surcharges, and municipal taxes.
- **Role-Based Portals**:
  - **Traveler**: Destination search, live hold reservation, payment sandbox checkout, itinerary management, and cancellation with policy refunds.
  - **Property Manager**: Live room inventory management, occupancy tracking, and supplier channel synchronization.
  - **Support Agent & Platform Admin**: Hold unlock override, real-time audit ledger inspection, and incident management.
- **Production-Ready Operations**: Dockerized stack, Nginx reverse proxy, automated database backup/restore scripts, OpenAPI 3.0 specs, Postman collections, and RCA runbooks for incident simulations.

---

## 🏗️ Architecture & Component Topology

```
   [ Browser / Client ]
            │
            ▼
    [ Nginx Reverse Proxy (Port 80 / 443) ]
      ├── /           --> [ Next.js App Router (Port 3000) ]
      ├── /api/v1/    --> [ Express.js Core Booking API (Port 5000) ]
      └── /python/    --> [ FastAPI Pricing & Search Service (Port 8000) ]
                               │
            ┌──────────────────┴──────────────────┐
            ▼                                     ▼
 [ PostgreSQL (Port 5432) ]              [ Redis (Port 6379) ]
```

---

## 🚀 Quickstart & Local Setup

### Prerequisites
- Node.js v18+ and npm
- Python 3.10+
- (Optional) Docker and Docker Compose

### 1. Python Pricing & Search Service
```bash
cd python-service
python -m pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Core Node.js Booking API
```bash
cd backend
npm install
npm run dev
```

### 3. Next.js Frontend
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:3000** in your browser.

---

## 🧪 Automated Test Execution

### Run Core Backend Tests (Security, Concurrency & Lifecycle):
```bash
cd backend
npm test
```
*Executes 13 tests covering authentication, RBAC, inventory holds, booking flow, double-booking prevention, expired hold restitution, and payment failure rollback.*

### Run Python Pricing & Ranking Tests (Pytest & Benchmarks):
```bash
cd python-service
python -m pytest -v
```
*Executes 10 unit tests and sub-millisecond calculation benchmarks.*

### Run Production Incident Simulation (Assessment 15):
```bash
python scripts/simulate_incidents.py
```

---

## 🔐 Demo Accounts & Seed Credentials

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Traveler** | `traveler@tripsphere.local` | `Password123!` | Search, book rooms, cancel, view trips |
| **Property Manager** | `manager@grandhotel.com` | `Password123!` | Manage inventory, update property, sync GDS |
| **Support Agent** | `support@tripsphere.local` | `Password123!` | Force-release holds, view audit logs |
| **Platform Admin** | `admin@tripsphere.local` | `Password123!` | Full system and configuration access |

---

## 📂 Documentation & Assessment Deliverables

- [Assessment 01–15 Detailed Evidence Handbook](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/assessments/ASSESSMENT_01_TO_15_EVIDENCE.md)
- [System Architecture Document](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/ARCHITECTURE.md)
- [Database Schema & ER Diagrams](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/DATABASE_ERD.md)
- [Incident Simulation, RCA & Runbooks](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/INCIDENT_SIMULATION.md)
- [Production Deployment & Disaster Recovery](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/DEPLOYMENT.md)
- [OpenAPI 3.0 Specification](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/openapi.yaml)
- [Postman API Collection](file:///c:/Users/prakh/OneDrive/Desktop/TripSphere/docs/TripSphere.postman_collection.json)
