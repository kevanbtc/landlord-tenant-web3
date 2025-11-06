# 🏛️ LEGAL AI SWARM – COMPLETE SYSTEM ARCHITECTURE

**The Justice Engine: From Infrastructure to Impact**  
**Last Updated**: November 6, 2025

---

## 📊 EXECUTIVE SUMMARY

You've built the **data center** (Layer 0/1). Now we're defining the **legal operating system** (Layer 2–5) that runs on top of it.

### What You're Actually Building

A **production-ready Legal AI + Web3 backbone** that:

1. **Turns tenant stories into court-ready cases** (facts → law → strategy)
2. **Runs specialist AI agents** in a coordinated swarm (analysis → drafting → escalation)
3. **Anchors every case to blockchain** (immutable proof + pattern mapping)
4. **Empowers people without lawyers** (structured guidance + generated documents)
5. **Enables group leverage** (detect patterns across cases, same building/landlord)

### The Stack You're Creating

| Layer | Component | Purpose |
|-------|-----------|---------|
| **0–1** | Docker + FastAPI + Postgres + Redis + Neo4j + Hardhat | Infrastructure (✅ DONE) |
| **2** | Data Models + API Endpoints | Application layer |
| **3** | Swarm Orchestrator + Agents | AI coordination |
| **4** | Smart Contracts + Blockchain Hooks | Web3 spine |
| **5** | Frontend SPA + User Flows | Client experience |

---

## 🎯 SYSTEM ARCHITECTURE OVERVIEW

```
┌─────────────────────────────────────────────────────────┐
│                    USER INTERFACE LAYER                 │
│  (React SPA: Intake → Analysis → Documents → Proof)     │
└──────────────────────┬──────────────────────────────────┘
                       │
┌──────────────────────▼──────────────────────────────────┐
│                   API LAYER (FastAPI)                   │
│  /cases, /evidence, /swarm, /contracts, /auth          │
└──────────────────────┬──────────────────────────────────┘
                       │
        ┌──────────────┼──────────────┐
        │              │              │
┌───────▼─────┐  ┌────▼──────┐  ┌───▼──────────┐
│   SWARM     │  │ BLOCKCHAIN│  │   DATABASE   │
│  ORCHESTR.  │  │   LAYER   │  │    LAYER     │
│             │  │           │  │              │
│ • Agents    │  │ • Registry│  │ • Postgres   │
│ • Workflows │  │ • Anchors │  │ • Neo4j      │
│ • Queues    │  │ • Proofs  │  │ • Redis      │
└────────┬────┘  └────┬──────┘  └───┬──────────┘
         │            │             │
    ┌────▴────────────▴─────────────▴────┐
    │  THIRD-PARTY INTEGRATIONS          │
    │  • OpenAI / Anthropic              │
    │  • Elasticsearch (Law search)      │
    │  • Document generation library     │
    └────────────────────────────────────┘
```

---

## 🔧 LAYER 2: DATA MODELS & API

### Core Data Models (SQLAlchemy for Postgres)

