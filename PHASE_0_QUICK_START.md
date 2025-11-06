# Phase 0: Infrastructure Setup - Quick Start Guide

## Overview

Phase 0 establishes the complete infrastructure for the Legal AI Swarm platform:
- **FastAPI** backend (Python 3.11)
- **PostgreSQL** database with legal schemas
- **Elasticsearch** for full-text search
- **Redis** for caching
- **Neo4j** for citation graphs
- All running in **Docker containers** orchestrated by `docker-compose`

## Prerequisites

- **Docker Desktop** (Windows/Mac) or **Docker + Docker Compose** (Linux)
- **Git** for version control
- **VS Code** (optional, recommended)
- **PowerShell** (Windows) or **Bash** (Mac/Linux)

### Install Docker

**Windows:**
```powershell
# Download and install Docker Desktop from https://www.docker.com/products/docker-desktop
# Or use Chocolatey:
choco install docker-desktop

# Verify installation
docker --version
docker-compose --version
```

**Mac:**
```bash
brew install docker docker-compose
# Or download Docker Desktop from https://www.docker.com/products/docker-desktop
```

**Linux:**
```bash
sudo apt-get update
sudo apt-get install docker.io docker-compose
sudo usermod -aG docker $USER
```

## Quick Start (5 Minutes)

### 1. Navigate to Project

```powershell
cd C:\Users\Kevan\Desktop\legal-ai-swarm
```

### 2. Create .env File

```powershell
# Copy example to .env
Copy-Item .env.example .env

# Edit .env (optional - defaults are pre-configured)
# notepad .env
```

### 3. Start All Services

```powershell
docker-compose up -d

# Watch the logs:
docker-compose logs -f
```

**What's starting:**
- ✅ PostgreSQL (5432) - Legal database with schemas
- ✅ Elasticsearch (9200) - Full-text search engine
- ✅ Redis (6379) - Cache layer
- ✅ Neo4j (7687/7474) - Citation graph database
- ✅ FastAPI (8000) - Backend API
- ✅ pgAdmin (5050) - Database management UI

### 4. Verify Services (30 seconds)

```powershell
# Quick health check
curl http://localhost:8000/health

# Deep health check (tests all services)
curl http://localhost:8000/health/deep

# Expected response:
# {
#   "status": "healthy",
#   "timestamp": "2025-11-06T...",
#   "services": [
#     {"service": "PostgreSQL", "status": "healthy", ...},
#     {"service": "Elasticsearch", "status": "healthy", ...},
#     ...
#   ]
# }
```

### 5. Access the Services

| Service | URL | Purpose |
|---------|-----|---------|
| FastAPI Docs | http://localhost:8000/docs | Interactive API documentation |
| FastAPI Info | http://localhost:8000/info | System information |
| pgAdmin | http://localhost:5050 | PostgreSQL management |
| Elasticsearch | http://localhost:9200 | Full-text search |
| Neo4j Browser | http://localhost:7474 | Graph database UI |
| Redis | localhost:6379 | Cache (CLI access) |

## Service Details & Ports

### PostgreSQL (5432)
```powershell
# Connect with psql
docker exec -it legal-postgres psql -U legal_user -d legal_db

# Or use pgAdmin: http://localhost:5050
# - Email: admin@legal-ai.local
# - Password: admin_pass
# - Host: postgres
# - Port: 5432
# - User: legal_user
# - Password: legal_pass
```

Database schemas created automatically:
- `legal` - Cases, evidence, timeline, theories, defenses
- `research` - Statutes, case law, regulations
- `agents` - Agent executions, playbooks
- `blockchain` - Case registrations

### Elasticsearch (9200)
```powershell
# Check cluster health
curl http://localhost:9200/_cluster/health

# List indices (will be empty initially)
curl http://localhost:9200/_cat/indices

# Create test index
curl -X PUT http://localhost:9200/test_index -H "Content-Type: application/json" -d '{"settings":{"number_of_shards":1}}'
```

### Redis (6379)
```powershell
# Connect to Redis CLI
docker exec -it legal-redis redis-cli

# Check connection
ping  # Response: PONG

# Check memory
info memory

# Check all keys
keys *
```

### Neo4j (7687/7474)
```powershell
# Neo4j Browser: http://localhost:7474
# Username: neo4j
# Password: legal_password

# Or use Cypher shell
docker exec -it legal-neo4j cypher-shell -u neo4j -p legal_password

# Test query
RETURN 1
```

### FastAPI (8000)

**Interactive Docs:** http://localhost:8000/docs

**Available Endpoints:**
- `GET /` - Welcome
- `GET /health` - Quick health check
- `GET /health/deep` - Comprehensive health check
- `GET /info` - System information
- `GET /api/v1/cases` - List cases (Phase 1)
- `GET /api/v1/research/statutes` - Search statutes (Phase 1)
- `POST /api/v1/playbooks` - Generate playbook (Phase 1)

