# HUD / Section 8 / Landlord Research Module Specification
## Data Integration, API Architecture & Tenant Intelligence Layer

**Status:** Ready to Implement  
**Last Updated:** November 6, 2025  
**Scope:** Federal HUD data + Eviction Lab + Local violations (NYC model) + Scenario taxonomy  
**Target:** "Know your rights, know your landlord, know your building"

---

## Executive Summary

Your platform is powerful for **individual cases**, but it needs a **contextual data layer** to give tenants real intelligence:

1. **Where is HUD money flowing?** (Voucher density by neighborhood)
2. **How bad is eviction in your area?** (Eviction rates vs. national average)
3. **Is your building / landlord a problem?** (Violation history, patterns)
4. **What are your legal rights for THIS situation?** (Scenario-based legal bundles)

This document specifies:
- ✅ Which federal datasets to ingest (HUD, Eviction Lab)
- ✅ Which city-level data to pilot (NYC HPD, SF assessor, LA superior court)
- ✅ How to structure the "Research" module in your app
- ✅ How to bundle scenarios with legal + data context
- ✅ How to surface this on the landing page + in-app

---

## Part 1: Data Sources & Ingestion Strategy

### 1.1 Federal Layer: HUD Datasets

**Purpose:** Tenants understand the housing subsidy ecosystem + identify voucher-heavy areas

#### a) Housing Choice Vouchers by Census Tract (ArcGIS API)

**Source:** https://hudgis-hud.opendata.arcgis.com/datasets/HUD%3A%3Ahousing-choice-vouchers-by-tract

**What It Provides:**
- Census tract ID (2020)
- Number of vouchers
- Percentage of renter households on vouchers
- PHA (Public Housing Authority) info

**How You Use It:**
- **On App:** User enters address → geocode to census tract → show "Voucher density: 15% of renters in your tract have Section 8"
- **On Landing:** Interactive map layer "Section 8 Coverage" showing voucher saturation by neighborhood
- **For Scenario:** If user is on voucher, show relevant HUD rules + PHA contact info

**API Integration:**
```
GET https://services1.arcgis.com/[SERVICE_ID]/rest/services/HousingChoiceVouchersByTract/FeatureServer/0/query
?where=STATE_FIPS='36'&geometry=[BBOX]&geometryType=esriGeometryEnvelope&outFields=*&returnGeometry=true&f=json

Response:
{
  "features": [
    {
      "attributes": {
        "TRACT_ID": "12345",
        "VOUCHERS": 245,
        "PERCENT_RENTERS_ON_VOUCHERS": 14.3,
        "PHA": "New York City Housing Authority"
      },
      "geometry": { "rings": [...] }
    }
  ]
}
```

**Caching:** Cache at state level (updates quarterly)

**Billing:** Free (ArcGIS REST API, no auth required for public data)

---

#### b) Picture of Subsidized Households (PSH) – HUD USER

**Source:** https://www.huduser.gov/portal/datasets/assthsg.html

**What It Provides:**
- National data: Public housing, vouchers, project-based, etc.
- Breakdowns by: Census tract, PHA, city, state
- Demographics: Family status, disability, race/ethnicity
- Income levels

**How You Use It:**
- **Context Panel:** "X% of households in your city are in subsidized housing; nationally it's Y%"
- **Scenario Filter:** Helps route users to public housing vs. voucher-specific forms
- **Aggregate Stats:** Shows if your area is under- or over-served for subsidies

**Data Access:** CSV download + SQL query tool (HUD provides both)

**Integration Approach:**
1. Download PSH dataset monthly
2. Parse by state + city
3. Store in PostgreSQL (denormalized for quick lookup)
4. Query on user signup / case creation

**Schema:**
```sql
CREATE TABLE hud_subsidized_households (
  tract_id VARCHAR,
  state VARCHAR,
  city VARCHAR,
  year INT,
  total_households INT,
  public_housing INT,
  vouchers INT,
  project_based INT,
  families_with_children INT,
  elderly INT,
  disabled INT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_tract_id ON hud_subsidized_households(tract_id);
CREATE INDEX idx_state_city ON hud_subsidized_households(state, city);
```

**Caching:** Update annually (PSH publishes yearly)

**Billing:** Free

---

#### c) Fair Market Rents (FMR) & Small Area FMR (SAFMR)

**Source:** https://www.huduser.gov/portal/pdrdatas_landing.html

**What It Provides:**
- FMR by metro area (used for voucher payment standards)
- SAFMR by ZIP code (more granular)
- Breakdowns by bedroom count

**How You Use It:**
- **Rent Verification Widget:** "HUD's FMR for your ZIP code: $1,500 (1BR). Your rent is $1,800. → Flag: Above FMR (possible overpayment)"
- **Voucher Users:** "Your PHA should be paying FMR ($X). If you're paying more, negotiate or file a complaint."

**Data Access:** CSV downloads + REST API

**API Integration:**
```
GET https://www.huduser.gov/portal/datasets/lihtc/query
?state=NY&county=new-york&year=2024

Response (for SAFMR):
{
  "zip": "10001",
  "fmr_1br": 1800,
  "fmr_2br": 2200,
  "fmr_3br": 2600,
  "fmr_4br": 3000
}
```