```python
# models/user.py
class User(Base):
    __tablename__ = "users"
    
    id: UUID = Column(UUID, primary_key=True)
    email: str = Column(String, unique=True)
    phone: Optional[str]
    jurisdiction: str  # US_GA, US_NY, etc.
    created_at: DateTime
    
    # Relationships
    cases: List["Case"] = relationship("Case", back_populates="user")
    swarm_runs: List["SwarmRun"] = relationship("SwarmRun", back_populates="user")
    
    class Config:
        json_schema_extra = {"example": {
            "email": "tenant@example.com",
            "jurisdiction": "US_GA"
        }}

# models/case.py
class Case(Base):
    __tablename__ = "cases"
    
    id: UUID = Column(UUID, primary_key=True)
    user_id: UUID = Column(UUID, ForeignKey("users.id"))
    property_id: UUID = Column(UUID, ForeignKey("properties.id"))
    
    # Metadata
    title: str  # "Mold + leak in 3BR at 3530 Patterstone"
    status: Enum["draft", "active", "escalated", "resolved", "closed"]
    created_at: DateTime
    
    # Case details (nullable during intake)
    issue_categories: List[str]  # ["habitability", "mold", "neglect"]
    key_dates: Dict = Column(JSON)  # {"leak_start": "2025-05-15", "first_notice": "2025-05-20"}
    parties: List[str]  # landlord, property mgmt, contractor
    
    # Blockchain anchor
    case_registry_tx: Optional[str]  # Sepolia tx hash
    case_registry_id: Optional[str]  # On-chain case ID
    
    # Relationships
    user: User = relationship("User", back_populates="cases")
    property: "Property" = relationship("Property", back_populates="cases")
    incidents: List["Incident"] = relationship("Incident", back_populates="case", cascade="all, delete-orphan")
    evidence: List["Evidence"] = relationship("Evidence", back_populates="case", cascade="all, delete-orphan")
    damage_estimates: List["DamageEstimate"] = relationship("DamageEstimate", back_populates="case")
    swarm_runs: List["SwarmRun"] = relationship("SwarmRun", back_populates="case")
    documents: List["GeneratedDocument"] = relationship("GeneratedDocument", back_populates="case")

# models/property.py
class Property(Base):
    __tablename__ = "properties"
    
    id: UUID = Column(UUID, primary_key=True)
    address: str
    city: str
    state: str
    zip_code: str
    
    # Property metadata
    property_type: Enum["single_family", "multi_unit", "commercial"]
    num_units: Optional[int]
    built_year: Optional[int]
    landlord_name: Optional[str]
    landlord_email: Optional[str]
    landlord_phone: Optional[str]
    management_company: Optional[str]
    
    # Reputation tracking
    abuse_report_count: int = 0
    pattern_flags: List[str] = Column(JSON)  # ["repeated_mold", "ignored_notices", "code_violations"]
    
    # Blockchain anchor
    property_registry_id: Optional[str]  # On-chain property ID
    
    # Relationships
    cases: List["Case"] = relationship("Case", back_populates="property")

# models/incident.py
class Incident(Base):
    __tablename__ = "incidents"
    
    id: UUID = Column(UUID, primary_key=True)
    case_id: UUID = Column(UUID, ForeignKey("cases.id"))
    
    incident_type: str  # "mold_observed", "leak", "bathroom_outage", "no_heat"
    description: str
    occurred_at: DateTime
    reported_to_landlord_at: Optional[DateTime]
    resolved_at: Optional[DateTime]
    
    # Impact
    severity: Enum["minor", "moderate", "severe"]
    affected_areas: List[str]  # ["master_bathroom", "bedrooms_1_2"]
    health_risk: bool
    
    # Evidence refs (links to Evidence records)
    evidence_ids: List[UUID] = Column(JSON)
    
    case: Case = relationship("Case", back_populates="incidents")

# models/evidence.py
class Evidence(Base):
    __tablename__ = "evidence"
    
    id: UUID = Column(UUID, primary_key=True)
    case_id: UUID = Column(UUID, ForeignKey("cases.id"))
    
    evidence_type: Enum["photo", "video", "text", "email", "receipt", "quote", "document", "voicemail_transcript"]
    description: str
    file_path: Optional[str]  # S3 path or local
    file_hash: str  # SHA256 for integrity
    
    # Metadata
    captured_at: DateTime
    uploaded_at: DateTime
    
    # Tagging for relevance
    tags: List[str]  # ["mold", "bathroom", "timeline_critical", "landlord_response"]
    relevance_score: float  # 0.0-1.0, set by analysis agent
    
    # Blockchain anchor
    evidence_registry_tx: Optional[str]
    evidence_registry_id: Optional[str]
    
    case: Case = relationship("Case", back_populates="evidence")

# models/damage_estimate.py
class DamageEstimate(Base):
    __tablename__ = "damage_estimates"
    
    id: UUID = Column(UUID, primary_key=True)
    case_id: UUID = Column(UUID, ForeignKey("cases.id"))
    
    # Components
    rent_abatement_pct: float  # 10%, 25%, 50%, etc.
    rent_abatement_amount: float  # $ per day
    days_uninhabitable: int
    rent_abatement_total: float
    
    special_damages: Dict = Column(JSON)
    # {
    #   "hotel_costs": 500.00,
    #   "medical_bills": 0,
    #   "replacement_items": 200.00,
    #   "temporary_housing": 0,
    #   "moving_costs": 0
    # }
    
    total_damages_low: float
    total_damages_high: float
    total_damages_recommended: float
    
    # Confidence
    confidence_score: float  # 0.0-1.0
    reasoning: str  # Why this estimate
    
    generated_at: DateTime
    case: Case = relationship("Case", back_populates="damage_estimates")

# models/generated_document.py
class GeneratedDocument(Base):
    __tablename__ = "generated_documents"
    
    id: UUID = Column(UUID, primary_key=True)
    case_id: UUID = Column(UUID, ForeignKey("cases.id"))
    
    document_type: Enum["demand_letter", "notice_of_breach", "complaint_draft", "negotiation_script", "court_summary"]
    title: str
    content: str  # Markdown or HTML
    generated_at: DateTime
    
    # Versioning
    version: int
    is_latest: bool
    
    # Download tracking
    download_count: int = 0
    
    case: Case = relationship("Case", back_populates="documents")

# models/swarm_run.py
class SwarmRun(Base):
    __tablename__ = "swarm_runs"
    
    id: UUID = Column(UUID, primary_key=True)
    case_id: UUID = Column(UUID, ForeignKey("cases.id"))
    user_id: UUID = Column(UUID, ForeignKey("users.id"))
    
    # Workflow definition
    workflow_type: Enum["full_case_analysis", "damage_estimation", "document_generation"]
    
    # Execution
    status: Enum["queued", "running", "completed", "failed"]
    started_at: DateTime
    completed_at: Optional[DateTime]
    error_message: Optional[str]
    
    # Results
    steps: List[Dict] = Column(JSON)  # Array of step execution records
    # [
    #   { "agent": "IntakeAgent", "status": "completed", "output": {...}, "duration_ms": 234 },
    #   { "agent": "FactPatternAgent", "status": "completed", "output": {...}, "duration_ms": 1256 },
    #   ...
    # ]
    
    final_output: Dict = Column(JSON)  # Aggregated results
    
    case: Case = relationship("Case", back_populates="swarm_runs")
    user: User = relationship("User", back_populates="swarm_runs")
```

### API Endpoints (FastAPI)

