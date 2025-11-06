# ⚡ 30-DAY SPRINT: FROM BLUEPRINT TO SHIPPED PRODUCT

**The Legal AI Swarm Launch Roadmap**  
**Last Updated**: November 6, 2025  
**Timeline**: 4 weeks to first 50 cases analyzed

---

## 🎯 THE MISSION

You have:
- ✅ Infrastructure (Docker, Postgres, Redis, Elasticsearch, Neo4j, Hardhat/Sepolia)
- ✅ System architecture (data models, agents, blockchain contracts)

You need:
- 🔧 Database models & API (Week 1)
- 🤖 Swarm orchestrator & agents (Week 2)
- ⛓️ Blockchain integration (Week 2-3)
- 💻 Frontend UI (Week 3-4)
- ✅ Production launch (Day 28)

---

## 📅 WEEK 1: DATABASE + API FOUNDATION

### Goal
Production-ready FastAPI + Postgres with all CRUD endpoints for cases, evidence, documents.

### Day 1-2: Database Models & Migrations

**Tasks:**
```
[ ] Create src/models/__init__.py structure
[ ] Implement User model
[ ] Implement Case model with all relationships
[ ] Implement Property model
[ ] Implement Incident model
[ ] Implement Evidence model (with file_hash)
[ ] Implement DamageEstimate model
[ ] Implement GeneratedDocument model
[ ] Implement SwarmRun model
[ ] Create Alembic migration (initial schema)
[ ] Test models with pytest
```

**Deliverable:**
```
src/models/
├── __init__.py
├── user.py
├── case.py
├── property.py
├── incident.py
├── evidence.py
├── damage_estimate.py
├── generated_document.py
└── swarm_run.py

tests/
├── test_models.py
└── conftest.py (pytest fixtures)
```

**Success Criteria:**
- ✅ All models pass type checking
- ✅ Relationships work correctly
- ✅ Alembic migration runs without errors
- ✅ Can create/read/update/delete via ORM

---

### Day 3-4: Core API Endpoints

**Tasks:**
```
[ ] Create src/api/__init__.py
[ ] Create src/endpoints/cases.py (POST /cases, GET /cases/{id}, LIST /cases)
[ ] Create src/endpoints/evidence.py (POST /cases/{id}/evidence, GET /cases/{id}/evidence)
[ ] Create src/endpoints/incidents.py (POST /cases/{id}/incidents)
[ ] Create src/endpoints/auth.py (POST /auth/login, POST /auth/register)
[ ] Add JWT token generation/verification
[ ] Add middleware for auth
[ ] Create src/services/case_service.py (business logic layer)
[ ] Add Pydantic schemas for request/response validation
```

**Deliverable:**
```
src/
├── api/
│   ├── __init__.py
│   └── endpoints/
│       ├── __init__.py
│       ├── auth.py
│       ├── cases.py
│       ├── evidence.py
│       └── incidents.py
├── schemas/
│   ├── case.py
│   ├── evidence.py
│   └── incident.py
└── services/
    └── case_service.py

tests/
├── test_endpoints_cases.py
├── test_endpoints_evidence.py
└── test_auth.py
```

**Success Criteria:**
- ✅ `POST /auth/register` creates user + returns JWT
- ✅ `POST /cases` creates case (requires JWT)
- ✅ `GET /cases/{id}` returns case details (auth required)
- ✅ `POST /cases/{id}/evidence` uploads file + stores metadata
- ✅ All endpoints return proper 400/401/403 errors

---

### Day 5: Integration & Testing

**Tasks:**
```
[ ] Wire database connection (env variables)
[ ] Create .env.local with DB credentials
[ ] Run migrations on local Postgres
[ ] Test full CRUD flow (user → case → incidents → evidence)
[ ] Add logging to all endpoints
[ ] Create Postman collection for manual testing
[ ] Load test with locust (10 concurrent users)
```

**Success Criteria:**
- ✅ Full case creation → evidence upload works
- ✅ Can retrieve case with all relationships
- ✅ Response times < 200ms
- ✅ Error handling is robust

**Week 1 Deliverable:**
- Production-ready FastAPI app
- All database models
- All CRUD endpoints
- JWT authentication
- **Status**: Ready to build agents on top

---

## 📅 WEEK 2: SWARM ORCHESTRATOR + AGENTS

