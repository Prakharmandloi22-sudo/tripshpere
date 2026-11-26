# TripSphere Incident Simulation, RCA & Regression Runbooks

This handbook addresses **Assessment 15: Travel Incident Simulation** and the **Domain-Specific Capstone Challenge**.

---

### Incident 1: Double Booking Under Concurrent Spikes
- **Root Cause Analysis (RCA)**: Without atomic transaction isolation, two concurrent requests read `available = 1` simultaneously before either writes `reserved_units = 1`. Both proceed to reserve, resulting in `reserved_units = 2` for a 1-unit room.
- **Remediation**:
  - Implemented row-level locking (`SELECT ... FOR UPDATE` in PostgreSQL / Mutex lock in service layer).
  - Enforced DB check constraint: `CHECK (reserved_units + held_units <= total_units)`.
- **Regression Test**: `backend/tests/concurrency.test.js` -> `Two users must not reserve the same room when inventory is 1`. Exactly one request receives `201 Created` and the competing request receives `409 Conflict`.

---

### Incident 2: Stale Inventory & Expired Hold Lockup
- **Root Cause Analysis (RCA)**: A customer initiates checkout, creating a hold, but abandons their browser tab. The room remains locked indefinitely, denying other travelers the ability to book.
- **Remediation**:
  - Attached explicit `expires_at` timestamps (10-minute TTL) to holds.
  - Implemented an automated background worker (`InventoryService.cleanupExpiredHolds()`) running every 30 seconds to release inventory for any hold whose `expires_at < CURRENT_TIMESTAMP`.
- **Regression Test**: `backend/tests/concurrency.test.js` -> `Expired holds must release inventory back to pool`.

---

### Incident 3: Payment Mismatch & Failed Transaction Orphan
- **Root Cause Analysis (RCA)**: A reservation record is saved before payment authorization succeeds. If the issuing bank declines the card, the reservation remains "CONFIRMED" without funding.
- **Remediation**:
  - Re-ordered business workflow: Payment sandbox authorization must return `status: 'SUCCEEDED'` BEFORE the reservation record is created and inventory is marked `reserved`.
  - On payment failure, any active inventory hold is automatically released, freeing the room.
- **Regression Test**: `backend/tests/concurrency.test.js` -> `Payment failure must not leave a confirmed booking and releases hold`.

---

### Incident 4: Cancellation Policy Dispute & Fee Discrepancy
- **Root Cause Analysis (RCA)**: Inconsistent date/time calculations caused travelers cancelling within 24 hours to receive unexpected refunds, conflicting with property policies.
- **Remediation**:
  - Built a centralized policy evaluator in the Python engine with exact hour differences and clear tiering (`FLEXIBLE`, `MODERATE`, `STRICT`).
  - Immutable audit trail recorded for every cancellation with exact fee and refund amounts.
- **Regression Test**: `python-service/tests/test_pricing.py` -> `test_flexible_cancellation_policy` and `test_strict_cancellation_policy`.

---

### Incident 5: External Supplier GDS Outage
- **Root Cause Analysis (RCA)**: External inventory synchronization timeout crashes the primary booking process.
- **Remediation**:
  - Decoupled supplier sync into an asynchronous, circuit-breaker protected worker (`ExternalInventorySyncService`). If external supplier times out, local cached inventory remains operational.