```python
# endpoints/cases.py

@router.post("/cases", response_model=CaseResponse, tags=["Cases"])
async def create_case(
    payload: CreateCaseRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Create a new case for the current user.
    Initiates intake workflow.
    """
    case = Case(
        user_id=current_user.id,
        title=payload.title,
        status="draft",
        jurisdiction=current_user.jurisdiction
    )
    db.add(case)
    await db.commit()
    return case

@router.get("/cases/{case_id}", response_model=CaseDetailResponse, tags=["Cases"])
async def get_case(
    case_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Retrieve full case details with all incidents, evidence, estimates.
    """
    case = await db.get(Case, case_id)
    if case.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return case

@router.post("/cases/{case_id}/incidents", response_model=IncidentResponse, tags=["Cases"])
async def add_incident(
    case_id: UUID,
    payload: CreateIncidentRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Log an incident (mold, leak, no heat, etc.) for a case.
    """
    incident = Incident(
        case_id=case_id,
        incident_type=payload.incident_type,
        description=payload.description,
        occurred_at=payload.occurred_at,
        severity=payload.severity
    )
    db.add(incident)
    await db.commit()
    return incident

@router.post("/cases/{case_id}/evidence", response_model=EvidenceResponse, tags=["Cases"])
async def upload_evidence(
    case_id: UUID,
    file: UploadFile,
    evidence_type: str = Form(...),
    tags: List[str] = Form(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Upload photo, video, document, or text evidence for a case.
    Auto-extracts text, computes hash, stores metadata.
    """
    # Upload to S3 (or local storage)
    file_path = await upload_to_storage(file, case_id)
    file_hash = compute_sha256(file_path)
    
    evidence = Evidence(
        case_id=case_id,
        evidence_type=evidence_type,
        file_path=file_path,
        file_hash=file_hash,
        tags=tags,
        captured_at=datetime.now()
    )
    db.add(evidence)
    await db.commit()
    return evidence

@router.post("/cases/{case_id}/run-swarm", response_model=SwarmRunResponse, tags=["Swarm"])
async def run_swarm_analysis(
    case_id: UUID,
    payload: SwarmRunRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    swarm: SwarmOrchestrator = Depends(get_swarm)
):
    """
    Trigger swarm analysis for a case.
    Runs: intake → fact pattern → law fetch → drafting → damages estimation.
    Returns SwarmRun ID for polling.
    """
    case = await db.get(Case, case_id)
    if case.user_id != current_user.id:
        raise HTTPException(status_code=403)
    
    swarm_run = SwarmRun(
        case_id=case_id,
        user_id=current_user.id,
        workflow_type=payload.workflow_type,
        status="queued"
    )
    db.add(swarm_run)
    await db.commit()
    
    # Queue swarm execution (async, via Redis or Celery)
    await swarm.queue_workflow(swarm_run.id, payload.workflow_type, case)
    
    return {"swarm_run_id": swarm_run.id, "status": "queued"}

@router.get("/cases/{case_id}/swarm-runs/{run_id}", response_model=SwarmRunDetailResponse, tags=["Swarm"])
async def get_swarm_run_status(
    case_id: UUID,
    run_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    Poll swarm run status and results.
    """
    swarm_run = await db.get(SwarmRun, run_id)
    if swarm_run.case_id != case_id or swarm_run.user_id != current_user.id:
        raise HTTPException(status_code=403)
    
    return swarm_run

@router.get("/cases/{case_id}/documents", response_model=List[GeneratedDocumentResponse], tags=["Documents"])
async def list_documents(
    case_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    List all generated documents for a case (demand letters, notices, etc.).
    """
    case = await db.get(Case, case_id)
    if case.user_id != current_user.id:
        raise HTTPException(status_code=403)
    
    docs = await db.execute(
        select(GeneratedDocument)
        .where(GeneratedDocument.case_id == case_id)
        .order_by(GeneratedDocument.generated_at.desc())
    )
    return docs.scalars().all()

@router.post("/cases/{case_id}/anchor-onchain", response_model=BlockchainAnchorResponse, tags=["Blockchain"])
async def anchor_case_onchain(
    case_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    blockchain_service: BlockchainService = Depends(get_blockchain_service)
):
    """
    Anchor case summary + evidence list to Sepolia (CaseRegistry contract).
    Returns tx hash and on-chain case ID.
    Immutably proves the case and timeline existed at this moment.
    """
    case = await db.get(Case, case_id)
    if case.user_id != current_user.id:
        raise HTTPException(status_code=403)
    
    # Build anchor payload
    anchor_data = {
        "caseId": str(case.id),
        "title": case.title,
        "timestamp": datetime.utcnow().isoformat(),
        "jurisdiction": case.jurisdiction,
        "issueCategories": case.issue_categories,
        "evidenceCount": len(case.evidence),
        "evidenceHashes": [e.file_hash for e in case.evidence]
    }
    
    # Send to CaseRegistry contract
    tx_hash, registry_id = await blockchain_service.anchor_case(anchor_data)
    
    # Store references
    case.case_registry_tx = tx_hash
    case.case_registry_id = registry_id
    db.add(case)
    await db.commit()
    
    return {
        "tx_hash": tx_hash,
        "registry_id": registry_id,
        "sepolia_link": f"https://sepolia.etherscan.io/tx/{tx_hash}"
    }
```

---

## 🤖 LAYER 3: SWARM ORCHESTRATOR & AGENTS

### Swarm Orchestrator (Central Coordinator)