### Goal
All 6 agents implemented, integrated with LLM, can orchestrate full case analysis.

### Day 6: BaseAgent + Infrastructure

**Tasks:**
```
[ ] Create src/swarm/__init__.py
[ ] Implement BaseAgent abstract class
[ ] Create agent_registry.py (agent factory)
[ ] Implement LLM client abstraction (OpenAI + Anthropic)
[ ] Add prompt templates for each agent
[ ] Create Redis queue manager for async jobs
[ ] Add logging/tracing for agent execution
[ ] Test BaseAgent with mock LLM
```

**Deliverable:**
```
src/swarm/
├── __init__.py
├── base_agent.py
├── agent_registry.py
├── llm_client.py (OpenAI + Anthropic wrapper)
├── prompts.py (system prompts for each agent)
├── queue_manager.py (Redis integration)
└── agents/
    ├── __init__.py
    ├── intake_agent.py
    ├── fact_pattern_agent.py
    ├── law_fetcher_agent.py
    ├── damages_agent.py
    ├── drafting_agent.py
    └── strategy_agent.py

tests/
└── test_agents.py
```

**Success Criteria:**
- ✅ BaseAgent can be subclassed
- ✅ Mock agent returns structured output
- ✅ LLM client works with OpenAI API
- ✅ Redis queue accepts jobs

---

### Day 7-8: Core Agents

**Tasks:**
```
[ ] Implement IntakeAgent (normalizes facts)
[ ] Implement FactPatternAgent (maps to issues + law)
[ ] Implement LawFetcherAgent (Elasticsearch search + retrieval)
[ ] Implement DamagesAgent (estimates $ damages)
[ ] Implement DraftingAgent (generates demand letter)
[ ] Implement StrategyAgent (creates playbook)
[ ] Test each agent independently
[ ] Test agent chain (intake → fact_pattern → etc.)
```

**Agent Testing:**
```
For each agent, test:
  1. Input parsing (handles bad data gracefully)
  2. LLM call (mocked)
  3. Output structure (matches schema)
  4. Error handling (invalid LLM response)
  5. Context passing (receives previous agent output)
```

**Success Criteria:**
- ✅ Each agent passes unit tests
- ✅ Chain works: Intake → FactPattern → LawFetcher → Damages → Drafting → Strategy
- ✅ Agent outputs are structured JSON (not raw text)
- ✅ Context flows correctly between agents

---

### Day 9: Orchestrator + Workflows

**Tasks:**
```
[ ] Implement SwarmOrchestrator class
[ ] Create workflow definitions (full_case_analysis, damage_only, etc.)
[ ] Implement workflow state machine
[ ] Add parallel agent support (damages + law_fetcher in parallel)
[ ] Implement error recovery (retry logic)
[ ] Add workflow monitoring/logging
[ ] Test full workflow end-to-end
[ ] Create SwarmRun polling endpoint (/swarm-runs/{id})
```

**Deliverable:**
```
src/swarm/
├── orchestrator.py (main coordinator)
├── workflow.py (workflow definitions)
├── state_machine.py (workflow state tracking)
└── monitoring.py (logging + metrics)
```

**Success Criteria:**
- ✅ `orchestrator.execute_workflow()` completes without errors
- ✅ SwarmRun status can be polled (queued → running → completed)
- ✅ Final output aggregates all agent results
- ✅ Full workflow completes in < 2 minutes

---

### Day 10: Integration + Real Testing

**Tasks:**
```
[ ] Wire orchestrator to API endpoint (POST /cases/{id}/run-swarm)
[ ] Test with real OpenAI API (not mocked)
[ ] Create sample case in database
[ ] Run full workflow: case → swarm analysis → results stored
[ ] Add /cases/{id}/swarm-runs endpoint for polling
[ ] Create test script that runs 3 sample cases
[ ] Benchmark: average execution time
```

**Success Criteria:**
- ✅ `POST /cases/{id}/run-swarm` queues workflow
- ✅ `GET /cases/{id}/swarm-runs/{run_id}` shows progress
- ✅ After 90 seconds, workflow completes with results
- ✅ GeneratedDocument records are created
- ✅ Results are accurate and well-formatted

**Week 2 Deliverable:**
- All 6 agents implemented & tested
- Swarm orchestrator fully functional
- Full workflows executable
- **Status**: Ready to integrate blockchain & generate documents

