# 🚀 Legal AI Swarm - Complete Setup Guide

## Table of Contents
1. [Initial Setup](#initial-setup)
2. [Environment Configuration](#environment-configuration)
3. [Docker Infrastructure](#docker-infrastructure)
4. [Backend Setup](#backend-setup)
5. [Frontend Setup](#frontend-setup)
6. [Blockchain Setup](#blockchain-setup)
7. [Verification & Testing](#verification--testing)
8. [Troubleshooting](#troubleshooting)

---

## Initial Setup

### Step 1: Prerequisites Check

```powershell
# Check Docker
docker --version
docker-compose --version

# Check Node.js
node --version
npm --version

# Check Python
python --version
pip --version

# Check Git
git --version
```

### Step 2: Clone Repository

```powershell
git clone https://github.com/yourusername/legal-ai-swarm.git
cd legal-ai-swarm
```

### Step 3: Create Environment File

```powershell
cp .env.example .env.local
```

---

## Environment Configuration

### Critical Variables to Configure

Edit `.env.local` with your actual values:

#### 1. **API Keys**
```env
# OpenAI
OPENAI_API_KEY=sk-proj-your-actual-key-here

# Google
GOOGLE_API_KEY=your-google-api-key

# Anthropic (optional)
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

#### 2. **Blockchain Configuration**
```env
# Network
BLOCKCHAIN_NETWORK=sepolia
BLOCKCHAIN_CHAIN_ID=11155111
BLOCKCHAIN_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY

# Wallet
PRIVATE_KEY=your-wallet-private-key-without-0x-prefix

# Contract Addresses
CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890
DOMAIN_REGISTRY_ADDRESS=0xabcdefabcdefabcdefabcdefabcdefabcdefabcd
```

#### 3. **Database Passwords**
```env
POSTGRES_PASSWORD=change-this-strong-password
NEO4J_PASSWORD=change-this-strong-password
```

#### 4. **Security Keys**
```env
JWT_SECRET=generate-random-32-character-string
SESSION_SECRET=generate-another-random-32-character-string
ENCRYPTION_KEY=abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789
```

### Generate Secure Keys

```powershell
# PowerShell - Generate random string
function Generate-SecureKey {
    return [Convert]::ToBase64String((1..32 | ForEach-Object { [byte](Get-Random -Maximum 256) }))
}

Generate-SecureKey
```

---

## Docker Infrastructure

### Step 1: Start Services

```powershell
# Start all services in background
docker-compose up -d

# View status
docker-compose ps

# View logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f api
docker-compose logs -f postgres
docker-compose logs -f elasticsearch
```

### Step 2: Verify Health

```powershell
# Check PostgreSQL
docker exec legal-postgres pg_isready -U legal_user

# Check Elasticsearch
curl http://localhost:9200/_cluster/health

# Check Redis
docker exec legal-redis redis-cli ping

# Check Neo4j
curl http://localhost:7474

# Check Hardhat
curl http://localhost:8545 -X POST -d '{"jsonrpc":"2.0","method":"eth_chainId","id":1}'
```

### Step 3: Database Initialization

```powershell
# Apply migrations
docker exec legal-api alembic upgrade head

# Seed sample data (if applicable)
docker exec legal-api python scripts/seed_db.py
```

### Step 4: Service Ports

| Service | Port | Access |
|---------|------|--------|
| FastAPI | 8000 | http://localhost:8000 |
| PostgreSQL | 5432 | localhost:5432 |
| Elasticsearch | 9200 | http://localhost:9200 |
| Redis | 6379 | localhost:6379 |
| Neo4j Bolt | 7687 | neo4j://localhost:7687 |
| Neo4j Web | 7474 | http://localhost:7474 |
| Hardhat | 8545 | http://localhost:8545 |
| pgAdmin | 5050 | http://localhost:5050 |

---

## Backend Setup

### Step 1: Environment Setup

```powershell
cd backend
python -m venv venv

# Activate virtual environment
.\venv\Scripts\Activate.ps1
```

### Step 2: Install Dependencies

```powershell
pip install -r requirements.txt

# Verify installation
pip list
```

### Step 3: Database Configuration

```powershell
# Create database
python scripts/init_db.py

# Run migrations
alembic upgrade head

# Test connection
python -c "from app.db import get_db; print('DB connection OK')"
```

### Step 4: Start Backend Server

```powershell
# Development mode
python main.py

# Or with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or with Gunicorn (production-like)
gunicorn -w 4 -b 0.0.0.0:8000 app.main:app
```

### Step 5: Verify API

```powershell
# Health check
curl http://localhost:8000/health

# API docs
curl http://localhost:8000/api/docs
```

---

## Frontend Setup

### Step 1: Install Dependencies

```powershell
cd frontend
npm install

# Verify
npm list
```

### Step 2: Environment Configuration

Create `.env.local`:

```env
VITE_API_URL=http://localhost:8000/api
VITE_WEB3_RPC_URL=http://localhost:8545
VITE_CONTRACT_ADDRESS=0x1234567890123456789012345678901234567890
```

### Step 3: Start Development Server

```powershell
npm run dev

# Navigate to http://localhost:5173
```

### Step 4: Build for Production

```powershell
npm run build

# Preview build
npm run preview
```

---

## Blockchain Setup

### Step 1: Install Hardhat

```powershell
cd blockchain
npm install

# Verify
npx hardhat --version
```

### Step 2: Compile Contracts

```powershell
npx hardhat compile
```

### Step 3: Deploy Contracts (Local)

```powershell
# Start Hardhat network
npx hardhat node

# In another terminal, deploy
npx hardhat run scripts/deploy.js --network localhost

# Note contract addresses for .env.local
```

### Step 4: Deploy to Sepolia Testnet

```powershell
# Update .env with Sepolia RPC URL and private key
npx hardhat run scripts/deploy.js --network sepolia

# Verify on Etherscan
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

### Step 5: Run Tests

```powershell
npx hardhat test

# Coverage
npm run coverage
```

---

## Verification & Testing

### Step 1: Backend API Tests

```powershell
cd backend

# Run all tests
pytest

# Run specific test file
pytest tests/test_agents.py

# Run with coverage
pytest --cov=app tests/

# Run with verbose output
pytest -v tests/
```

### Step 2: Frontend Tests

```powershell
cd frontend

# Run tests
npm test

# Coverage
npm run coverage
```

### Step 3: Blockchain Tests

```powershell
cd blockchain

# Run contract tests
npx hardhat test

# Gas report
REPORT_GAS=true npx hardhat test
```

### Step 4: Integration Tests

```powershell
# Start all services
docker-compose up -d

# Run full stack tests
cd backend
pytest tests/integration/

# Check end-to-end workflows
python scripts/e2e_test.py
```

---

## Troubleshooting

### Docker Issues

#### Containers won't start
```powershell
# Check logs
docker-compose logs

# Clean up and restart
docker-compose down
docker system prune -a
docker-compose up -d
```

#### Port already in use
```powershell
# Find process on port
netstat -ano | findstr :8000

# Kill process
taskkill /PID <PID> /F

# Or use different port
docker-compose set api ports 8001:8000
```

### Database Issues

#### PostgreSQL connection fails
```powershell
# Check if container is running
docker ps | findstr postgres

# Check logs
docker logs legal-postgres

# Reset database
docker exec legal-postgres dropdb -U legal_user legal_db
docker exec legal-postgres createdb -U legal_user legal_db
```

#### Elasticsearch issues
```powershell
# Clear index
curl -X DELETE http://localhost:9200/legal_*

# Check cluster health
curl http://localhost:9200/_cluster/health?pretty

# Increase memory if needed
docker update --memory 2g legal-elasticsearch
```

### Blockchain Issues

#### RPC connection fails
```powershell
# Check Infura key
echo $env:INFURA_API_KEY

# Verify network
curl https://sepolia.infura.io/v3/YOUR_KEY -X POST -d '{"jsonrpc":"2.0","method":"eth_chainId","id":1}'
```

#### Hardhat node crashes
```powershell
# Restart node
npx hardhat node --reset

# Check memory
Get-Process | where-object {$_.ProcessName -eq "node"}
```

### API Issues

#### 404 on endpoints
```powershell
# Check routes
curl http://localhost:8000/openapi.json

# Verify API docs
http://localhost:8000/docs
```

#### CORS errors
```powershell
# Check CORS settings in .env
echo $env:CORS_ORIGINS

# Verify backend allows origin
# Edit: backend/app/main.py
```

---

## Deployment Checklist

- [ ] All environment variables set in `.env.local`
- [ ] Database migrations applied
- [ ] API tests passing
- [ ] Frontend builds successfully
- [ ] Blockchain contracts deployed
- [ ] Docker services healthy
- [ ] SSL certificate configured (production)
- [ ] Monitoring setup
- [ ] Backups configured
- [ ] Security audit completed

---

## Getting Help

### Documentation
- API Docs: http://localhost:8000/docs
- Neo4j Browser: http://localhost:7474
- pgAdmin: http://localhost:5050

### Common Commands

```powershell
# View logs
docker-compose logs -f <service>

# Execute command in container
docker exec -it <container> <command>

# Rebuild containers
docker-compose build --no-cache

# SSH into container
docker exec -it <container> /bin/bash

# Database backup
docker exec legal-postgres pg_dump -U legal_user legal_db > backup.sql
```

---

## Next Steps

1. Review [API Documentation](./docs/API.md)
2. Explore [Agent Architecture](./docs/AGENTS.md)
3. Study [Blockchain Integration](./docs/BLOCKCHAIN.md)
4. Check out [Example Use Cases](./examples/)

---

**Last Updated**: 2024
**Version**: 1.0.0