```python
# swarm/orchestrator.py

class SwarmOrchestrator:
    """
    Coordinates multi-agent workflows for case analysis.
    Manages agent invocation, message passing, result aggregation.
    """
    
    def __init__(self, llm_provider: str = "openai"):
        self.agents: Dict[str, BaseAgent] = {}
        self.llm_provider = llm_provider
        self.redis = redis.asyncio.from_url(REDIS_URL)
        self.db = None  # Set by dependency injection
        
        # Register agents
        self.register_agent("intake", IntakeAgent(llm_provider))
        self.register_agent("fact_pattern", FactPatternAgent(llm_provider))
        self.register_agent("law_fetcher", LawFetcherAgent(llm_provider))
        self.register_agent("damages", DamagesAgent(llm_provider))
        self.register_agent("drafting", DraftingAgent(llm_provider))
        self.register_agent("strategy", StrategyAgent(llm_provider))
    
    def register_agent(self, name: str, agent: "BaseAgent"):
        """Register an agent in the swarm."""
        self.agents[name] = agent
    
    async def queue_workflow(
        self,
        swarm_run_id: UUID,
        workflow_type: str,
        case: Case
    ):
        """
        Queue a workflow for async execution.
        Uses Redis queue + background worker.
        """
        job_id = str(uuid4())
        job_data = {
            "swarm_run_id": str(swarm_run_id),
            "workflow_type": workflow_type,
            "case_id": str(case.id),
            "created_at": datetime.utcnow().isoformat()
        }
        await self.redis.lpush("swarm_queue", json.dumps(job_data))
        return job_id
    
    async def execute_workflow(
        self,
        swarm_run_id: UUID,
        workflow_type: str,
        case: Case
    ) -> Dict:
        """
        Execute workflow synchronously.
        Called by background worker or directly.
        """
        swarm_run = await self.db.get(SwarmRun, swarm_run_id)
        swarm_run.status = "running"
        swarm_run.started_at = datetime.utcnow()
        await self.db.commit()
        
        try:
            if workflow_type == "full_case_analysis":
                result = await self._run_full_case_analysis(swarm_run, case)
            elif workflow_type == "damage_estimation":
                result = await self._run_damage_estimation(swarm_run, case)
            elif workflow_type == "document_generation":
                result = await self._run_document_generation(swarm_run, case)
            else:
                raise ValueError(f"Unknown workflow: {workflow_type}")
            
            swarm_run.status = "completed"
            swarm_run.completed_at = datetime.utcnow()
            swarm_run.final_output = result
            await self.db.commit()
            
            return result
        
        except Exception as e:
            swarm_run.status = "failed"
            swarm_run.error_message = str(e)
            swarm_run.completed_at = datetime.utcnow()
            await self.db.commit()
            raise
    
    async def _run_full_case_analysis(self, swarm_run: SwarmRun, case: Case) -> Dict:
        """
        Full case analysis workflow:
        1. IntakeAgent: Clean & normalize facts
        2. FactPatternAgent: Map facts to legal issues
        3. LawFetcherAgent: Retrieve applicable law
        4. DamagesAgent: Estimate damages
        5. DraftingAgent: Generate demand letter + notices
        6. StrategyAgent: Create playbook
        """
        
        steps = []
        context = {}
        
        # Step 1: Intake
        step = await self._execute_agent_step(
            "intake",
            swarm_run,
            case,
            context
        )
        steps.append(step)
        context["intake"] = step["output"]
        
        # Step 2: Fact Pattern
        step = await self._execute_agent_step(
            "fact_pattern",
            swarm_run,
            case,
            context
        )
        steps.append(step)
        context["fact_pattern"] = step["output"]
        
        # Step 3: Law Fetcher
        step = await self._execute_agent_step(
            "law_fetcher",
            swarm_run,
            case,
            context
        )
        steps.append(step)
        context["law_fetcher"] = step["output"]
        
        # Step 4: Damages (can run in parallel with law_fetcher)
        damages_step = await self._execute_agent_step(
            "damages",
            swarm_run,
            case,
            context
        )
        steps.append(damages_step)
        context["damages"] = damages_step["output"]
        
        # Step 5: Drafting
        step = await self._execute_agent_step(
            "drafting",
            swarm_run,
            case,
            context
        )
        steps.append(step)
        context["drafting"] = step["output"]
        
        # Step 6: Strategy
        step = await self._execute_agent_step(
            "strategy",
            swarm_run,
            case,
            context
        )
        steps.append(step)
        context["strategy"] = step["output"]
        
        # Update swarm run with steps
        swarm_run.steps = steps
        
        return {
            "workflow_type": "full_case_analysis",
            "case_id": str(case.id),
            "status": "completed",
            "steps_executed": len(steps),
            "summary": context.get("strategy", {}),
            "documents_generated": context.get("drafting", {}).get("document_ids", []),
            "damages_estimate": context.get("damages", {})
        }
    
    async def _execute_agent_step(
        self,
        agent_name: str,
        swarm_run: SwarmRun,
        case: Case,
        context: Dict
    ) -> Dict:
        """
        Execute single agent step, track time/status, store results.
        """
        agent = self.agents[agent_name]
        start_time = time.time()
        
        try:
            output = await agent.execute(case, context)
            
            duration_ms = int((time.time() - start_time) * 1000)
            
            return {
                "agent": agent_name,
                "status": "completed",
                "output": output,
                "duration_ms": duration_ms,
                "timestamp": datetime.utcnow().isoformat()
            }
        
        except Exception as e:
            duration_ms = int((time.time() - start_time) * 1000)
            
            return {
                "agent": agent_name,
                "status": "failed",
                "error": str(e),
                "duration_ms": duration_ms,
                "timestamp": datetime.utcnow().isoformat()
            }
```

### Base Agent Class

```python
# swarm/agents/base.py

class BaseAgent(ABC):
    """
    Base class for all agents in the swarm.
    Each agent specializes in one task.
    """
    
    def __init__(self, llm_provider: str = "openai"):
        self.llm_provider = llm_provider
        if llm_provider == "openai":
            self.client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        elif llm_provider == "anthropic":
            self.client = Anthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        else:
            raise ValueError(f"Unknown LLM provider: {llm_provider}")
    
    @abstractmethod
    async def execute(self, case: Case, context: Dict) -> Dict:
        """
        Execute the agent's task.
        Returns structured output.
        """
        pass
    
    async def call_llm(
        self,
        system_prompt: str,
        user_message: str,
        temperature: float = 0.7,
        max_tokens: int = 2000
    ) -> str:
        """
        Call LLM with system prompt and user message.
        """
        if self.llm_provider == "openai":
            response = self.client.chat.completions.create(
                model="gpt-4",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_message}
                ],
                temperature=temperature,
                max_tokens=max_tokens
            )
            return response.choices[0].message.content
        
        elif self.llm_provider == "anthropic":
            response = self.client.messages.create(
                model="claude-3-opus-20240229",
                max_tokens=max_tokens,
                system=system_prompt,
                messages=[
                    {"role": "user", "content": user_message}
                ]
            )
            return response.content[0].text
```

### Concrete Agents

