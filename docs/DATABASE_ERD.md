# TripSphere Database Entity-Relationship Specification

## Relational Schema Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ PROPERTIES : manages
    USERS ||--o{ RESERVATIONS : books
    USERS ||--o{ INVENTORY_HOLDS : creates
    PROPERTIES ||--|{ ROOM_TYPES : contains
    ROOM_TYPES ||--|{ ROOM_INVENTORY : tracks_daily
    ROOM_TYPES ||--o{ INVENTORY_HOLDS : targets
    ROOM_TYPES ||--o{ RESERVATIONS : assigned_to
    RESERVATIONS ||--|{ GUESTS : includes
    RESERVATIONS ||--|| PAYMENTS : settled_by
    PAYMENTS ||--o{ REFUNDS : refunded_by
    USERS ||--o{ AUDIT_LOGS : performs

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role
        boolean is_active
        timestamp created_at
    }

    PROPERTIES {
        uuid id PK
        uuid manager_id FK
        string title
        string city
        string country
        decimal latitude
        decimal longitude
        decimal star_rating
        string cancellation_policy
        boolean is_published
    }

    ROOM_TYPES {
        uuid id PK
        uuid property_id FK
        string name
        int base_occupancy
        int max_occupancy
        int total_physical_units
        decimal base_price_per_night
    }

    ROOM_INVENTORY {
        uuid id PK
        uuid room_type_id FK
        date date
        int total_units
        int reserved_units
        int held_units
        decimal rate_multiplier
        boolean is_closed
    }

    INVENTORY_HOLDS {
        uuid id PK
        uuid user_id FK
        uuid room_type_id FK
        int units_held
        date check_in
        date check_out
        timestamp expires_at
        string status
        string idempotency_key UK
    }

    RESERVATIONS {
        uuid id PK
        string booking_reference UK
        uuid user_id FK
        uuid property_id FK
        uuid room_type_id FK
        int units_reserved
        date check_in
        date check_out
        string status
        decimal final_amount
        timestamp created_at
    }

    PAYMENTS {
        uuid id PK
        uuid reservation_id FK
        string provider_transaction_id
        decimal amount
        string status
        string card_last_four
    }

    REFUNDS {
        uuid id PK
        uuid payment_id FK
        uuid reservation_id FK
        decimal amount
        decimal cancellation_fee
        string status
    }
```

## Key Constraints & Indexes
1. `unique_room_type_date`: `UNIQUE(room_type_id, date)` ensures only one inventory row exists per date.
2. `check_inventory_capacity`: `CHECK(reserved_units + held_units <= total_units)` database-level constraint guaranteeing zero overbooking.
3. `check_hold_dates` & `check_res_dates`: `CHECK(check_out > check_in)` ensures valid chronological spans.
4. Index on `(expires_at, status)` enables fast scanning for the expired holds background worker.