**Schema:**
```sql
CREATE TABLE hud_fair_market_rents (
  zip_code VARCHAR,
  state VARCHAR,
  county VARCHAR,
  year INT,
  bedrooms INT,
  fmr_amount DECIMAL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_zip_year ON hud_fair_market_rents(zip_code, year);
```

**Caching:** Update annually

**Billing:** Free

---

#### d) Section 8 / PHA Inventory (Data.gov)

**Source:** https://catalog.data.gov/dataset/?tags=section-8

**What It Provides:**
- PHA directory + contacts
- Section 8 unit counts by PHA
- Waiting list info (where available)

**How You Use It:**
- **PHA Lookup:** User enters address → find their PHA → show contact + resources
- **Complaint System:** "File a complaint with your PHA" → link to contact + form template

**Data Access:** CSV

**Schema:**
```sql
CREATE TABLE pha_directory (
  pha_id VARCHAR PRIMARY KEY,
  pha_name VARCHAR,
  state VARCHAR,
  county VARCHAR,
  city VARCHAR,
  phone VARCHAR,
  website VARCHAR,
  section_8_units INT,
  public_housing_units INT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_state_city ON pha_directory(state, city);
```

**Caching:** Update quarterly

**Billing:** Free

---

### 1.2 National Layer: Eviction Lab Data

**Purpose:** Tenants see eviction trends + understand their neighborhood risk profile

**Source:** https://evictionlab.org/

**What It Provides:**
- Nationwide eviction filings (court records, 2000–2023)
- Maps + downloadable data
- Near-real-time data (select cities/states)
- Demographics breakdown (race, gender, age of neighborhoods)

#### a) Eviction Rate Maps & Bulk Data

**Integration Approach:**

**Option 1 (Manual Weekly Import):**
1. Download CSV from Eviction Lab data portal
2. Parse by state, county, tract
3. Store in PostgreSQL
4. Update map weekly