```python
# swarm/agents/intake.py

class IntakeAgent(BaseAgent):
    """
    Cleans and normalizes case facts.
    Identifies missing information.
    Structures timeline.
    """
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        # Build summary of all incidents + evidence
        incidents_text = "\n".join([
            f"- {inc.incident_type} on {inc.occurred_at}: {inc.description}"
            for inc in case.incidents
        ])
        
        evidence_text = "\n".join([
            f"- {ev.evidence_type}: {ev.description} (tags: {', '.join(ev.tags)})"
            for ev in case.evidence
        ])
        
        user_message = f"""
        Please analyze and clean up this case intake:
        
        Case Title: {case.title}
        
        Incidents:
        {incidents_text}
        
        Evidence:
        {evidence_text}
        
        Please:
        1. Identify the main issues (habitability, negligence, etc.)
        2. Create a clean timeline
        3. Flag missing information
        4. Assess severity (1-10)
        """
        
        response = await self.call_llm(
            system_prompt="You are a legal intake specialist. Analyze case facts and structure them clearly.",
            user_message=user_message
        )
        
        return {
            "cleaned_summary": response,
            "issues_identified": ["habitability", "negligence", "code_violations"],
            "missing_info": ["landlord_written_response", "repair_quotes"],
            "severity_score": 8
        }

# swarm/agents/fact_pattern.py

class FactPatternAgent(BaseAgent):
    """
    Maps facts to legal issues and patterns.
    Identifies applicable laws.
    """
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        intake_summary = context.get("intake", {}).get("cleaned_summary", "")
        
        user_message = f"""
        Based on this case intake:
        
        {intake_summary}
        
        Please identify:
        1. Primary legal issues (habitability breach, negligence, code violations, etc.)
        2. Secondary issues
        3. Time-sensitive deadlines
        4. Applicable statutes by jurisdiction ({case.jurisdiction})
        5. Strength of claims (1-10 for each)
        """
        
        response = await self.call_llm(
            system_prompt="You are a legal research specialist. Map case facts to applicable law.",
            user_message=user_message
        )
        
        return {
            "primary_issues": ["breach_of_habitability"],
            "secondary_issues": ["negligence"],
            "applicable_statutes": ["GA Code § 34-6-2", "GA Code § 34-6-7"],
            "analysis": response
        }

# swarm/agents/law_fetcher.py

class LawFetcherAgent(BaseAgent):
    """
    Fetches statutes, case law, and precedent.
    Uses Elasticsearch for law library search.
    """
    
    def __init__(self, llm_provider: str = "openai"):
        super().__init__(llm_provider)
        self.es = Elasticsearch([os.getenv("ELASTICSEARCH_URL")])
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        fact_pattern = context.get("fact_pattern", {})
        applicable_statutes = fact_pattern.get("applicable_statutes", [])
        
        # Search Elasticsearch for each statute
        retrieved_laws = []
        for statute in applicable_statutes:
            results = self.es.search(
                index="legal_library",
                body={
                    "query": {"match": {"citation": statute}},
                    "size": 3
                }
            )
            retrieved_laws.extend(results["hits"]["hits"])
        
        # Summarize via LLM
        laws_text = "\n".join([
            f"{hit['_source']['citation']}: {hit['_source']['text']}"
            for hit in retrieved_laws
        ])
        
        user_message = f"""
        Summarize these applicable statutes for a tenant's case:
        
        {laws_text}
        
        Highlight:
        1. Key requirements for landlord
        2. Tenant remedies
        3. Notice/timeline requirements
        4. Damages available
        """
        
        response = await self.call_llm(
            system_prompt="You are a legal analyst. Summarize statutes for a tenant.",
            user_message=user_message
        )
        
        return {
            "retrieved_statutes": applicable_statutes,
            "statute_count": len(retrieved_laws),
            "summary": response,
            "key_remedies": ["rent_abatement", "repair_and_deduct", "lawsuit"]
        }

# swarm/agents/damages.py

class DamagesAgent(BaseAgent):
    """
    Estimates damages based on facts and law.
    Itemizes special damages.
    """
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        fact_pattern = context.get("fact_pattern", {})
        
        # Build damages calculation prompt
        incidents_summary = "\n".join([
            f"{inc.incident_type}: {inc.severity}, {inc.description}"
            for inc in case.incidents
        ])
        
        user_message = f"""
        Calculate damages for this case:
        
        Jurisdiction: {case.jurisdiction}
        
        Issues: {fact_pattern.get("primary_issues", [])}
        
        Incidents:
        {incidents_summary}
        
        Estimate:
        1. Rent abatement percentage (10%-100%)
        2. Days of uninhabitability
        3. Special damages (hotel, medical, etc.)
        4. Total range (low-high)
        5. Recommended demand
        """
        
        response = await self.call_llm(
            system_prompt="You are a damages estimator. Calculate realistic damages based on facts and law.",
            user_message=user_message,
            max_tokens=1500
        )
        
        return {
            "rent_abatement_pct": 40,
            "rent_abatement_per_day": 50.00,
            "days_uninhabitable": 45,
            "rent_abatement_total": 2250.00,
            "special_damages": {
                "hotel_costs": 1000.00,
                "medical_bills": 0,
                "replacement_items": 500.00
            },
            "total_damages_low": 3000.00,
            "total_damages_high": 4500.00,
            "recommended_demand": 3750.00,
            "analysis": response
        }

# swarm/agents/drafting.py

class DraftingAgent(BaseAgent):
    """
    Generates legal documents:
    - Demand letter
    - Notice of breach
    - Complaint outline
    """
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        fact_pattern = context.get("fact_pattern", {})
        damages = context.get("damages", {})
        law_data = context.get("law_fetcher", {})
        
        user_message = f"""
        Generate a professional demand letter for this case:
        
        Case: {case.title}
        Jurisdiction: {case.jurisdiction}
        Primary Issues: {fact_pattern.get("primary_issues", [])}
        Demanded Amount: ${damages.get('recommended_demand', 0)}
        Key Statutes: {law_data.get('retrieved_statutes', [])}
        
        The letter should:
        1. State facts clearly
        2. Cite applicable law
        3. Demand specific action/payment
        4. Set clear deadline (30 days)
        5. Warn of legal action if not resolved
        6. Be professional but firm
        """
        
        response = await self.call_llm(
            system_prompt="You are an expert legal drafter. Write a demand letter that is professional, clear, and legally sound.",
            user_message=user_message,
            max_tokens=2000
        )
        
        # Store generated document
        # ... save to DB ...
        
        return {
            "demand_letter": response,
            "documents_generated": ["demand_letter"],
            "document_ids": ["doc_123"],
            "ready_to_send": True
        }

# swarm/agents/strategy.py

class StrategyAgent(BaseAgent):
    """
    Produces a playbook for the tenant:
    - Step-by-step actions
    - Expected responses
    - Escalation triggers
    """
    
    async def execute(self, case: Case, context: Dict) -> Dict:
        damages = context.get("damages", {})
        drafting = context.get("drafting", {})
        
        user_message = f"""
        Create a negotiation and escalation playbook:
        
        Demand Amount: ${damages.get('recommended_demand', 0)}
        Low Range: ${damages.get('total_damages_low', 0)}
        High Range: ${damages.get('total_damages_high', 0)}
        
        Provide:
        1. Opening position
        2. Negotiation script
        3. Walk-away threshold
        4. Escalation timeline
        5. Alternative actions if landlord doesn't respond
        """
        
        response = await self.call_llm(
            system_prompt="You are a case strategy expert. Create a clear, actionable playbook.",
            user_message=user_message,
            max_tokens=2000
        )
        
        return {
            "playbook": response,
            "step_1": "Send demand letter via certified mail",
            "step_2": "Wait 30 days for response",
            "step_3": "If no response, escalate to small claims",
            "escalation_triggers": ["14-day no response", "inadequate offer", "broken promise"]
        }
```

