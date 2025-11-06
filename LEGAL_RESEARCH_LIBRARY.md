# Legal Research Library System

## Overview

Comprehensive legal database with all statutes, case law, precedents, and regulatory materials. AI-powered full-text and semantic search enabling intelligent legal research across all jurisdictions.

## Architecture

### 1. Legal Database Structure

```
legal-research-library/
├── statutes/
│   ├── federal/
│   │   ├── usc/                    # United States Code
│   │   ├── cfr/                    # Code of Federal Regulations
│   │   └── public_laws/            # All public laws with amendments
│   ├── state/
│   │   ├── alabama/
│   │   ├── alaska/
│   │   └── ... (all 50 states)
│   └── local/
│       ├── city_ordinances/
│       └── county_rules/
├── case_law/
│   ├── supreme_court/              # SCOTUS opinions (1754-present)
│   ├── appellate/
│   │   ├── circuit_courts/         # All 13 federal circuits
│   │   └── state_appellate/        # All state appellate courts
│   └── trial/
│       ├── federal_district/
│       └── state_trial/
├── treatises/
│   ├── restatements/               # Restatement of Law (all sections)
│   ├── hornbooks/                  # Legal treatises by subject
│   └── law_review_articles/        # Selected law review articles
├── regulatory/
│   ├── agency_guidance/            # Agency interpretations
│   ├── advisory_opinions/
│   └── regulatory_history/
└── citations/
    ├── forward_citations/          # Which cases cite this case?
    ├── backward_citations/         # Which cases does this cite?
    └── statutory_citations/        # Which cases interpret this statute?
```

### 2. Data Model

```python
# Core Legal Document Schema
class LegalDocument(BaseModel):
    """Base class for all legal documents"""
    id: str                          # Unique identifier
    document_type: str              # statute, case, regulation, etc.
    jurisdiction: str               # State, Federal, Local
    title: str                      # Official title
    full_text: str                  # Complete text
    metadata: Dict[str, Any]        # Additional data
    citations: List[str]            # Laws/cases this cites
    cited_by: List[str]             # What cites this?
    effective_date: date
    repeal_date: Optional[date]
    amendments: List[Dict]          # Amendment history
    embeddings: List[float]         # Vector embeddings for semantic search
    tags: List[str]                 # Topic tags
    created_at: datetime
    updated_at: datetime

class Statute(LegalDocument):
    """State or federal statute"""
    statute_type: str               # Civil Code, Criminal Code, Administrative
    section_number: str             # e.g., "§ 34-7-2"
    subsections: List[str]          # Numbered subsections
    legislative_history: str        # How law was passed
    legislative_notes: str          # Legislative intent
    case_annotations: List[str]     # Cases interpreting this statute
    practitioner_notes: str         # Practical guidance
    related_rules: List[str]        # Civil procedure rules, evidence rules, etc.

class CaseLaw(LegalDocument):
    """Appellate or trial court opinion"""
    case_name: str                  # Plaintiff v. Defendant
    citation: str                   # e.g., "123 N.E.2d 456 (Ohio 1997)"
    court: str                      # Which court decided this
    judges: List[str]               # Judge names
    opinion_type: str               # Majority, Concurring, Dissenting
    holdings: List[str]             # Legal principles from this case
    facts: str                      # Factual background
    legal_issue: str                # Question court addressed
    reasoning: str                  # Court's legal reasoning
    dissent: Optional[str]          # Dissenting opinion text
    concurrence: Optional[str]      # Concurring opinion text
    outcome: str                    # Affirmed, Reversed, Remanded
    date_decided: date
    outcome_for: str                # Plaintiff or Defendant
    damages_awarded: Optional[float]
    precedential_value: str         # Precedential or non-precedential
    overruled_by: Optional[List[str]]   # Cases that overruled this
    distinguishing_factors: List[str]   # How to distinguish this case

class LegalPrinciple(BaseModel):
    """Extracted legal principle or rule"""
    id: str
    principle: str                  # The legal rule/principle
    jurisdiction: str               # Where it applies
    sources: List[str]             # Cases and statutes establishing it
    exceptions: List[str]           # Known exceptions
    related_principles: List[str]   # Related legal concepts
    strength_of_authority: str     # Well-established vs. emerging
    trend: str                     # Growing or diminishing application
    confidence_score: float        # How confident in this principle?
```

### 3. Data Sources & Collection

