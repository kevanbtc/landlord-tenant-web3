# 🏛️ Legal AI Swarm - Advanced AI Agent System for Legal Document Analysis

A comprehensive AI-powered multi-agent system designed for legal document analysis, research, case management, and tenant rights advocacy. Built with FastAPI, LangChain, blockchain integration, and advanced NLP capabilities.

---

## 🎯 Core Features

### AI & Analysis
- **Multi-Agent Framework**: Collaborative AI agents for specialized legal tasks
- **Document Analysis**: Extract, classify, and analyze legal documents with NLP
- **Legal Research**: Real-time access to laws, regulations, and case law databases
- **Playbook Generation**: Automated creation of legal strategies and action plans
- **Timeline Builder**: Construct comprehensive case timelines from documents

### Tenant Rights & Advocacy
- **Landlord Reputation System**: Track and score landlord behaviors/violations
- **Tenant Domain Minting**: Blockchain-based tenant identity and reputation (.tenant TLD)
- **Blockchain Integration**: Secure case storage and verification with Web3
- **Smart Contracts**: Automated tenant rights protection mechanisms

### Technical Infrastructure
- **Full-Text Search**: Elasticsearch for rapid legal document retrieval
- **Graph Database**: Neo4j for complex legal relationship mapping
- **Distributed Caching**: Redis for high-performance data access
- **Blockchain**: Ethereum/Sepolia testnet integration with Hardhat
- **Containerized**: Complete Docker setup for local development and deployment

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 18+
- Python 3.11+
- Git
- (Optional) Blockchain wallet with testnet funds

### 1. Clone & Setup

```bash
git clone <repository-url>
cd legal-ai-swarm
cp .env.example .env.local
```

### 2. Configure Environment Variables

Edit `.env.local` with your values:

```bash
# Critical Settings
OPENAI_API_KEY=sk-proj-your-key
BLOCKCHAIN_RPC_URL=https://sepolia.infura.io/v3/your-key
PRIVATE_KEY=your-wallet-private-key
BLOCKCHAIN_CHAIN_ID=11155111
```

### 3. Start Infrastructure

```bash
docker-compose up -d

# Verify all services
docker-compose ps

# View logs
docker-compose logs -f api
```

### 4. Run Application

```bash
# Backend (FastAPI)
cd backend
pip install -r requirements.txt
python main.py

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Visit: `http://localhost:3000`

---

## 📁 Project Structure

```
legal-ai-swarm/
├── backend/                      # FastAPI backend
│   ├── main.py                  # Entry point
│   ├── requirements.txt          # Python dependencies
│   ├── app/
│   │   ├── agents/              # AI agent implementations
│   │   ├── api/                 # API endpoints
│   │   ├── models/              # Data models
│   │   ├── services/            # Business logic
│   │   └── utils/               # Utilities
│   └── Dockerfile.api
│
├── frontend/                     # React/TypeScript frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── App.tsx
│   └── package.json
│
├── blockchain/                   # Smart contracts & Web3
│   ├── contracts/               # Solidity contracts
│   ├── scripts/                 # Deployment scripts
│   ├── hardhat.config.js
│   └── package.json
│
├── scripts/                      # Database & setup scripts
│   ├── postgres-init.sql
│   └── init-blockchain.js
│
├── docker-compose.yml           # Complete infrastructure
├── .env.example                 # Configuration template
└── README.md
```

---

## 🗄️ Infrastructure & Services

### Docker Services
| Service | Container | Port | Purpose |
|---------|-----------|------|---------|
| **API** | legal-api | 8000 | FastAPI backend |
| **PostgreSQL** | legal-postgres | 5432 | Primary database |
| **Elasticsearch** | legal-elasticsearch | 9200 | Document search |
| **Redis** | legal-redis | 6379 | Caching layer |
| **Neo4j** | legal-neo4j | 7687, 7474 | Case relationships |
| **Hardhat** | legal-hardhat | 8545 | Local blockchain |
| **pgAdmin** | legal-pgadmin | 5050 | Database UI |

### Start All Services
```bash
docker-compose up -d
```

### Stop All Services
```bash
docker-compose down
```

### Restart Services
```bash
docker-compose restart
```

---

## 🤖 AI Agents Architecture

### Available Agents
1. **Research Agent**: Legal document and law research
2. **Analysis Agent**: Document classification and extraction
3. **Strategy Agent**: Playbook and recommendation generation
4. **Timeline Agent**: Event sequencing and chronology
5. **Advocacy Agent**: Tenant rights recommendations

### Agent Usage
```python
from app.agents import ResearchAgent

agent = ResearchAgent(llm_client)
result = agent.research("tenant eviction laws in California")
```

---

## ⛓️ Blockchain Integration

### Network Configuration
- **Testnet**: Sepolia (Chain ID: 11155111)
- **Local Dev**: Hardhat (Port: 8545)

### Smart Contracts