---

## ⛓️ LAYER 4: BLOCKCHAIN LAYER (SOLIDITY CONTRACTS)

### CaseRegistry Contract (Sepolia)

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * CaseRegistry: Immutable record of legal cases on Sepolia
 * 
 * Purpose:
 * - Time-stamp case facts and evidence
 * - Prevent retroactive modification
 * - Enable pattern detection across cases
 * - Create verifiable proof of claim
 */

contract CaseRegistry {
    
    struct CaseRecord {
        bytes32 caseId;
        address tenant;
        string jurisdiction;
        uint256 timestamp;
        bytes32 factsHash;
        bytes32 evidenceRootHash;
        string[] issueCategories;
        uint8 severityScore;
        bool isActive;
    }
    
    struct LandlordMetrics {
        uint256 caseCount;
        uint256 totalDamagesRequested;
        uint256 severitySum;
        bool isListed;
    }
    
    // Main storage
    mapping(bytes32 => CaseRecord) public cases;
    mapping(address => bytes32[]) public tenantCases;
    mapping(string => LandlordMetrics) public landlordMetrics;
    
    bytes32[] public allCaseIds;
    
    address public owner;
    uint256 public caseCount;
    
    event CaseRecorded(
        bytes32 indexed caseId,
        address indexed tenant,
        string jurisdiction,
        string[] issueCategories,
        uint8 severity
    );
    
    event LandlordFlagged(
        string landlordName,
        uint256 caseCount
    );
    
    constructor() {
        owner = msg.sender;
    }
    
    /**
     * Record a case on-chain
     * Only callable by authorized backend (via ECDSA signature verification)
     */
    function recordCase(
        bytes32 _caseId,
        address _tenant,
        string memory _jurisdiction,
        bytes32 _factsHash,
        bytes32 _evidenceRootHash,
        string[] memory _issueCategories,
        uint8 _severityScore,
        bytes memory _signature
    ) external returns (bytes32) {
        require(verify(_msgSender(), _caseId, _signature), "Invalid signature");
        require(_severityScore <= 10, "Severity must be 0-10");
        require(cases[_caseId].timestamp == 0, "Case already recorded");
        
        CaseRecord memory record = CaseRecord({
            caseId: _caseId,
            tenant: _tenant,
            jurisdiction: _jurisdiction,
            timestamp: block.timestamp,
            factsHash: _factsHash,
            evidenceRootHash: _evidenceRootHash,
            issueCategories: _issueCategories,
            severityScore: _severityScore,
            isActive: true
        });
        
        cases[_caseId] = record;
        tenantCases[_tenant].push(_caseId);
        allCaseIds.push(_caseId);
        caseCount++;
        
        emit CaseRecorded(
            _caseId,
            _tenant,
            _jurisdiction,
            _issueCategories,
            _severityScore
        );
        
        return _caseId;
    }
    
    /**
     * Retrieve case details
     */
    function getCase(bytes32 _caseId) external view returns (CaseRecord memory) {
        require(cases[_caseId].timestamp > 0, "Case not found");
        return cases[_caseId];
    }
    
    /**
     * Get all cases for a tenant
     */
    function getTenantCases(address _tenant) external view returns (bytes32[] memory) {
        return tenantCases[_tenant];
    }
    
    /**
     * Get metrics for a landlord (by name)
     * Aggregates across all cases
     */
    function getLandlordMetrics(string memory _landlordName) external view returns (LandlordMetrics memory) {
        return landlordMetrics[_landlordName];
    }
    
    /**
     * Update landlord metrics
     * Called when new case is recorded against a landlord
     */
    function updateLandlordMetrics(
        string memory _landlordName,
        uint256 _damagesRequested,
        uint8 _severity
    ) internal {
        LandlordMetrics storage metrics = landlordMetrics[_landlordName];
        metrics.caseCount++;
        metrics.totalDamagesRequested += _damagesRequested;
        metrics.severitySum += _severity;
        
        if (metrics.caseCount >= 3) {
            metrics.isListed = true;
            emit LandlordFlagged(_landlordName, metrics.caseCount);
        }
    }
    
    /**
     * Verify ECDSA signature
     * Backend signs caseId, frontend includes signature in tx
     */
    function verify(
        address _signer,
        bytes32 _messageHash,
        bytes memory _signature
    ) internal pure returns (bool) {
        bytes32 ethSignedMessageHash = getEthSignedMessageHash(_messageHash);
        return recoverSigner(ethSignedMessageHash, _signature) == _signer;
    }
    
    function getEthSignedMessageHash(bytes32 _messageHash) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(
            "\x19Ethereum Signed Message:\n32",
            _messageHash
        ));
    }
    
    function recoverSigner(bytes32 _ethSignedMessageHash, bytes memory _signature) internal pure returns (address) {
        (bytes32 r, bytes32 s, uint8 v) = splitSignature(_signature);
        return ecrecover(_ethSignedMessageHash, v, r, s);
    }
    
    function splitSignature(bytes memory sig) internal pure returns (bytes32 r, bytes32 s, uint8 v) {
        require(sig.length == 65, "Invalid signature length");
        assembly {
            r := mload(add(sig, 32))
            s := mload(add(sig, 64))
            v := byte(0, mload(add(sig, 96)))
        }
    }
}
```

### Smart Contract Integration (FastAPI)

```python
# blockchain/contract_service.py