#### Free Public Sources (No API Key Required)
```python
sources = {
    "Google Scholar": {
        "url": "https://scholar.google.com/",
        "coverage": "1,000,000+ cases, all jurisdictions",
        "scraper": "BeautifulSoup-based collector",
        "update_frequency": "Daily"
    },
    "PACER (Federal)": {
        "url": "https://pacer.uscourts.gov/",
        "coverage": "All federal district, bankruptcy, appellate cases",
        "scraper": "PACER API access",
        "update_frequency": "Real-time"
    },
    "State Court Websites": {
        "coverage": "State appellate and supreme court opinions",
        "scraper": "Custom per-state collectors",
        "update_frequency": "Daily"
    },
    "Congress.gov": {
        "url": "https://congress.gov/",
        "coverage": "All federal statutes, legislative history",
        "scraper": "Congress.gov API",
        "update_frequency": "Real-time"
    },
    "State Legislature Sites": {
        "coverage": "State statutes and codes",
        "scraper": "Per-state web scrapers",
        "update_frequency": "Weekly"
    },
    "Federal Register": {
        "url": "https://federalregister.gov/",
        "coverage": "Federal regulations and proposed rules",
        "scraper": "Federal Register API",
        "update_frequency": "Daily"
    },
    "Internet Archive Scholar": {
        "url": "https://archive.org/details/scholar",
        "coverage": "Historical legal documents",
        "scraper": "Archive API",
        "update_frequency": "Monthly"
    }
}
```

#### Premium Sources (With API Key)
```python
premium_sources = {
    "LexisNexis API": {
        "coverage": "Comprehensive legal research",
        "cost": "Commercial",
        "integration": "OAuth 2.0"
    },
    "Westlaw API": {
        "coverage": "Cases, statutes, treatises",
        "cost": "Commercial",
        "integration": "REST API"
    },
    "FastCase": {
        "coverage": "State and federal cases",
        "cost": "Moderate",
        "integration": "REST API"
    }
}
```

### 4. Implementation Details

#### Data Collection Pipeline

```python
# legal_research_library/collectors/base_collector.py
class LegalDocumentCollector:
    """Base class for collecting legal documents"""
    
    def __init__(self, source_name: str, db_client):
        self.source_name = source_name
        self.db = db_client
        self.session = requests.Session()
        self.rate_limiter = RateLimiter(calls=10, period=1)  # Don't hammer servers
    
    async def collect_statutes(self, jurisdiction: str):
        """Collect all statutes for a jurisdiction"""
        # 1. Fetch from source
        # 2. Parse and extract sections
        # 3. Extract citations
        # 4. Store in database
        pass
    
    async def collect_cases(self, jurisdiction: str, year_range: tuple):
        """Collect appellate cases for jurisdiction"""
        # 1. Query court website or API
        # 2. Parse opinion text
        # 3. Extract structured data (facts, holdings, outcome)
        # 4. Extract citations
        # 5. Store in database
        pass
    
    async def build_citation_graph(self):
        """Build graph of which documents cite which documents"""
        # This enables "find all cases that cite this statute"
        # And "find cases distinguished by these authorities"
        pass

# legal_research_library/search/semantic_search.py
class SemanticSearchEngine:
    """Full-text + semantic search over legal database"""
    
    def __init__(self, embedding_model: str = "all-MiniLM-L6-v2"):
        self.model = SentenceTransformer(embedding_model)
        self.index = None  # FAISS index for fast similarity search
    
    async def embed_document(self, document: LegalDocument):
        """Convert document to vector embedding"""
        text = f"{document.title} {document.full_text}"
        embedding = self.model.encode(text)
        return embedding
    
    async def semantic_search(self, query: str, top_k: int = 20) -> List[LegalDocument]:
        """Find documents semantically similar to query"""
        query_embedding = self.model.encode(query)
        distances, indices = self.index.search(
            np.array([query_embedding]), 
            k=top_k
        )
        return [self.documents[i] for i in indices[0]]
    
    async def full_text_search(self, query: str, filters: Dict = None) -> List[LegalDocument]:
        """Full-text search with filters"""
        # Use Elasticsearch or similar
        pass

# legal_research_library/search/citation_search.py
class CitationSearchEngine:
    """Search legal documents by citation relationships"""
    
    async def find_cases_citing(self, document_id: str) -> List[CaseLaw]:
        """Find all cases that cite a given statute or case"""
        # Query citation graph
        pass
    
    async def find_distinguishing_cases(self, case_id: str) -> List[CaseLaw]:
        """Find cases that distinguish or limit this case"""
        pass
    
    async def build_authority_chain(self, principle: str) -> List[LegalDocument]:
        """Show evolution of legal principle from earliest case to present"""
        pass

# legal_research_library/api/legal_research_api.py
class LegalResearchAPI:
    """FastAPI endpoints for legal research"""
    
    @app.get("/api/v1/research/statutes/{jurisdiction}/{statute_id}")
    async def get_statute(jurisdiction: str, statute_id: str):
        """Get specific statute with annotations"""
        statute = await db.find_statute(jurisdiction, statute_id)
        return {
            "statute": statute,
            "interpretation_cases": statute.case_annotations,
            "amendments": statute.amendments,
            "related_statutes": statute.related_rules
        }
    
    @app.get("/api/v1/research/cases/similar")
    async def find_similar_cases(
        query: str,
        jurisdiction: Optional[str] = None,
        year_from: Optional[int] = None,
        year_to: Optional[int] = None
    ):
        """Find cases similar to a description"""
        results = await semantic_search.search(query)
        return [r.dict() for r in results]
    
    @app.post("/api/v1/research/legal-theory")
    async def research_legal_theory(theory_description: str):
        """Research a legal theory - find supporting cases and statutes"""
        cases = await citation_search.find_supporting_authority(theory_description)
        statutes = await statute_search.find_related(theory_description)
        return {
            "cases": cases,
            "statutes": statutes,
            "strength_of_authority": calculate_authority_strength(cases, statutes)
        }
    
    @app.get("/api/v1/research/case/{case_citation}")
    async def get_case_analysis(case_citation: str):
        """Get detailed case analysis"""
        case = await db.find_case_by_citation(case_citation)
        return {
            "case": case,
            "distinguishing_factors": case.distinguishing_factors,
            "overruled_by": case.overruled_by,
            "citing_cases": await citation_search.find_citing(case.id),
            "related_principles": case.holdings
        }
```