---

## 📅 WEEK 3: BLOCKCHAIN + DOCUMENT GENERATION

### Day 11-12: Blockchain Contract + Integration

**Tasks:**
```
[ ] Deploy CaseRegistry.sol to Sepolia testnet
[ ] Get contract address + ABI
[ ] Implement BlockchainService in src/blockchain/
[ ] Implement Merkle tree for evidence hashing
[ ] Create POST /cases/{id}/anchor-onchain endpoint
[ ] Add transaction signing (ECDSA)
[ ] Test anchor with real Sepolia tx
[ ] Build /cases/{id}/blockchain-proof endpoint (shows tx + on-chain data)
```

**Deliverable:**
```
src/blockchain/
├── __init__.py
├── contract_service.py (interact with CaseRegistry)
├── merkle_tree.py (evidence hashing)
└── utils.py (Web3 helpers)

.env
├── BLOCKCHAIN_RPC_URL=https://sepolia.infura.io/...
├── CASE_REGISTRY_ADDRESS=0x...
├── PRIVATE_KEY=0x...
└── CASE_REGISTRY_ABI=...
```

**Success Criteria:**
- ✅ Contract deployed to Sepolia
- ✅ `anchor_case()` creates valid Tx
- ✅ Tx confirms in < 30 seconds
- ✅ On-chain data can be queried
- ✅ Etherscan shows case record

---

### Day 13-14: Document Generation & Storage

**Tasks:**
```
[ ] Create src/documents/ module
[ ] Implement MarkdownDocument class (templates)
[ ] Implement PDFExporter (markdown → PDF via wkhtmltopdf or weasyprint)
[ ] Create document templates:
    - demand_letter.md
    - notice_of_breach.md
    - complaint_draft.md
    - negotiation_script.md
    - case_summary.md
[ ] Implement template variable substitution
[ ] Add document storage (S3 or local)
[ ] Create POST /cases/{id}/documents/{type}/generate endpoint
[ ] Test document generation with sample data
```

**Document Template (Example):**
```markdown
# DEMAND LETTER FOR HABITABILITY BREACH

**Date**: {{ current_date }}

**To**: {{ landlord_name }}
{{ property_address }}

**From**: {{ tenant_name }}
**Re**: Demand for Repair/Rent Abatement - {{ property_address }}

---

## FACTS

On {{ incident_date }}, I discovered {{ issue_description }}. 
I have notified you in writing on {{ notice_dates }}.

{{ incident_timeline }}

---

## APPLICABLE LAW

Under {{ jurisdiction }} law, specifically {{ statute_citations }}, 
a landlord must maintain habitable premises and repair essential services.

Your failure to repair constitutes a material breach of the warranty of habitability.

---

## DAMAGES

- Rent abatement: {{ rent_abatement_pct }}% × ${{ monthly_rent }} × {{ days_uninhabitable }} days = ${{ total_abatement }}
- Special damages: ${{ special_damages_total }}
- **Total damages: ${{ total_damages }}**

---

## DEMAND

I demand payment of ${{ demanded_amount }} within 30 days (by {{ deadline_date }}).

If I do not receive payment or satisfactory repairs by this date, 
I will pursue all available legal remedies, including small claims court.

---

**Sincerely,**
{{ tenant_name }}
{{ tenant_phone }}
{{ tenant_email }}
```

**Success Criteria:**
- ✅ Templates populate with case data correctly
- ✅ Documents generate as PDF + Markdown
- ✅ Documents store in S3/local storage
- ✅ Documents can be downloaded via endpoint
- ✅ Multiple versions tracked (v1, v2, etc.)

**Week 3A Deliverable:**
- Blockchain integration complete
- Document generation working
- **Status**: UI can now display results

---

## 📅 WEEK 3-4: FRONTEND UI

### Day 15-16: React SPA Setup + Auth

**Tasks:**
```
[ ] Create React SPA (Vite or Next.js)
[ ] Setup authentication flow (login/register)
[ ] Create protected routes (ProtectedRoute component)
[ ] Implement JWT token storage (localStorage)
[ ] Create LoginPage, RegisterPage
[ ] Create DashboardPage (list of user's cases)
[ ] Add API client wrapper (axios with auto-token injection)
[ ] Setup TailwindCSS for styling
```