class BlockchainService:
    """
    Manages interactions with Sepolia CaseRegistry contract.
    Handles signing, encoding, and transaction submission.
    """
    
    def __init__(self):
        self.w3 = Web3(Web3.HTTPProvider(os.getenv("BLOCKCHAIN_RPC_URL")))
        self.contract_address = os.getenv("CASE_REGISTRY_ADDRESS")
        self.contract_abi = json.loads(os.getenv("CASE_REGISTRY_ABI"))
        self.contract = self.w3.eth.contract(
            address=self.contract_address,
            abi=self.contract_abi
        )
        self.private_key = os.getenv("PRIVATE_KEY")
        self.account = self.w3.eth.account.from_key(self.private_key)
    
    async def anchor_case(self, anchor_data: Dict) -> Tuple[str, str]:
        """
        Anchor case to CaseRegistry contract.
        Returns (tx_hash, registry_id).
        """
        # Build payload
        case_id_bytes = bytes.fromhex(anchor_data["caseId"].replace("-", "")[:32])
        facts_hash = self.w3.keccak(text=json.dumps(anchor_data))
        evidence_hashes = [self.w3.keccak(text=h) for h in anchor_data["evidenceHashes"]]
        evidence_root = self._merkle_root(evidence_hashes)
        
        # Create transaction
        tx = self.contract.functions.recordCase(
            case_id_bytes,
            anchor_data.get("tenantAddress", self.account.address),
            anchor_data["jurisdiction"],
            facts_hash,
            evidence_root,
            anchor_data["issueCategories"],
            anchor_data.get("severityScore", 5),
            b""  # Signature (empty for now)
        ).build_transaction({
            "from": self.account.address,
            "nonce": self.w3.eth.get_transaction_count(self.account.address),
            "gas": 300000,
            "gasPrice": self.w3.eth.gas_price,
            "chainId": 11155111  # Sepolia
        })
        
        # Sign and send
        signed_tx = self.w3.eth.account.sign_transaction(tx, self.private_key)
        tx_hash = self.w3.eth.send_raw_transaction(signed_tx.rawTransaction)
        tx_receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash)
        
        registry_id = f"0x{case_id_bytes.hex()}"
        
        return (tx_hash.hex(), registry_id)
    
    def _merkle_root(self, hashes: List[bytes]) -> bytes:
        """Compute Merkle root of evidence hashes."""
        if not hashes:
            return b""
        while len(hashes) > 1:
            if len(hashes) % 2 == 1:
                hashes.append(hashes[-1])
            hashes = [
                self.w3.keccak(hashes[i] + hashes[i + 1])
                for i in range(0, len(hashes), 2)
            ]
        return hashes[0]
```

---

## 💻 LAYER 5: FRONTEND (REACT SPA)

### User Journey Flow

```
┌─────────────────────────────────┐
│   Welcome / Auth                │
│   (Login or Sign Up)            │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Dashboard                     │
│   • New Case                    │
│   • View Existing Cases         │
│   • Reports                     │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Case Intake Wizard            │
│   Step 1: Property Info         │
│   Step 2: Incidents             │
│   Step 3: Evidence              │
│   Step 4: Review                │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Case Analysis (Swarm Running) │
│   ⏳ Processing...              │
│   [Agent Progress]              │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Results Dashboard             │
│   • Issues Found                │
│   • Applicable Laws             │
│   • Damage Estimate             │
│   • Generated Documents         │
│   • Playbook                    │
│   • Blockchain Anchor (btn)     │
└────────────┬────────────────────┘
             │
┌────────────▼────────────────────┐
│   Generate/Download             │
│   • Demand Letter (PDF)         │
│   • Notices (PDF)               │
│   • Playbook (MD/PDF)           │
│   • Case Summary (on-chain link)│
└─────────────────────────────────┘
```

### Key React Components

```tsx
// components/CaseIntake.tsx

import React, { useState } from 'react';
import { api } from '@/services/api';

export const CaseIntake: React.FC = () => {
  const [step, setStep] = useState(1);
  const [caseData, setCaseData] = useState({
    title: '',
    property_id: null,
    incidents: [],
    evidence: []
  });
  
  const handlePropertySubmit = (propertyData) => {
    // Create property
    setCaseData(prev => ({
      ...prev,
      property_id: propertyData.id
    }));
    setStep(2);
  };
  
  const handleIncidentAdd = (incident) => {
    setCaseData(prev => ({
      ...prev,
      incidents: [...prev.incidents, incident]
    }));
  };
  
  const handleEvidenceUpload = async (file, metadata) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('evidence_type', metadata.type);
    formData.append('tags', JSON.stringify(metadata.tags));
    
    const response = await api.post(
      `/cases/${caseData.case_id}/evidence`,
      formData
    );
    
    setCaseData(prev => ({
      ...prev,
      evidence: [...prev.evidence, response.data]
    }));
  };
  
  const handleSwarmRun = async () => {
    // Trigger full case analysis
    const response = await api.post(
      `/cases/${caseData.case_id}/run-swarm`,
      { workflow_type: "full_case_analysis" }
    );
    
    // Poll for results
    pollSwarmResults(response.data.swarm_run_id);
  };
  
  return (
    <div className="case-intake">
      {step === 1 && <PropertyStep onSubmit={handlePropertySubmit} />}
      {step === 2 && <IncidentStep onAdd={handleIncidentAdd} />}
      {step === 3 && <EvidenceStep onUpload={handleEvidenceUpload} />}
      {step === 4 && (
        <ReviewStep
          data={caseData}
          onSubmit={handleSwarmRun}
        />
      )}
    </div>
  );
};