**Option 2 (Use Eviction Lab's embedded API):**
```
GET https://api.evictionlab.org/ets-preview-data
?state=NY&year=2024&month=06

Response:
{
  "state": "NY",
  "county": "New York",
  "eviction_filings": 127,
  "eviction_filing_rate": 8.3,  // per 100 renter households
  "national_avg_rate": 5.2
}
```

**Schema:**
```sql
CREATE TABLE eviction_lab_data (
  state VARCHAR,
  county VARCHAR,
  tract_id VARCHAR,
  year INT,
  month INT,
  eviction_filings INT,
  eviction_filing_rate DECIMAL,  // per 100 renters
  eviction_judgments INT,
  eviction_executions INT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_state_county_year ON eviction_lab_data(state, county, year);
```

**How You Use It:**

- **On App (User's Building Lookup):**
  ```
  County eviction filing rate: 8.3 per 100 renters
  National average: 5.2 per 100 renters
  → Your county is 60% above average
  ```

- **On Map Layer:** Interactive heatmap showing eviction filing density

- **For Scenario:** If user is facing eviction, show local context: "Your county had 2,400 eviction filings last year. You're not alone. Here are your options…"

**Caching:** Update monthly (Eviction Lab publishes monthly for select jurisdictions)

**Billing:** Free (Eviction Lab is public research project)

---

#### b) Case Law Integration (Eviction Lab + Local Courts)

**Integration Approach:**
- Link from case to Eviction Lab's case law database
- Embed Eviction Lab's explanatory content ("What is an eviction?", "Your rights")
- For pilot cities (NYC, SF, LA), link to actual court filings

---

### 1.3 City/Local Layer: Housing Violations & Complaints

**Purpose:** Tenants see if their building is a chronic problem + if their landlord is a repeat offender

**Model: NYC HPD Open Data** (Blueprint for other cities)

#### a) NYC: Housing Maintenance Code Violations

**Source:** https://data.cityofnewyork.us/Housing-Development/Housing-Maintenance-Code-Violations/wvxf-dwi5

**What It Provides:**
- Building-level violation records
- Violation type (Class A/B/C)
- Date open / date closed
- Inspector info

**API:**
```
GET https://data.cityofnewyork.us/api/views/wvxf-dwi5/rows.json
?query=SELECT * WHERE bbl='1000010001' AND :is_open=true

Response:
[
  {
    "bbl": "1000010001",
    "violation_type": "Class B",
    "violation_description": "Mold and mildew",
    "date_opened": "2024-01-15",
    "date_closed": null,
    "priority": "Hazardous Condition"
  }
]
```

**Schema:**
```sql
CREATE TABLE building_violations (
  city VARCHAR,
  building_id VARCHAR,  -- BBL for NYC, address_id for others
  building_address VARCHAR,
  violation_date DATE,
  violation_type VARCHAR,  -- Class A/B/C or category
  violation_description TEXT,
  status VARCHAR,  -- Open / Resolved
  date_closed DATE,
  inspector_id VARCHAR,
  penalty_amount DECIMAL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_building_id ON building_violations(building_id);
CREATE INDEX idx_city ON building_violations(city);
```

**How You Use It:**
```
USER ENTERS ADDRESS
↓
LOOKUP BUILDING IN violations TABLE
↓
DISPLAY SUMMARY:
  "23 violations, 13 open"
  "Class A (immediate danger): 2"
  "Class B (significant): 11"
  "Class C (minor): 10"
  "Most recent: Heat/hot water (Dec 2024, still open)"
↓
USER CAN:
  – Drill down by violation type
  – See dates + status
  – Export as PDF
  – Reference in demand letter
```

**Caching:** Update weekly (NYC publishes daily, but weekly sync is sufficient)

**Billing:** Free (NYC Open Data, no auth required)

---

#### b) NYC: 311 Complaints (Conditions in Buildings)

**Source:** https://data.cityofnewyork.us/Social-Services/311-Service-Requests-from-2010-to-Present/erm2-nwe9

**What It Provides:**
- All 311 complaints + request type
- Location + date
- Status (open / resolved)

**Sample Query:**
```
GET https://data.cityofnewyork.us/api/views/erm2-nwe9/rows.json
?query=SELECT * WHERE latitude > 40.7 AND latitude < 40.8 AND complaint_type='HEAT'

Response (sample):
[
  {
    "complaint_id": "1234567",
    "address": "123 Main St, New York, NY",
    "complaint_type": "HEAT",
    "status": "Open",
    "date_created": "2024-12-01",
    "agency": "HPD"
  }
]
```

**Schema:**
```sql
CREATE TABLE building_complaints (
  city VARCHAR,
  complaint_id VARCHAR,
  building_address VARCHAR,
  complaint_type VARCHAR,  -- Heat, Water, Mice, etc.
  status VARCHAR,
  date_created DATE,
  date_resolved DATE,
  agency VARCHAR,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_address_type ON building_complaints(building_address, complaint_type);
```

**How You Use It:**
```
BUILDING PROFILE:
  Recent Complaints (last 12 months):
  – Heat: 4 (1 open)
  – Mice: 3 (all resolved)
  – Mold: 2 (1 open)
  – Water: 5 (2 open)
  ← Shows pattern of issues
```

**Caching:** Update weekly

**Billing:** Free

---

#### c) NYC: Litigation (Tenant Lawsuits)

**Source:** NYC Superior Court docket (via PACER or local court API)

**What It Provides:**
- Lawsuits by/against building or landlord
- Case number, date, outcome

**Integration:** Manual scrape weekly + store + link to public records

**Schema:**
```sql
CREATE TABLE building_litigation (
  city VARCHAR,
  building_address VARCHAR,
  landlord_name VARCHAR,
  case_number VARCHAR,
  case_type VARCHAR,  -- Housing, HP (habitability), etc.
  date_filed DATE,
  outcome VARCHAR,
  parties_involved TEXT,  -- Tenant names (anonymized for privacy)
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_landlord ON building_litigation(landlord_name);
```

---

#### d) Landlord Aggregate Profile

**Schema:**
```sql
CREATE TABLE landlord_profile (
  city VARCHAR,
  landlord_entity_name VARCHAR,
  properties_managed INT,
  total_violations INT,
  avg_violations_per_property DECIMAL,
  violations_class_a INT,
  recent_litigation INT,
  total_eviction_filings INT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_landlord_name ON landlord_profile(landlord_entity_name);
```

**Aggregation Logic:**
```
For each landlord entity name:
  Count all properties they manage
  Sum all violations across properties
  Calculate average violations per property
  Count Class A violations
  Count recent litigation cases
  Count eviction filings (from eviction lab)
```

**How You Use It:**
```
LANDLORD PROFILE:
  ACME Holdings LLC
  Properties: 24
  Total violations: 187
  Avg violations/property: 7.8 (vs. citywide avg: 2.1)
  Class A violations: 12/24 properties have them
  Litigation: 8 cases
  Eviction filings (2 years): 15
  
  IMPLICATION:
  "This is a pattern. Document it in your demand letter."
```

---

### 1.4 Pilot Cities (Launch Phase)

**Phase 1 (Q1 2025 Launch):**
- ✅ NYC (full HPD data)
- ✅ National eviction data (Eviction Lab, all states)
- ✅ HUD voucher + FMR data (all states)

**Phase 2 (Q2 2025):**
- ✅ San Francisco (SF Assessor data)
- ✅ Los Angeles (LA Superior Court data)
- ✅ Chicago (Cook County Recorder)

**Phase 3 (Q3 2025):**
- ✅ Boston, Philadelphia, Washington DC
- ✅ Others by request

---

## Part 2: App Architecture – "Research" Module

### 2.1 Navigation & Components

```
MAIN APP NAVIGATION
├─ [Cases] (primary)
├─ [RESEARCH] (new tab)
└─ [Account]

RESEARCH TAB
├─ 1. Building Lookup
│  ├─ Address search + autocomplete
│  ├─ Results: Violations, complaints, litigation, eviction rates
│  └─ [Add to Case] button
│
├─ 2. Landlord Research
│  ├─ Landlord name search
│  ├─ Results: Properties, aggregate violations, patterns
│  └─ [Add to Case] button
│
├─ 3. Area Context
│  ├─ Show neighborhood eviction rates
│  ├─ Show voucher coverage %
│  ├─ Show avg FMR
│  └─ Show local legal aid / tenant resources
│
└─ 4. Scenario Selector
   ├─ Choose your situation (8 scenarios)
   ├─ Pre-load relevant laws + forms
   └─ [Start Case] button
```

---

### 2.2 Building Lookup Component

**User Flow:**

```
STEP 1: ENTER ADDRESS
┌───────────────────────────┐
│ Address Search             │
│ [123 Main St, NYC 10001]  │
│ [Submit]                  │
└───────────────────────────┘
       ↓ (geocode + lookup)
       
STEP 2: DISPLAY PROFILE
┌─────────────────────────────────────────┐
│ 123 Main St, New York, NY 10001         │
├─────────────────────────────────────────┤
│ 📋 VIOLATIONS (HPD Data)                │
│    Open: 13 | Resolved: 10              │
│    Class A: 2 | Class B: 11 | Class C: 10
│    Most recent: Dec 2024 (Heat/hot water)
│    [See Details]                        │
│                                         │
│ 🐛 COMPLAINTS (311)                     │
│    Last 12 months: 23 complaints        │
│    Heat: 4 | Mice: 3 | Mold: 2         │
│    [See Details]                        │
│                                         │
│ ⚖️  LITIGATION                          │
│    5 tenant lawsuits on record          │
│    Latest: 2024 (habitability claim)    │
│    [See Details]                        │
│                                         │
│ 📊 EVICTION FILINGS                     │
│    12 filings in last 2 years           │
│    Neighborhood avg: 4 per building     │
│    [See Trend]                          │
│                                         │
│ 👤 LANDLORD: ACME Holdings LLC          │
│    Manages: 24 buildings                │
│    [See Landlord Profile]               │
│                                         │
├─────────────────────────────────────────┤
│ [Add Building History to Case]          │
│ [Download as PDF]                       │
│ [Start Case with This Building]         │
└─────────────────────────────────────────┘

STEP 3: DRILL-DOWN (Details Modal)
┌─────────────────────────────────┐
│ Violations Detail               │
├─────────────────────────────────┤
│ Mold/dampness          (4)      │
│  – Opened: Nov 2024             │
│  – Still open                   │
│  – Class B                      │
│                                 │
│ Vermin/pest            (5)      │
│  – All resolved                 │
│  – Latest: Dec 2023             │
│                                 │
│ [Back]                          │
└─────────────────────────────────┘
```

**React Component Spec:**

```typescript
interface BuildingProfile {
  address: string;
  city: string;
  state: string;
  zip: string;
  // Violations
  openViolations: Violation[];
  resolvedViolations: Violation[];
  classACount: number;
  classBCount: number;
  classCCount: number;
  // Complaints
  complaints311: Complaint[];
  // Litigation
  litigation: LitigationCase[];
  // Eviction
  evictionFilings: number;
  localEvictionRate: number;
  // Landlord
  landlordEntity: LandlordProfile;
}

interface Violation {
  id: string;
  type: 'A' | 'B' | 'C';
  description: string;
  dateOpened: Date;
  dateClosed?: Date;
  status: 'Open' | 'Resolved';
  inspector?: string;
  penalty?: number;
}

interface Complaint {
  id: string;
  type: string;  // Heat, Water, etc.
  dateCreated: Date;
  dateResolved?: Date;
  status: 'Open' | 'Resolved';
}

interface LitigationCase {
  caseNumber: string;
  dateFile: Date;
  caseType: string;
  outcome?: string;
}
```

**API Endpoint:**

```
GET /api/research/building?address={address}&city={city}&state={state}

Response:
{
  "status": "success",
  "data": { BuildingProfile }
}
```

---

### 2.3 Landlord Lookup Component

**User Flow:**

```
STEP 1: SEARCH
┌──────────────────────────┐
│ Landlord Name Search     │
│ [ACME Holdings LLC]      │
│ [Submit]                 │
└──────────────────────────┘
       ↓
STEP 2: RESULTS
┌──────────────────────────────────────────┐
│ ACME Holdings LLC                        │
├──────────────────────────────────────────┤
│ Properties Managed: 24                   │
│                                          │
│ 📊 AGGREGATE VIOLATIONS                  │
│    Total: 187                            │
│    Avg/property: 7.8 (vs. 2.1 citywide) │
│    → 3.7x above average                  │
│    Class A: 12 properties have them      │
│                                          │
│ ⚖️  LITIGATION HISTORY                   │
│    8 tenant lawsuits                     │
│    Last case: March 2024                 │
│                                          │
│ 📈 EVICTION FILINGS                      │
│    15 in last 2 years                    │
│    (vs. 4 citywide average)              │
│                                          │
├──────────────────────────────────────────┤
│ [View Properties Managed]                │
│ [Add to Case]                            │
│ [Download Profile]                       │
└──────────────────────────────────────────┘

STEP 3: PROPERTIES LIST
┌──────────────────────────────────────────┐
│ ACME Holdings – 24 Properties            │
├──────────────────────────────────────────┤
│ 123 Main St, NYC       – 13 violations   │
│ 456 Oak Ave, NYC       – 11 violations   │
│ 789 Park Pl, Queens    – 8 violations    │
│ ...                                      │
│                                          │
│ [Select to compare]                     │
└──────────────────────────────────────────┘
```

---

### 2.4 Area Context Component

**Purpose:** Show neighborhood-level data when user enters case

```
USER ENTERS ADDRESS FOR NEW CASE
         ↓
APP GEOCODES + LOOKS UP:
  – Tract ID (2020 census)
  – County + city
         ↓
FETCHES + DISPLAYS:

┌─────────────────────────────────────────┐
│ Area Context                            │
├─────────────────────────────────────────┤
│ Your Neighborhood: Manhattan, Tract 123 │
│                                         │
│ 🏛️  SUBSIDIZED HOUSING                 │
│    Section 8 Coverage: 12% of renters   │
│    (National avg: 7%)                   │
│    Your PHA: NYC Housing Authority      │
│    [Contact PHA] [Learn about Section 8]
│                                         │
│ 💰 FAIR MARKET RENT (HUD)               │
│    1-bedroom: $1,800/month              │
│    2-bedroom: $2,200/month              │
│    3-bedroom: $2,600/month              │
│    [Check your rent]                    │
│                                         │
│ 📊 EVICTION STATISTICS                  │
│    County filing rate: 8.3 per 100      │
│    (National avg: 5.2)                  │
│    Filings last year: 2,400 in county   │
│    [See trend]                          │
│                                         │
│ 🆘 LOCAL RESOURCES                      │
│    – Legal Aid: NYC Legal Aid Society   │
│    – Tenant Hotline: [Phone]            │
│    – Housing Court: [Address]           │
│    – Emergency Shelter: [Link]          │
│                                         │
└─────────────────────────────────────────┘
```

**API Endpoint:**

```
GET /api/research/area-context?lat={lat}&lng={lng}&state={state}

Response:
{
  "tract_id": "12345",
  "voucher_coverage_percent": 12.0,
  "pha_name": "NYC Housing Authority",
  "pha_contact": "...",
  "fmr_1br": 1800,
  "fmr_2br": 2200,
  "fmr_3br": 2600,
  "county_eviction_rate": 8.3,
  "national_eviction_rate": 5.2,
  "county_filings_last_year": 2400,
  "local_legal_aid": {...},
  "local_resources": [...]
}
```

---

## Part 3: Scenario Taxonomy & Legal Bundles

### 3.1 Eight Core Scenarios

Each scenario = **legal issue tags + relevant law + fact patterns + evidence checklist + form templates**

#### **Scenario 1: Habitability & Conditions (Mold, Leaks, Heat)**

**Legal Basis:**
- State habitability standards (warranty of habitability)
- Federal Fair Housing Act (disability accommodations)
- City/state building codes

**Relevant Rules (by state):**
- NY: RSC § 235-a (repair & deduct)
- CA: CA CC § 1941 (implied warranty of habitability)
- MA: MA RT § 105 (conditions constituting breach)

**Fact Patterns:**
- Mold / water damage
- Broken heating (winter)
- No hot water / water shut off
- Broken locks / security issues
- Electrical hazards
- Pest / vermin infestation
- Structural damage / holes in walls

**Evidence Needed:**
- Photos (timestamped, from multiple angles)
- Video walkthrough
- Maintenance requests (written + response)
- Medical records (if health issues)
- Repair estimates (from third parties)
- Witness statements

**Documents Generated:**
- Demand letter (state template)
- Repair request + deadline
- Notice of breach of warranty (if landlord doesn't repair)
- Damages calculation worksheet

**AI Swarm Routing:**
- IntakeAgent: Normalize facts → "mold in bedroom, 3 months, no repairs"
- FactPatternAgent: Map to "habitability violation"
- LawFetcherAgent: Retrieve state statute + local codes
- DamagesAgent: Estimate repair cost + health damages + rent reduction
- DraftingAgent: Generate demand letter
- StrategyAgent: "Negotiate vs. repair-and-deduct vs. break lease"

**Data Context:**
- Building violations history (if applicable)
- Landlord violation pattern
- Local code enforcement response times
- Legal aid contact info

---

#### **Scenario 2: Section 8 / Voucher Problems**

**Legal Basis:**
- Housing Choice Voucher program rules (24 CFR § 982)
- HQS (Housing Quality Standards)
- Fair Housing Act (source-of-income discrimination)
- State anti-retaliation statutes

**Relevant Situations:**
- Landlord refuses to accept voucher (illegal in some states)
- Failed HQS inspection + landlord won't repair
- PHA delays / miscalculates portion
- Landlord retaliation after inspection or complaint
- Landlord harassment for being on voucher

**Evidence Needed:**
- HQS inspection report (copy from PHA)
- Maintenance requests
- Proof of payment (voucher stub + your portion)
- Emails / texts from landlord re: voucher
- PHA correspondence

**Documents Generated:**
- Notice to PHA (failed inspection, landlord won't repair)
- Fair Housing Act demand letter (discrimination)
- Retaliation notice (if applicable)
- Repair request to landlord + deadline

**AI Swarm Routing:**
- IntakeAgent: Normalize → "Landlord failed HQS, won't repair, threatening eviction"
- FactPatternAgent: Map to "HQS violation" + "retaliation" tags
- LawFetcherAgent: Retrieve HQS standards + state fair housing law
- DamagesAgent: Calculate repair cost + damages for retaliation
- DraftingAgent: Generate HQS demand + retaliation notice
- StrategyAgent: "Escalate to PHA + file Fair Housing complaint"

**Data Context:**
- PHA info + contact
- Fair Market Rent for area (is landlord charging above?)
- Eviction history (is landlord filing more than usual?)
- HQS standards checklist (link to official docs)

---

#### **Scenario 3: Security Deposit Theft**

**Legal Basis:**
- State security deposit laws (timelines, itemization, interest)
- Some states allow treble damages + attorney fees

**Relevant Situations:**
- Landlord won't return deposit
- Deductions for normal wear & tear
- Deductions without itemization
- Failure to return within legal timeline

**Evidence Needed:**
- Lease (deposit amount)
- Move-in photos / inspection report
- Move-out photos / inspection report
- Correspondence requesting return
- Landlord response (or lack thereof)
- Repair estimates (if contesting deductions)

**Documents Generated:**
- Demand letter for return (with legal timeline)
- Itemized refutation of deductions
- Notice of intent to sue (if no response)

**AI Swarm Routing:**
- IntakeAgent: Normalize → "$1,500 deposit, landlord claims $300 carpet damage"
- FactPatternAgent: Map to "improper deduction" or "failure to return"
- LawFetcherAgent: Retrieve state deposit law + timeline
- DamagesAgent: Calculate owed amount (principal + interest + treble damages if applicable)
- DraftingAgent: Generate demand letter
- StrategyAgent: "Demand with legal timeline, small claims court if refused"

**Data Context:**
- State-specific deposit law (timeline, interest rate, treble damages clause)
- Small claims court info + filing fee

---

#### **Scenario 4: Illegal Lockout & Self-Help Eviction**

**Legal Basis:**
- State eviction procedures (formal notice + court order required)
- Illegal lockout statutes (immediate violation)
- Trespass laws
- Conversion (wrongful removal of property)

**Relevant Situations:**
- Landlord changed locks / sealed door
- Landlord removed tenant's belongings
- Landlord threw tenant out without court order
- Landlord uses intimidation / violence

**Evidence Needed:**
- Photos of locks / sealed door
- Police report (if called during incident)
- Witness statements
- Video (if available)
- Proof of tenancy (lease, utility bill)
- Inventory of removed property
- Repair receipts / replacement costs

**Documents Generated:**
- Notice of illegal lockout (formal warning)
- Demand for immediate restoration of access
- Damages claim (costs to recover property)
- Notice of intent to sue

**AI Swarm Routing:**
- IntakeAgent: Normalize → "Locked out without notice, belongings removed"
- FactPatternAgent: Map to "illegal lockout" + "conversion"
- LawFetcherAgent: Retrieve state statute + eviction procedures
- DamagesAgent: Calculate damages (replacement + emotional distress)
- DraftingAgent: Generate immediate demand + damages claim
- StrategyAgent: "File police report + pursue civil case"

**Data Context:**
- State eviction procedure (what IS legal notice)
- Police contact + report instructions
- Emergency shelter resources

---

#### **Scenario 5: Retaliation & Harassment**

**Legal Basis:**
- State retaliation statutes (most states protect complaints to code enforcement, rent strikes, union activity)
- Fair Housing Act (protected classes)
- Retaliatory eviction laws
- Constructive eviction doctrine

**Relevant Situations:**
- Eviction filed after complaint to code enforcement
- Eviction filed after 911 call
- Eviction filed after joining tenant union
- Rent increase as punishment for complaint
- Harassment / threats after tenant complaint
- Discrimination (race, family status, disability, etc.)

**Evidence Needed:**
- Timeline of events (complaint → eviction/harassment)
- Proof of original complaint (code enforcement record, 311 number, etc.)
- Eviction notice date
- Emails / texts from landlord (threatening tone)
- Witnesses
- Prior complaints (showing pattern)

**Documents Generated:**
- Retaliation affidavit (for court)
- Anti-retaliation notice to landlord
- Fair Housing Act complaint draft (if discrimination involved)
- Demand for withdrawal of eviction

**AI Swarm Routing:**
- IntakeAgent: Normalize → "Called 311 for heat, got eviction notice 2 days later"
- FactPatternAgent: Map to "retaliatory eviction" or "discrimination"
- LawFetcherAgent: Retrieve state retaliation statute + Fair Housing Act
- DamagesAgent: Calculate damages (relocation costs, emotional distress, treble damages if statutory)
- DraftingAgent: Generate retaliation affidavit + anti-retaliation notice
- StrategyAgent: "File defense in housing court + HUD complaint"

**Data Context:**
- State retaliation statute (what acts are protected)
- Eviction Lab data (is this landlord filing more than average?)
- Code enforcement response timeline (proves original complaint)

---

#### **Scenario 6: Rent Increase Violations**

**Legal Basis:**
- Rent control / stabilization laws (NYC, SF, LA, etc.)
- State notice requirements
- Retaliatory rent increases (protected in many states)

**Relevant Situations:**
- Increase without proper notice
- Increase exceeding legal limit (under rent control)
- Retaliatory increase (after complaint)
- Increase that discriminates (targeting certain tenants)

**Evidence Needed:**
- Current lease
- New lease or increase notice
- Proof of complaint (if retaliatory)
- Landlord communications
- Proof of payment history (showing good standing)

**Documents Generated:**
- Notice of improper increase
- Demand for withdrawal of increase
- Damages calculation (overcharged rent)
- Fair Housing complaint draft (if discriminatory)

**AI Swarm Routing:**
- IntakeAgent: Normalize → "$1,500 → $1,950/month, no notice, 30 days"
- FactPatternAgent: Map to "improper increase" or "retaliatory"
- LawFetcherAgent: Retrieve local rent control rules + notice requirements
- DamagesAgent: Calculate refund owed (overpaid rent)
- DraftingAgent: Generate demand for withdrawal + refund
- StrategyAgent: "Demand payment, escalate to rent board if applicable"

**Data Context:**
- Local rent control rules (is landlord violating?)
- Notice period requirements (state + city)
- Eviction Lab data (landlord history of increases)

---

#### **Scenario 7: Fair Housing & Discrimination**

**Legal Basis:**
- Federal Fair Housing Act (race, color, national origin, religion, sex, family status, disability, source of income)
- State anti-discrimination laws (often broader protection)
- Local ordinances (NYC, SF, LA add source of income + gender identity)

**Relevant Situations:**
- Refused lease / discriminatory questions (race, family, disability)
- Failure to allow reasonable accommodation (disability)
- Harassment based on protected class
- Illegal questions in lease (e.g., country of origin)
- Source-of-income discrimination (Section 8 refusal)
- Sexual harassment by landlord / manager

**Evidence Needed:**
- Emails / texts showing discrimination
- Witness statements (other tenants, friends, staff)
- Lease or communication showing discriminatory terms
- Timeline of events
- Medical records (if disability accommodation claim)
- Proof of voucher or income source (if SOI discrimination)

**Documents Generated:**
- HUD Fair Housing Complaint draft (with full narrative)
- Notice to landlord (demand to cease discrimination)
- Damages claim
- Request for reasonable accommodation (if disability)

**AI Swarm Routing:**
- IntakeAgent: Normalize → "Asked if I was married, didn't ask white applicant, denied lease"
- FactPatternAgent: Map to "discrimination" + protected class tag
- LawFetcherAgent: Retrieve FHA + state anti-discrimination law
- DamagesAgent: Calculate emotional distress + relocation costs + punitive damages
- DraftingAgent: Generate HUD complaint + demand letter
- StrategyAgent: "File HUD complaint + pursue private Fair Housing action"

**Data Context:**
- Protected classes under FHA + state
- HUD complaint process + deadline (1 year)
- Local civil rights enforcement office (NYC, SF, LA, etc.)
- Legal aid (civil rights focus)

---

#### **Scenario 8: Eviction Defense**

**Legal Basis:**
- State eviction procedures (notice requirements)
- Defenses: breach of warranty, illegal lockout, retaliation, discrimination, improper notice
- Right to raise counterclaims (conditions, damages)

**Relevant Situations:**
- Nonpayment eviction (but conditions are uninhabitable, rent reduction owed)
- Holdover / lease violation eviction (but retaliatory)
- End-of-lease nonrenewal (but discriminatory or retaliatory)
- Lease violation eviction (but landlord failed to maintain premises)

**Evidence Needed:**
- All evidence from underlying claim (conditions, complaints, retaliation, discrimination)
- Proof of tenancy
- Lease terms
- Payment history
- Court eviction notice

**Documents Generated:**
- Answer to eviction complaint (filed with court)
- Affidavit detailing defenses
- Counterclaim for damages (habitability, retaliation, etc.)
- Motion to dismiss (if procedural defects)

**AI Swarm Routing:**
- IntakeAgent: Normalize → "Got nonpayment eviction, but heat is broken 3 months, no repairs"
- FactPatternAgent: Map to "eviction" + underlying claims ("habitability", "retaliation")
- LawFetcherAgent: Retrieve eviction procedures + defenses (state-specific)
- DamagesAgent: Calculate rent reduction owed + setoff against rent
- DraftingAgent: Generate answer + counterclaim
- StrategyAgent: "File in housing court, raise defenses, settle vs. trial"

**Data Context:**
- State eviction procedure (notice periods, court process, timelines)
- Housing court info + rules
- Free legal aid (housing court clinic)
- Eviction Lab data (landlord eviction history)

---

### 3.2 Scenario Selection Flow (On-App UX)

```
USER CLICKS "START CASE"
         ↓
SCENARIO SELECTOR
┌─────────────────────────────────────────┐
│ What's Your Situation?                  │
│ (Select one to get started)              │
│                                         │
│ ☐ 🏚️  Mold, leaks, broken heat        │
│ ☐ 🛡️  Section 8 / Voucher problems    │
│ ☐ 💰 Security deposit stolen           │
│ ☐ 🚪 Locked out illegally              │
│ ☐ 🔴 Retaliation / harassment         │
│ ☐ 📈 Illegal rent increase             │
│ ☐ 👨‍👩‍👧‍👦 Discrimination / fair housing    │
│ ☐ ⚖️  Being evicted                    │
│                                         │
│ Or [Tell us what happened]              │
│ (free-text for custom issue)            │
│                                         │
│ [Next]                                  │
└─────────────────────────────────────────┘
         ↓
INTAKE WIZARD (Scenario-Specific Questions)
- Questions tailored to selected scenario
- Pre-load relevant laws + templates
- Suggest evidence to gather
- Build case step-by-step
         ↓
CASE CREATED
- AI organizes facts
- Generates relevant docs
- Flags legal issues
- Calculates damages
- Suggests strategy
```

---

## Part 4: Landing Page Integration

### 4.1 "Building & Landlord Research" Section (On Homepage)

**Location:** Below features, above pricing

```
┌────────────────────────────────────────────────────────────────┐
│ 🔍 Building & Landlord Research                               │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│ Know your landlord. Know your building.                       │
│ Use open data to strengthen your case.                        │
│                                                                │
│ ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐ │
│ │ 📋 VIOLATIONS    │  │ 🐛 COMPLAINTS    │  │ ⚖️  LITIGATION
│ ├──────────────────┤  ├──────────────────┤  ├──────────────┤ │
│ │ Code violations, │  │ 311 complaints,  │  │ Tenant       │ │
│ │ classes A/B/C,   │  │ types, history   │  │ lawsuits,    │ │
│ │ dates, landlord  │  │ of each          │  │ outcomes     │ │
│ │ track record     │  │                  │  │              │ │
│ └──────────────────┘  └──────────────────┘  └──────────────┘ │
│                                                                │
│ ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐ │
│ │ 📊 EVICTION DATA │  │ 💰 FAIR MARKET   │  │ 🏛️  VOUCHER  │ │
│ ├──────────────────┤  ├──────────────────┤  ├──────────────┤ │
│ │ Eviction filing  │  │ HUD rent         │  │ Section 8    │ │
│ │ rates, trends,   │  │ standards by     │  │ coverage by  │ │
│ │ neighborhood     │  │ ZIP code,        │  │ tract,       │ │
│ │ context          │  │ bedrooms         │  │ PHA info     │ │
│ └──────────────────┘  └──────────────────┘  └──────────────┘ │
│                                                                │
│ [DEMO: Enter your address →]                                 │
│                                                                │
│ "See what we can find about your building in 10 seconds"    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

### 4.2 Interactive Demo (On Landing Page)

**Purpose:** Show power of research module without requiring sign-up

```
DEMO SEARCH
┌──────────────────────────────────────────────┐
│ 🔍 See Your Building History (In Real-Time) │
├──────────────────────────────────────────────┤
│                                              │
│ [123 Main St, New York, NY 10001]           │
│ [Search Now]                                │
│                                              │
└──────────────────────────────────────────────┘
         ↓ (shows sample result)
┌──────────────────────────────────────────────┐
│ 123 Main St Results                          │
│                                              │
│ 23 violations (13 open)                      │
│ 67 complaints (heat, mice, mold)            │
│ 5 tenant lawsuits                            │
│ Landlord: ACME Holdings (3.7x avg violations)
│                                              │
│ [Sign up to see full details]                │
└──────────────────────────────────────────────┘
```

---

## Part 5: Implementation Roadmap

### Phase 1: MVP (Weeks 1–2)

- [ ] Ingest HUD voucher + FMR data (national)
- [ ] Ingest Eviction Lab data (national)
- [ ] Create Building Lookup component (skeleton)
- [ ] Create Area Context component
- [ ] Integrate into intake wizard

**Data:**
- ✅ HUD ArcGIS API (vouchers)
- ✅ HUD USER download (FMR)
- ✅ Eviction Lab CSV (national)

**App:**
- ✅ /api/research/building (stub)
- ✅ /api/research/area-context
- ✅ React components (building lookup, area context)

**Status:** Ready by end of Week 2

---

### Phase 2: NYC Pilot (Weeks 3–4)

- [ ] Ingest NYC HPD violations data (daily API)
- [ ] Ingest NYC 311 complaints data
- [ ] Build landlord aggregation logic
- [ ] Create landlord profile component

**Data:**
- ✅ NYC HPD API (violations)
- ✅ NYC 311 API (complaints)
- ✅ Manual litigation scrape (weekly)

**App:**
- ✅ /api/research/building (NYC full)
- ✅ /api/research/landlord
- ✅ Landlord profile component

**Status:** Ready by end of Week 4

---

### Phase 3: Scenario Taxonomy (Week 5)

- [ ] Define all 8 scenarios (as above)
- [ ] Create scenario selector UI
- [ ] Wire scenario → intake wizard flow
- [ ] Create scenario-specific templates

---

### Phase 4: Additional Cities (Weeks 6–8)

- [ ] SF: Assessor data
- [ ] LA: Superior Court data
- [ ] Chicago: Recorder office data

---

## Part 6: Data Schema & Queries

**See Part 1 above for full schemas**

Key tables:
- `building_violations`
- `building_complaints`
- `building_litigation`
- `landlord_profile`
- `hud_fair_market_rents`
- `hud_subsidized_households`
- `eviction_lab_data`
- `pha_directory`

---

## Part 7: Cost & Sustainability

| Data Source | Cost | Update Frequency |
|---|---|---|
| HUD ArcGIS API | Free | Quarterly |
| HUD USER | Free | Annually |
| Eviction Lab | Free | Monthly |
| NYC HPD API | Free | Daily |
| NYC 311 API | Free | Daily |
| SF Assessor | Free | Monthly |
| LA Superior Court | Free (PACER) | Weekly |
| **Total** | **$0** | — |

---

## Part 8: Privacy & Legal Considerations

### Public Data Only

All data sources are **publicly available**, no private data collection. Users uploading private evidence is separate and encrypted.

### Data Attribution

- Attribute all external data to sources (HUD, Eviction Lab, NYC, etc.)
- Add disclaimers: "This data is aggregate and may have lags"
- Link to original sources for verification

### Aggregation & Landlord Names

- When aggregating violations by landlord, use official entity name (from property records)
- Redact tenant names if displayed
- Consider GDPR / CCPA compliance for EU / CA users

---

## Next Steps

1. **Validate data sources** (confirm APIs / download processes)
2. **Build MVP** (Phases 1–2, 2 weeks)
3. **Pilot with 10 users** (Week 3–4)
4. **Iterate based on feedback**
5. **Scale to additional cities** (Phase 4)

---