### 5. Integration with AI Agents

```python
# legal_research_library/agent_integration.py
class LegalResearchBotAgent(BaseAgent):
    """AI agent that conducts legal research"""
    
    def __init__(self, legal_db: LegalResearchLibrary):
        super().__init__()
        self.legal_db = legal_db
    
    async def research_applicable_law(self, case_facts: Dict) -> LegalResearchResult:
        """Given case facts, find all applicable statutes"""
        # 1. Extract key facts and legal issues
        key_issues = await self.llm.extract_issues(case_facts)
        
        # 2. Search for applicable statutes
        applicable_statutes = []
        for issue in key_issues:
            results = await self.legal_db.statute_search(issue)
            applicable_statutes.extend(results)
        
        # 3. For each statute, find interpreting cases
        case_annotations = {}
        for statute in applicable_statutes:
            cases = await self.legal_db.find_interpreting_cases(statute.id)
            case_annotations[statute.id] = cases
        
        return LegalResearchResult(
            statutes=applicable_statutes,
            cases=case_annotations,
            legal_theories=await self.synthesize_theories(applicable_statutes)
        )
    
    async def research_counterarguments(self, our_theory: str, jurisdiction: str):
        """Find cases that oppose or limit our legal theory"""
        # 1. Search for cases limiting our theory
        limiting_cases = await self.legal_db.find_distinguishing_cases(our_theory)
        
        # 2. Search for opposing legal theories
        opposing_theories = await self.legal_db.find_opposing_principles(our_theory)
        
        # 3. Extract opposing arguments
        counterarguments = []
        for case in limiting_cases:
            arguments = await self.llm.extract_arguments(case.reasoning)
            counterarguments.extend(arguments)
        
        return {
            "limiting_cases": limiting_cases,
            "opposing_theories": opposing_theories,
            "counterarguments": counterarguments
        }
    
    async def validate_legal_theory(self, theory: str, jurisdiction: str) -> float:
        """Return confidence score (0-100) that this theory applies in jurisdiction"""
        # 1. Find cases applying this theory
        supporting_cases = await self.legal_db.find_supporting_cases(theory, jurisdiction)
        
        # 2. Find cases rejecting this theory
        rejecting_cases = await self.legal_db.find_rejecting_cases(theory, jurisdiction)
        
        # 3. Calculate confidence
        support_strength = sum(c.precedential_value for c in supporting_cases)
        reject_strength = sum(c.precedential_value for c in rejecting_cases)
        
        confidence = support_strength / (support_strength + reject_strength + 0.01)
        return confidence * 100
```

## Data Sync Strategy