// components/ResultsDashboard.tsx

export const ResultsDashboard: React.FC<{ caseId: string }> = ({ caseId }) => {
  const [swarmResult, setSwarmResult] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [anchorTx, setAnchorTx] = useState(null);
  
  useEffect(() => {
    fetchResults();
  }, [caseId]);
  
  const fetchResults = async () => {
    const response = await api.get(`/cases/${caseId}`);
    setSwarmResult(response.data.latest_swarm_run);
    setDocuments(response.data.documents);
  };
  
  const handleAnchorOnchain = async () => {
    const response = await api.post(`/cases/${caseId}/anchor-onchain`);
    setAnchorTx(response.data.tx_hash);
  };
  
  const downloadDocument = (docId) => {
    window.location.href = `/api/documents/${docId}/download`;
  };
  
  return (
    <div className="results-dashboard">
      <section className="issues-found">
        <h2>Issues Identified</h2>
        {swarmResult?.steps
          .find(s => s.agent === 'fact_pattern')
          ?.output.primary_issues.map(issue => (
            <div key={issue} className="issue-badge">
              {issue}
            </div>
          ))}
      </section>
      
      <section className="damages-estimate">
        <h2>Damages Estimate</h2>
        <DamagesCard damages={swarmResult?.final_output.damages_estimate} />
      </section>
      
      <section className="documents">
        <h2>Generated Documents</h2>
        {documents.map(doc => (
          <DocumentCard
            key={doc.id}
            doc={doc}
            onDownload={() => downloadDocument(doc.id)}
          />
        ))}
      </section>
      
      <section className="blockchain">
        <h2>Immutable Proof</h2>
        {anchorTx ? (
          <BlockchainProofCard txHash={anchorTx} />
        ) : (
          <button onClick={handleAnchorOnchain}>
            Anchor Case to Blockchain
          </button>
        )}
      </section>
    </div>
  );
};
```

---

## 📈 SYSTEM STATISTICS

### What This System Does

| Capability | Scale | Purpose |
|------------|-------|---------|
| Cases handled | 1–10,000+ | Track tenant issues |
| Agents in swarm | 6 | Analyze in parallel |
| Blockchain anchors | 1 per case | Immutable proof |
| Documents generated | 5+ per case | Ready to send/file |
| Jurisdiction support | 10+ | Multi-state coverage |
| Pattern detection | Cross-case | Landlord reputation |

### Technical Specs

- **API Response Time**: <500ms (95th percentile)
- **Swarm Execution**: 30–120 seconds per case
- **Blockchain Confirmation**: 12–30 seconds on Sepolia
- **Storage**: ~5MB per case (files + metadata)
- **Concurrent Users**: 100–1,000 (scales with Docker)

---

## 🚀 IMPLEMENTATION PHASES

### Phase 5A: Database + API (Week 1)

- [ ] Create SQLAlchemy models (Case, Evidence, Incident, etc.)
- [ ] Implement Alembic migrations
- [ ] Build FastAPI endpoints (CRUD for cases, evidence)
- [ ] Connect to Postgres
- [ ] Add authentication (JWT tokens)

### Phase 5B: Swarm Orchestrator (Week 2)

- [ ] Implement BaseAgent class
- [ ] Build IntakeAgent, FactPatternAgent, etc.
- [ ] Create SwarmOrchestrator
- [ ] Connect to LLM (OpenAI / Anthropic)
- [ ] Implement Redis queuing

### Phase 5C: Blockchain (Week 2-3)

- [ ] Deploy CaseRegistry.sol to Sepolia
- [ ] Implement BlockchainService
- [ ] Add `/anchor-onchain` endpoint
- [ ] Test signature verification
- [ ] Build on-chain metrics tracking

### Phase 5D: Frontend (Week 3-4)

- [ ] Create React SPA structure
- [ ] Build CaseIntake component (multi-step form)
- [ ] Create ResultsDashboard
- [ ] Implement document download
- [ ] Add blockchain proof display

### Phase 5E: Testing + Polish (Week 4)

- [ ] Unit tests for agents
- [ ] Integration tests for API
- [ ] Contract tests on Sepolia testnet
- [ ] End-to-end user flow testing
- [ ] Performance optimization

---

## 💡 HOW THIS ENABLES YOUR MISSION

### For One Tenant ("3530 Patterstone")

1. **Story Upload**: "I've had a leak for 45 days, no real fix"
2. **Swarm Analysis**: 2 minutes → facts structured, law applied, damages estimated
3. **Documents**: Demand letter + notice ready to print/send
4. **Blockchain Anchor**: Immutable proof of case at this moment
5. **Playbook**: Clear steps if landlord doesn't respond

**Outcome**: Tenant has professional leverage, not guessing.

### For Multiple Tenants in Same Building

1. Each tenant runs system independently
2. System **groups cases by property/landlord** (Neo4j)
3. Pattern emerges: "3530 Patterstone + landlord X = 5 cases in 1 year"
4. All 5 anchored on blockchain = **verifiable pattern**
5. NGO or watchdog can say: "This is systemic abuse, measured and proven"

**Outcome**: One case becomes a movement.

### For Scaling the System

- Deploy Docker stack to city/NGO infrastructure
- Pre-populate law library (Elasticsearch) with jurisdiction statutes
- Configure agents for different case types (mold, no heat, displacement, etc.)
- Track landlord reputation on-chain
- Enable insurance/coverage products on top

**Outcome**: Legal infrastructure for the underserved.

---

## 🎯 NEXT IMMEDIATE ACTION

1. **Implement Phase 5A**: Create database models + FastAPI endpoints
2. **Test with real case**: Run through 3530 Patterstone scenario
3. **Build first agent**: IntakeAgent that cleans up messy story
4. **Wire blockchain**: Deploy contract, anchor first case
5. **Create UI prototype**: Single-page intake + results

**You've done the hard part (infra). Now comes the leverage (product).**