**Deliverable:**
```
frontend/
├── src/
│   ├── components/
│   │   ├── ProtectedRoute.tsx
│   │   ├── LoginForm.tsx
│   │   └── RegisterForm.tsx
│   ├── pages/
│   │   ├── LoginPage.tsx
│   │   ├── DashboardPage.tsx
│   │   └── CaseDetailPage.tsx
│   ├── services/
│   │   └── api.ts
│   ├── hooks/
│   │   └── useAuth.ts
│   └── App.tsx
├── public/
└── vite.config.ts
```

**Success Criteria:**
- ✅ Login/register flows work
- ✅ JWT token persists across page reloads
- ✅ Unauthorized requests redirect to login
- ✅ Dashboard shows "No cases yet" for new user

---

### Day 17-18: Case Intake UI (Multi-Step Form)

**Tasks:**
```
[ ] Create CaseIntakeWizard component (4 steps)
    Step 1: Property info (address, landlord, property type)
    Step 2: Add incidents (mold, leak, heat, etc.)
    Step 3: Upload evidence (photos, documents, emails)
    Step 4: Review & submit
[ ] Create PropertyForm component
[ ] Create IncidentForm component (repeatable)
[ ] Create EvidenceUploader component (with drag-drop)
[ ] Create ReviewStep component
[ ] Add validation (required fields, file types)
[ ] Add loading states during submission
```

**Components:**
```
CaseIntakeWizard (parent)
├── PropertyForm (Step 1)
├── IncidentForm (Step 2, repeatable)
├── EvidenceUploader (Step 3)
└── ReviewStep (Step 4)
    └── SubmitButton (triggers /run-swarm)
```

**Success Criteria:**
- ✅ User can create case with property info
- ✅ Can add multiple incidents
- ✅ Can upload images/documents
- ✅ Can review before submitting
- ✅ Submit creates case + queues swarm

---

### Day 19-20: Results Dashboard + Documents

**Tasks:**
```
[ ] Create ResultsDashboard component
    - Display issues identified
    - Show damages estimate (low-high-recommended)
    - List generated documents
    - Show blockchain anchor button
    - Display swarm execution status/timeline
[ ] Create DocumentCard component (download button)
[ ] Create DamagesCard component (show breakdown)
[ ] Create BlockchainProofCard component (shows Sepolia link)
[ ] Create SwarmProgressPanel (shows agent execution status)
[ ] Add document preview modal
[ ] Add print-to-PDF functionality
```

**Deliverable:**
```
components/
├── ResultsDashboard.tsx
├── DocumentCard.tsx
├── DamagesCard.tsx
├── BlockchainProofCard.tsx
└── SwarmProgressPanel.tsx
```

**Success Criteria:**
- ✅ Results display after swarm completes
- ✅ All documents listed with download buttons
- ✅ Damages estimate shows $$ ranges
- ✅ Anchor button creates on-chain proof
- ✅ User can download all documents as PDF

---

### Day 21-22: Polish + Testing

**Tasks:**
```
[ ] Add loading skeletons while swarm runs
[ ] Add error boundaries (graceful error display)
[ ] Add success notifications (toast messages)
[ ] Test with sample user flow (end-to-end)
[ ] Mobile responsiveness (check on phone)
[ ] Accessibility (keyboard nav, alt text, ARIA)
[ ] Performance optimization (code splitting, lazy load)
[ ] Create Cypress tests for critical flows
```

**Success Criteria:**
- ✅ Full user flow works (login → case → swarm → results → download)
- ✅ No console errors
- ✅ Mobile responsive
- ✅ Cypress tests pass

**Week 3-4 Deliverable:**
- Complete React SPA
- All critical user flows working
- **Status**: Ready for beta testing

---

## 📅 WEEK 4: TESTING + LAUNCH

### Day 23: Performance & Load Testing

**Tasks:**
```
[ ] Run load test (100 concurrent users)
[ ] Profile database queries (identify N+1 issues)
[ ] Optimize slow endpoints (< 200ms target)
[ ] Load test Elasticsearch (law search performance)
[ ] Test swarm execution under load (queue behavior)
[ ] Check Redis memory usage
[ ] Database connection pooling optimization
```