## Common Commands

### Start Services
```powershell
docker-compose up -d
```

### Stop Services
```powershell
docker-compose down
```

### View Logs
```powershell
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api
docker-compose logs -f postgres
docker-compose logs -f elasticsearch
```

### Restart a Service
```powershell
docker-compose restart api
```

### Rebuild and Start
```powershell
docker-compose up --build -d
```

### Remove All Data (Clean Start)
```powershell
docker-compose down -v
```

### Database Backup
```powershell
# Backup PostgreSQL
docker exec legal-postgres pg_dump -U legal_user legal_db > backup.sql

# Restore
docker exec -i legal-postgres psql -U legal_user legal_db < backup.sql
```

## Troubleshooting

### Services Won't Start

```powershell
# Check Docker is running
docker ps

# View error logs
docker-compose logs

# Restart Docker
# Windows: Restart Docker Desktop from system tray
# Mac: brew services restart docker
```

### Port Already in Use

```powershell
# Check what's using port 8000
netstat -ano | findstr :8000

# Kill process (Windows)
taskkill /PID <PID> /F

# Or use different ports in docker-compose.yml
# Example: Change "8000:8000" to "8001:8000"
```

### Database Connection Failed

```powershell
# Check PostgreSQL is running
docker exec legal-postgres pg_isready -U legal_user

# Verify password in .env matches docker-compose.yml
# Default: legal_pass
```

### Elasticsearch Not Responding

```powershell
# Check health
curl http://localhost:9200/_cluster/health

# Restart
docker-compose restart elasticsearch

# Check logs
docker-compose logs elasticsearch
```

### OutOfMemory Error

```powershell
# Elasticsearch needs ~512MB
# Set in docker-compose.yml:
# environment:
#   - "ES_JAVA_OPTS=-Xms256m -Xmx512m"

# Or allocate more RAM to Docker
# Windows/Mac: Docker Desktop Settings → Resources
```

## Next Steps (Phase 1)

Once Phase 0 is verified working:

1. **Populate Legal Database**
   - Load federal statutes into PostgreSQL
   - Load appellate case law
   - Index in Elasticsearch

2. **Implement AI Agents**
   - IntakeBotAgent (parse case facts)
   - TimelineBotAgent (order events)
   - LawMappingAgent (find applicable law)
   - More... (8 agents total)

3. **Build Playbook Generator**
   - Connect to legal research
   - Generate case strategies
   - Use game theory for settlements

4. **Launch MVP**
   - Frontend UI (Vue.js 3)
   - End-to-end testing
   - Deploy to production

## Performance Targets

- **API Response:** <200ms average
- **Full-Text Search:** <100ms for 1M documents
- **Semantic Search:** <500ms with embeddings
- **Database Query:** <50ms average
- **Cache Hit Ratio:** >80%

## Security Notes

**Phase 0 Configuration:**
- Credentials: hardcoded for development (change in production)
- CORS: Allows localhost:3000 and localhost:5173
- No authentication yet (Phase 5)
- No HTTPS (Phase 5)

**Before Production:**
- Use environment variables for secrets
- Enable PostgreSQL SSL
- Enable Elasticsearch authentication
- Add API authentication (OAuth2/JWT)
- Setup HTTPS/TLS
- Enable audit logging
- Configure firewall rules

## File Structure

```
legal-ai-swarm/
├── docker-compose.yml       # Service orchestration
├── Dockerfile.api           # FastAPI container
├── requirements.txt         # Python dependencies
├── .env.example             # Configuration template
├── scripts/
│   └── postgres-init.sql   # Database initialization
├── src/
│   ├── main.py             # FastAPI application
│   ├── health/
│   │   ├── database.py
│   │   ├── elasticsearch.py
│   │   ├── redis.py
│   │   └── neo4j.py
│   └── ...                 # More modules (Phase 1+)
└── README.md               # This file
```

## Monitoring & Debugging

### Real-Time Monitoring
```powershell
# Watch all container logs
docker-compose logs -f --tail=50

# Monitor container stats
docker stats

# Check container health
docker ps --no-trunc
```

### Database Debugging
```powershell
# Connect to PostgreSQL
docker exec -it legal-postgres psql -U legal_user -d legal_db

# List schemas
\dn

# List tables in legal schema
\dt legal.*

# Run a query
SELECT * FROM legal.cases LIMIT 5;
```

### Search Debugging
```powershell
# Check Elasticsearch indices
curl http://localhost:9200/_cat/indices?v

# Get index mapping
curl http://localhost:9200/test_index/_mapping

# Search test
curl -X POST http://localhost:9200/test_index/_search
```

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review service logs: `docker-compose logs <service>`
3. Check Phase 0 execution plan in documentation
4. Review FastAPI docs: http://localhost:8000/docs

---

**Status: Phase 0 Infrastructure Ready ✅**

Next: Proceed to Phase 1 - AI Agent Implementation
