# TripSphere Production Deployment & Operations Guide (Assessment 14)

## 1. Production Architecture Overview
In production environments (Cloud VM, AWS ECS, or Kubernetes):
- **Reverse Proxy**: Nginx handles SSL/TLS termination (HTTPS on port 443), enforces strict HTTP headers (HSTS, CSP, X-Frame-Options), and provides IP-level rate limiting (`20 req/sec` with burst `30`).
- **Private Network Isolation**: PostgreSQL (Port 5432) and Redis (Port 6379) are kept strictly within private internal subnets (Docker network / VPC private subnets) and never exposed to the public Internet.
- **Service Segregation**: Next.js (port 3000), Core Express API (port 5000), and FastAPI Python Service (port 8000) communicate over internal DNS hostnames.

## 2. Secrets Management
- No production secrets are committed to version control.
- Configuration is injected via environment variables (`.env.production` or Cloud Secrets Manager).
- Secrets include `JWT_SECRET` (minimum 32 characters), `DATABASE_URL`, and sandbox webhook secrets.

## 3. Database Backup & Disaster Recovery
Automated daily snapshots and WAL archiving:
- Backup script: `scripts/backup_database.sh`
- Restore verification: `scripts/restore_database.sh`

### Running Backup:
```bash
./scripts/backup_database.sh
```

### Running Restore:
```bash
./scripts/restore_database.sh /path/to/backup.sql
```

## 4. Health & Observability Endpoints
| Endpoint | Expected Status | Purpose |
| :--- | :--- | :--- |
| `GET /health` (Nginx) | 200 OK | Edge reverse proxy liveness check |
| `GET /api/v1/health` (Backend) | 200 OK | Node.js Express server & DB connection |
| `GET /python/health` (Python Service) | 200 OK | FastAPI Python compute engine liveness |