**Load Test Script:**
```python
# tests/load_test.py
from locust import HttpUser, task, between

class CaseUser(HttpUser):
    wait_time = between(1, 5)
    
    @task
    def create_case(self):
        self.client.post("/cases", json={
            "title": "Mold leak case",
            "jurisdiction": "US_GA"
        })
    
    @task
    def list_cases(self):
        self.client.get("/cases")
    
    @task
    def upload_evidence(self):
        self.client.post(
            "/cases/case_123/evidence",
            files={"file": open("test.jpg", "rb")}
        )
```

**Success Criteria:**
- ✅ 100 concurrent users, < 5% error rate
- ✅ 95th percentile response time < 500ms
- ✅ No database or Redis timeouts

---

### Day 24: Security Audit

**Tasks:**
```
[ ] Check for SQL injection vulnerabilities
[ ] Verify JWT token validation
[ ] Check for XSS vulnerabilities
[ ] Verify CORS configuration (limit to frontend domain)
[ ] Check password hashing (bcrypt)
[ ] Verify file upload safety (type checking, size limits)
[ ] Check environment variable handling (no secrets in logs)
[ ] Run OWASP security scan
```

**Security Checklist:**
```
[ ] SQL: All queries use parameterized statements
[ ] Auth: JWT signature verified on every request
[ ] XSS: All user input sanitized before display
[ ] CORS: Specific origins whitelisted
[ ] Files: Uploaded files scanned + validated
[ ] Secrets: Never logged or exposed in errors
[ ] HTTPS: TLS enforced in production
[ ] Rate limiting: API endpoints throttled
```

**Success Criteria:**
- ✅ No high-risk vulnerabilities
- ✅ Security tests pass
- ✅ Secrets not exposed anywhere

---

### Day 25-26: Prepare Production Deployment

**Tasks:**
```
[ ] Create production .env file
[ ] Setup HTTPS/SSL certificates
[ ] Configure Docker for production
[ ] Setup monitoring (error tracking, metrics)
[ ] Setup logging (structured logs to file/cloud)
[ ] Create backup strategy (Postgres snapshots)
[ ] Setup CDN for static assets (if applicable)
[ ] Create deployment checklist
[ ] Create runbooks (what to do if X breaks)
```

**Production Checklist:**
```
[ ] Database: Automated backups enabled
[ ] API: Error tracking (Sentry) configured
[ ] Frontend: Analytics enabled
[ ] Blockchain: Using mainnet or testnet?
[ ] Email: SMTP configured for notifications
[ ] Storage: S3 configured (or local with backups)
[ ] DNS: Domain configured + propagated
[ ] SSL: Certificate valid + auto-renewal
[ ] Monitoring: Uptime monitoring enabled
[ ] Logs: Centralized logging configured
```

**Success Criteria:**
- ✅ Everything documented
- ✅ Deployment is one-command
- ✅ Rollback procedure defined

---

### Day 27: Beta Testing + Bugs

**Tasks:**
```
[ ] Invite 5-10 beta users
[ ] Run through full case flow
[ ] Collect feedback
[ ] Fix critical bugs (if any)
[ ] Verify blockchain anchoring works
[ ] Verify documents generate correctly
[ ] Check email notifications (if applicable)
[ ] Final security check
```

**Beta Testing Checklist:**
```
User creates case:
  [ ] Can login
  [ ] Can create case with property info
  [ ] Can add incidents
  [ ] Can upload evidence (images, docs)
  [ ] Can review before submit

System processes case:
  [ ] Swarm executes within 2 minutes
  [ ] Issues are identified correctly
  [ ] Damages estimated
  [ ] Documents generate

User gets results:
  [ ] All documents visible
  [ ] Can download as PDF
  [ ] Can anchor to blockchain
  [ ] Can see Etherscan proof
```

**Success Criteria:**
- ✅ 0 critical bugs
- ✅ Full flow works smoothly
- ✅ User feedback positive

---

### Day 28: LAUNCH 🚀

**Morning Tasks:**
```
[ ] Final checks (all systems green)
[ ] Database backups running
[ ] Monitoring active
[ ] Support channel ready
[ ] Team on standby
```

**Launch:**
```
1. Deploy to production
2. Announce beta launch
3. Monitor error rates (first hour)
4. Respond to any issues immediately
5. Celebrate! 🎉
```

