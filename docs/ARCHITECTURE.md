# TripSphere Architecture & System Design Document

## 1. Executive Architecture Overview
TripSphere is architected using a decoupled, service-oriented modular topology:

```
┌─────────────────────────────────────────────────────────────┐
│                 Travelers & Property Staff                  │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼
               ┌──────────────────────────────┐
               │    Nginx Reverse Proxy       │
               │ (SSL/TLS, Rate Limit, HTTPS) │
               └──────────────┬───────────────┘
                              │
     ┌────────────────────────┼────────────────────────┐
     ▼                        ▼                        ▼
┌──────────────┐      ┌──────────────┐      ┌─────────────────────┐
│   Next.js    │      │  Node/Express│      │   FastAPI Python    │
│ Frontend App │      │ Core Booking │      │  Pricing & Ranking  │
│  (Port 3000) │      │  (Port 5000) │      │     (Port 8000)     │
└──────────────┘      └───────┬──────┘      └─────────────────────┘
                              │
            ┌─────────────────┴─────────────────┐
            ▼                                   ▼
┌─────────────────────────┐         ┌─────────────────────────┐
│       PostgreSQL        │         │      Redis Server       │
│    (System of Record)   │         │ (Locks, Hold TTL, Cache)│
└─────────────────────────┘         └─────────────────────────┘
```

## 2. Service Boundaries & Entity Ownership
| Service | Primary Responsibility | Data Entities Owned |
| :--- | :--- | :--- |
| **Next.js Frontend** | Customer exploration, checkout UX, traveler portal, staff dashboard | UI state, client session storage |
| **Core Booking API (Express)** | Business orchestration, state transitions, security & auth | `users`, `properties`, `room_types`, `room_inventory`, `inventory_holds`, `reservations`, `payments`, `refunds`, `audit_logs` |
| **Python Engine (FastAPI)** | Financial rate calculation, tax formulas, multi-factor ranking, destination market analytics | Stateless compute models, ML vector ranking algorithms |
| **PostgreSQL** | ACID-compliant relational data store with foreign keys & date constraints | Authoritative system of record |
| **Redis** | Sub-millisecond locks, hold TTL expiration tracking | Distributed locks, cache keys |

## 3. Concurrency Control Decisions
1. **Pessimistic Row-Level Locking (`SELECT ... FOR UPDATE`)**:
   During inventory hold creation and direct reservation commits, room inventory records for each requested date within `[check_in, check_out)` are locked. This prevents race conditions under high concurrent demand.
2. **Time-To-Live (TTL) Holds**:
   Holds are created with a 10-minute expiry window. A periodic cleanup worker (every 30 seconds) atomically decrements `held_units` if a hold expires without checkout completion.
3. **Idempotency Keys**:
   Every payment and reservation submission requires an `Idempotency-Key` header. Duplicate network retries return the original cached transaction outcome without duplicate charges.