### Initial Load
```python
# legal_research_library/sync/initial_load.py
async def bootstrap_legal_database():
    """Initial load of all legal data - runs once"""
    
    # Step 1: Load Federal Statutes (1000s of sections)
    await collector.collect_federal_statutes()
    
    # Step 2: Load State Statutes (all 50 states)
    for state in all_states:
        await collector.collect_state_statutes(state)
    
    # Step 3: Load Supreme Court opinions (10,000s of cases)
    await collector.collect_supreme_court_cases()
    
    # Step 4: Load Federal Appellate (100,000s of cases)
    await collector.collect_federal_appellate_cases()
    
    # Step 5: Load State Appellate (1,000,000s of cases)
    for state in all_states:
        await collector.collect_state_appellate_cases(state)
    
    # Step 6: Build citation graphs
    await collector.build_citation_graphs()
    
    # Step 7: Generate embeddings (semantic search)
    await embeddings.generate_all_embeddings()
    
    # Total time: ~24-48 hours running continuously
```

### Continuous Updates
```python
# legal_research_library/sync/continuous_sync.py
async def continuous_legal_updates():
    """Continuous background sync of new opinions and amendments"""
    
    while True:
        # Every hour: Check for new cases
        new_cases = await collector.collect_new_cases_last_24hrs()
        await db.insert_cases(new_cases)
        
        # Every day: Update statute amendments
        amended_statutes = await collector.check_statute_amendments()
        await db.update_statutes(amended_statutes)
        
        # Every week: Refresh federal regulations
        new_regulations = await collector.collect_federal_register_updates()
        await db.insert_regulations(new_regulations)
        
        # Every month: Regenerate embeddings for new documents
        await embeddings.regenerate_recent_embeddings()
```

## Storage & Performance

### Database Selection
```python
# PostgreSQL for structured data
# - Statutes: 100,000+ documents
# - Cases: 5,000,000+ documents
# - Full-text search via tsvector

# Elasticsearch for full-text search
# - Indexed all statute text
# - Indexed all case opinion text
# - Fuzzy matching for misspellings

# FAISS for semantic search
# - Vector embeddings of all documents
# - Fast similarity search at scale
# - GPU-accelerated if available

# Graph database (Neo4j) for citation relationships
# - Node: each legal document
# - Edge: "cites" or "cited_by" relationship
# - Fast queries like "find all cases citing this statute"
```

### Performance Targets
```
- Full-text search: <100ms for any query
- Semantic search: <500ms for any query (including vector computation)
- Citation search: <50ms (with caching)
- Case details page: <200ms
- Statute with annotations: <300ms
```

## Deployment

### Docker Setup
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: legal_research
      POSTGRES_PASSWORD: secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.0.0
    environment:
      - discovery.type=single-node
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data
  
  legal_research_api:
    build: .
    ports:
      - "8001:8000"
    depends_on:
      - postgres
      - elasticsearch
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres/legal_research
      ELASTICSEARCH_HOST: elasticsearch:9200

volumes:
  postgres_data:
  elasticsearch_data:
```

## API Reference

```python
# Key endpoints

GET /api/v1/statutes/{jurisdiction}/{statute_id}
  # Get statute with full text, amendments, case annotations

GET /api/v1/statutes/search
  ?query=wrongful+eviction&jurisdiction=GA&year_from=2020
  # Search statutes

POST /api/v1/research/legal-theory
  {"theory": "negligent infliction of emotional distress"}
  # Research a legal principle

GET /api/v1/cases/similar
  ?query=landlord+failed+to+maintain+habitability&limit=20
  # Find similar cases

GET /api/v1/cases/{citation}
  # Get full case with citations, holdings, distinguishing factors

GET /api/v1/citations/{document_id}/forward
  # Get all documents citing this document

GET /api/v1/legal-principles/{principle_id}
  # Get legal principle with all supporting authorities

POST /api/v1/research/counterarguments
  {"theory": "breach of implied warranty of habitability", "jurisdiction": "GA"}
  # Find cases that limit or reject our theory
```

## Success Metrics

- **Coverage**: 1,000,000+ case opinions, 50,000+ statutes, 500,000+ regulatory materials
- **Search Speed**: <100ms for full-text queries, <500ms for semantic queries
- **Accuracy**: 95%+ accuracy in extracting holdings, parties, outcomes
- **Freshness**: New federal cases within 24 hours, new state cases within 48 hours
- **Citation Accuracy**: 98%+ accuracy in tracking case citations
- **AI Integration**: Research bot can find applicable law in 2-3 seconds

## Next Steps

1. **Phase 1 (Week 1-2)**: Deploy PostgreSQL + Elasticsearch, build federal statute loader
2. **Phase 2 (Week 3-4)**: Build case law collector and citation graph
3. **Phase 3 (Week 5-6)**: Implement semantic search with embeddings
4. **Phase 4 (Week 7-8)**: Integrate with LegalResearchBotAgent
5. **Phase 5 (Week 9-10)**: Add state-specific law packs (all 50 states)