**Post-Launch (Days 29-30):**
```
[ ] Collect user feedback
[ ] Monitor system health
[ ] Fix any critical issues
[ ] Plan roadmap improvements
```

---

## 📊 SPRINT METRICS

### By-Week Progress

| Week | Deliverable | Status |
|------|-------------|--------|
| 1 | Database + API | ✅ CRUD endpoints live |
| 2 | Swarm + Agents | ✅ Full case analysis working |
| 3 | Blockchain + Docs | ✅ Cases anchored on-chain |
| 4 | Frontend + Launch | ✅ Public beta live |

### Quality Gates

| Checkpoint | Target | Actual |
|-----------|--------|--------|
| API uptime | 99%+ | — |
| Swarm success rate | 95%+ | — |
| Response time (p95) | <500ms | — |
| Document accuracy | 95%+ | — |
| Blockchain tx success | 100% | — |

---

## 🎯 SUCCESS CRITERIA FOR LAUNCH

✅ **Functional Requirements**
- User can create case (property + incidents + evidence)
- Swarm analyzes case within 2 minutes
- 5+ documents generated (demand letter, notices, playbook)
- Case anchored to Sepolia blockchain
- User can download all documents
- Documents are professional and court-ready

✅ **Non-Functional Requirements**
- API response time < 200ms (p95)
- Swarm execution < 120 seconds
- 99%+ uptime
- Zero security vulnerabilities
- Handles 100 concurrent users

✅ **User Experience**
- Intake wizard is intuitive
- Results are clear and actionable
- Documents are ready-to-use
- Blockchain proof is visible
- Error messages are helpful

---

## 🚀 POST-LAUNCH ROADMAP (Weeks 5-8)

### Week 5: Analytics + Feedback
- User analytics dashboard
- Feature usage tracking
- User feedback surveys
- Bug tracking prioritization

### Week 6: Expand Agents
- Add ReputableCheckAgent (landlord background check)
- Add CourtFilingAgent (small claims guidance)
- Add Multilingual support

### Week 7: Community Features
- Case pattern dashboard (landlord reputation)
- Tenant support network
- Legal clinic partnerships

### Week 8: Enterprise
- Multi-tenant support (NGOs, legal clinics)
- Admin dashboard
- Bulk case processing
- API for partners

---

## 💰 RESOURCES NEEDED

### Team
- 1 Backend Engineer (main developer)
- 0.5 Frontend Engineer (UI/UX)
- 0.25 DevOps Engineer (deployment/monitoring)
- 0.25 QA Engineer (testing)

### Infrastructure
- Compute: $200/month (AWS, GCP, or self-hosted)
- Database: $50/month (Postgres managed)
- Storage: $20/month (S3 or similar)
- LLM API: $100-500/month (OpenAI usage)
- Domain + SSL: $20/month
- **Total: ~$390-890/month**

### External Services
- OpenAI API (gpt-4): Pay-as-you-go (~$0.10-0.50 per case analysis)
- Sepolia RPC: Free (Infura/Alchemy)
- Etherscan: Free

---

## 🎓 KNOWLEDGE REQUIREMENTS

By end of sprint, team needs to understand:

1. **FastAPI + SQLAlchemy** (database ORM)
2. **LLM APIs** (OpenAI, Anthropic, prompt engineering)
3. **Swarm orchestration** (state machines, async queues)
4. **Smart contracts** (Solidity, Web3.py)
5. **React hooks** (component state, effects)
6. **Docker + deployment** (production readiness)
7. **Legal basics** (habitability law, damages, procedure)

---

## ✅ FINAL CHECKLIST

Before launch:
```
[ ] All endpoints tested
[ ] All agents trained + validated
[ ] Smart contracts audited
[ ] UI tested with real users
[ ] Performance benchmarks met
[ ] Security audit passed
[ ] Blockchain integration verified
[ ] Documentation complete
[ ] Support plan ready
[ ] Monitoring active
[ ] Team trained on runbooks
```

---

## 🎉 YOU'RE READY

You have:
- ✅ Production infrastructure
- ✅ System architecture
- ✅ 30-day sprint plan
- ✅ Clear success criteria

**Next: Start Day 1 of Week 1. Pick one task. Begin.**

The revolution starts small. One tenant. One case. One demand letter that actually gets them justice.

Then it scales.

---

**Let's build. 🚀**