#### 1. Domain Registry (.tenant TLD)
```solidity
- Register tenant domains
- Mint NFT-based tenant identities
- Store reputation scores
```

#### 2. Case Registry
```solidity
- Store case hashes for verification
- Record landlord violations
- Create immutable audit trails
```

### Deployment
```bash
cd blockchain
npx hardhat run scripts/deploy.js --network sepolia
```

### Wallet Setup
```bash
# Generate new wallet
npx hardhat run scripts/generate-wallet.js

# Fund testnet wallet with faucet
# https://sepolia-faucet.pk910.de
```

---

## 📊 Database Schema

### Key Tables
- **users**: User accounts & authentication
- **cases**: Legal cases & metadata
- **documents**: Uploaded documents with embeddings
- **agents**: Agent execution history
- **landlords**: Landlord reputation data
- **blockchain_records**: Smart contract interactions

### Neo4j Graph Relationships
```
(Case) -[INVOLVES]-> (Tenant)
(Case) -[AGAINST]-> (Landlord)
(Document) -[CITES]-> (LawReference)
(Tenant) -[HAS_SCORE]-> (ReputationScore)
```

---

## 🔐 Security Best Practices

### Environment Secrets
- ✅ Store secrets in `.env.local` (never commit)
- ✅ Use strong JWT_SECRET (32+ characters)
- ✅ Rotate API keys regularly
- ✅ Never share PRIVATE_KEY

### Blockchain Security
- ✅ Use Sepolia testnet for development
- ✅ Keep private keys in hardware wallet for mainnet
- ✅ Verify smart contract addresses before interaction
- ✅ Implement rate limiting on Web3 calls

### Database Security
- ✅ Change default PostgreSQL password
- ✅ Enable SSL/TLS in production
- ✅ Regular backups
- ✅ Principle of least privilege for DB users

---

## 🚦 API Endpoints

### Core Endpoints
```
POST   /api/cases                 # Create case
GET    /api/cases/{id}           # Get case details
PUT    /api/cases/{id}           # Update case
DELETE /api/cases/{id}           # Delete case

POST   /api/documents/upload     # Upload documents
GET    /api/documents/search     # Full-text search
POST   /api/documents/analyze    # Analyze document

GET    /api/agents/status        # Agent status
POST   /api/agents/execute       # Execute agent
GET    /api/agents/history       # Execution history

GET    /api/blockchain/status    # Blockchain status
POST   /api/blockchain/register  # Register domain
POST   /api/blockchain/verify    # Verify case
```

---

## 🧪 Testing

### Run Tests
```bash
# Backend tests
cd backend
pytest tests/

# Frontend tests
cd frontend
npm test

# Smart contract tests
cd blockchain
npx hardhat test
```

### Coverage
```bash
# Python coverage
pytest --cov=app tests/

# TypeScript coverage
npm run coverage
```

---

## � Deployment

### Production Setup
1. Configure production `.env` with real API keys
2. Set up PostgreSQL with backups
3. Deploy to Azure/AWS/GCP
4. Configure domain and SSL
5. Set up monitoring and logging

### Docker Build
```bash
docker build -f Dockerfile.api -t legal-ai-api:latest .
docker push your-registry/legal-ai-api:latest
```

---

## 📚 Documentation

- [API Documentation](./docs/API.md)
- [Agent Architecture](./docs/AGENTS.md)
- [Blockchain Guide](./docs/BLOCKCHAIN.md)
- [Database Schema](./docs/DATABASE.md)
- [Deployment Guide](./docs/DEPLOYMENT.md)

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

---

## 📋 License

This project is licensed under the MIT License - see [LICENSE](./LICENSE) file.

---

## 📞 Support

- 📧 Email: support@legalaiswarm.com
- 💬 Discord: [Community Server]
- 🐛 Issues: [GitHub Issues]
- 📖 Documentation: [Wiki]

---

## 🎓 Learn More

### Legal AI Resources
- [LangChain Documentation](https://python.langchain.com/)
- [Ethereum Development](https://ethereum.org/en/developers/)
- [Neo4j Graph Database](https://neo4j.com/developer/)

### Tenant Rights
- [Legal Aid Organizations]
- [Tenant Rights Guides]
- [Landlord-Tenant Laws by State]

---

**Last Updated**: 2024
**Version**: 1.0.0
**Maintained By**: Legal AI Swarm Team
│   │   └── case-manager.js
│   └── prompts/
│       └── agent-prompts.md
│
├── blockchain/
│   ├── contracts/
│   │   ├── LegalEvidence.sol
│   │   ├── InsuranceClaim.sol
│   │   └── CaseManagement.sol
│   ├── scripts/
│   │   ├── deploy.js
│   │   └── verify-evidence.js
│   └── web3-integration.js
│
├── playbook/
│   ├── landlord-tenant-law.md
│   ├── black-mold-cases.md
│   ├── insurance-disputes.md
│   ├── evidence-collection.md
│   ├── legal-strategies.md
│   └── response-templates/
│       ├── demand-letter.md
│       ├── complaint.md
│       ├── motion-to-compel.md
│       ├── insurance-appeal.md
│       └── bad-faith-claim.md
│
├── case-templates/
│   ├── new-case-intake.json
│   ├── evidence-tracker.json
│   └── timeline-builder.json
│
├── automation/
│   ├── auto-responder.js
│   ├── deadline-tracker.js
│   └── document-filer.js
│
└── web-interface/
    ├── index.html
    ├── case-dashboard.html
    ├── evidence-uploader.html
    └── ai-assistant.html
```

---

## 🚀 Key Features

### 1. **Zero-Cost Legal Protection**
- Free AI-powered legal assistance
- No attorney fees required for initial stages
- Automated document generation
- Free blockchain evidence storage

### 2. **Black Mold Case Specialization**
- Automated health hazard documentation
- Building code violation tracking
- Medical expense calculation
- Habitability claims automation

### 3. **Landlord-Tenant Law Expertise**
- Security deposit disputes
- Unlawful eviction defense
- Lease violation analysis
- Rent withholding strategies

### 4. **Insurance Claim Automation**
- Smart contract-based claims
- Bad faith detection
- Automated appeals
- Settlement maximization

### 5. **Blockchain Evidence System**
- Immutable evidence timestamps
- Tamper-proof storage
- Cryptographic verification
- Multi-chain deployment

---

## 📖 How It Works

### For New Users:

1. **Start Your Case** - Run the intake questionnaire
2. **Upload Evidence** - Photos, documents, messages get blockchain-timestamped
3. **AI Swarm Analyzes** - Agents review your case and build strategy
4. **Generate Documents** - Automated legal letters and complaints
5. **Track Progress** - Dashboard shows case status and next steps
6. **Get Results** - Settlements, judgments, or insurance payouts

### For Ongoing Cases:

1. **Update Case** - Add new evidence or developments
2. **AI Re-Analysis** - Swarm adjusts strategy based on updates
3. **Generate Responses** - Automated replies to landlord/insurance
4. **Deadline Tracking** - Never miss a filing deadline
5. **Appeal Automation** - AI handles denials and appeals

---

## 💪 Built-in Legal Backing

### What This System Provides:

✅ **Legal Research** - Access to case law and statutes  
✅ **Document Drafting** - Professionally formatted legal documents  
✅ **Strategy Planning** - Multi-step legal game plans  
✅ **Evidence Preservation** - Blockchain-secured proof  
✅ **Insurance Appeals** - Automated bad faith claims  
✅ **Settlement Calculation** - Maximize damages/compensation  
✅ **Pro Se Support** - Self-representation guidance  
✅ **Attorney Finding** - Connect with lawyers if needed (contingency)

---

## 🎓 Educational Resources

This system teaches you:
- Your legal rights as a tenant
- How to identify violations
- Evidence collection best practices
- Court procedures and filing
- Settlement negotiation tactics
- Insurance claim strategies

---

## 🔒 Privacy & Security

- All data encrypted end-to-end
- Blockchain evidence is publicly verifiable but privately controlled
- No personal data sold or shared
- Attorney-client privilege considerations built-in

---

## 📞 Getting Help

- **AI Assistant**: Chat with the AI swarm 24/7
- **Community**: Connect with others in similar situations
- **Pro Bono Network**: List of attorneys taking cases for free
- **Emergency Mode**: Urgent situation quick-response

---

## 📜 Legal Disclaimer

This system provides legal information and tools, not legal advice. While the AI swarm can generate documents and suggest strategies, it does not replace a licensed attorney. Use this system to:
- Educate yourself about your rights
- Organize evidence and documentation
- Prepare initial legal documents
- Understand your options

For complex cases or court representation, consult with a licensed attorney in your jurisdiction.

---

## 🌟 Success Stories

This system is designed to handle:
- ✓ Security deposit recoveries
- ✓ Black mold habitability claims
- ✓ Insurance bad faith cases
- ✓ Unlawful eviction defense
- ✓ Lease violation disputes
- ✓ Retaliation claims
- ✓ Constructive eviction
- ✓ Rent abatement

---

## 🔧 Technical Requirements

- Node.js 18+ for AI swarm
- Web3 wallet (MetaMask) for blockchain features
- Modern web browser
- Internet connection

---

## 📦 Installation

See [QUICK_START.md](QUICK_START.md) for detailed installation instructions.

Quick install:
```bash
cd legal-ai-swarm
npm install
npm run setup
npm start
```

---

## 🤝 Contributing

This is open-source software designed to help people. Contributions welcome:
- Legal templates and strategies
- AI agent improvements
- Blockchain enhancements
- Documentation and guides
- Case studies and examples

---

## 📄 License

Open Source - Free for personal use
Copyright protections for commercial use

---

**Built with ❤️ for everyone who deserves legal protection but can't afford it.**

*"Justice delayed is justice denied. Justice priced out of reach is justice denied. This system ensures everyone has access to legal protection."*
