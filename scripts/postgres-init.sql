-- Legal AI Database Initialization Script

-- Create UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create schemas
CREATE SCHEMA IF NOT EXISTS legal;
CREATE SCHEMA IF NOT EXISTS research;
CREATE SCHEMA IF NOT EXISTS agents;
CREATE SCHEMA IF NOT EXISTS blockchain;

-- ============================================
-- LEGAL SCHEMA - Core Case Management
-- ============================================

CREATE TABLE IF NOT EXISTS legal.cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_number VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    jurisdiction VARCHAR(50) NOT NULL,
    practice_area VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'INTAKE',
    priority VARCHAR(20) DEFAULT 'NORMAL',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    assigned_to UUID,
    client_id UUID,
    opposing_counsel VARCHAR(255),
    judge_name VARCHAR(255),
    court_name VARCHAR(255),
    case_value DECIMAL(15, 2),
    expected_settlement_value DECIMAL(15, 2),
    metadata JSONB DEFAULT '{}'::jsonb,
    INDEX idx_jurisdiction (jurisdiction),
    INDEX idx_practice_area (practice_area),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

CREATE TABLE IF NOT EXISTS legal.evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    evidence_type VARCHAR(100) NOT NULL,
    description TEXT,
    file_path VARCHAR(500),
    file_hash VARCHAR(64),
    relevance_score FLOAT,
    legal_theory_id UUID,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS legal.timeline_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    event_date DATE NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    description TEXT,
    impact_score FLOAT,
    supporting_evidence UUID[] DEFAULT ARRAY[]::UUID[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_case_id (case_id),
    INDEX idx_event_date (event_date)
);

CREATE TABLE IF NOT EXISTS legal.legal_theories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    theory_name VARCHAR(255) NOT NULL,
    description TEXT,
    applicable_statute VARCHAR(255),
    supporting_cases TEXT[],
    strength_score FLOAT,
    confidence_level FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS legal.defenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    defense_type VARCHAR(100) NOT NULL,
    description TEXT,
    predicted_probability FLOAT,
    rebuttal TEXT,
    supporting_cases TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- RESEARCH SCHEMA - Legal Research & Documents
-- ============================================

CREATE TABLE IF NOT EXISTS research.statutes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    statute_id VARCHAR(100) NOT NULL UNIQUE,
    jurisdiction VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    code VARCHAR(50) NOT NULL,
    section VARCHAR(50),
    full_text TEXT NOT NULL,
    summary TEXT,
    last_updated DATE,
    embedding VECTOR(384),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_jurisdiction (jurisdiction),
    INDEX idx_code (code)
);

CREATE TABLE IF NOT EXISTS research.case_law (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_name VARCHAR(500) NOT NULL UNIQUE,
    citation VARCHAR(100) NOT NULL UNIQUE,
    year INT,
    court VARCHAR(255),
    jurisdiction VARCHAR(50),
    full_text TEXT NOT NULL,
    summary TEXT,
    holding TEXT,
    key_facts TEXT,
    legal_principles TEXT[],
    embedding VECTOR(384),
    citations_to UUID[] DEFAULT ARRAY[]::UUID[],
    cited_by UUID[] DEFAULT ARRAY[]::UUID[],
    relevance_score FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_citation (citation),
    INDEX idx_jurisdiction (jurisdiction)
);

CREATE TABLE IF NOT EXISTS research.regulations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    regulation_id VARCHAR(100) NOT NULL UNIQUE,
    jurisdiction VARCHAR(50) NOT NULL,
    title VARCHAR(500) NOT NULL,
    code VARCHAR(50) NOT NULL,
    full_text TEXT NOT NULL,
    summary TEXT,
    effective_date DATE,
    embedding VECTOR(384),
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_jurisdiction (jurisdiction)
);

CREATE TABLE IF NOT EXISTS research.research_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    research_query TEXT NOT NULL,
    applicable_statutes UUID[] DEFAULT ARRAY[]::UUID[],
    supporting_cases UUID[] DEFAULT ARRAY[]::UUID[],
    opposing_cases UUID[] DEFAULT ARRAY[]::UUID[],
    legal_principles TEXT[],
    research_confidence FLOAT,
    research_completeness FLOAT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_case_id (case_id)
);

-- ============================================
-- AGENTS SCHEMA - AI Agent Tracking
-- ============================================

CREATE TABLE IF NOT EXISTS agents.agent_executions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    agent_type VARCHAR(100) NOT NULL,
    agent_name VARCHAR(255) NOT NULL,
    input_data JSONB,
    output_data JSONB,
    execution_status VARCHAR(50),
    error_message TEXT,
    execution_time_ms INT,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_case_id (case_id),
    INDEX idx_agent_type (agent_type),
    INDEX idx_status (execution_status)
);

CREATE TABLE IF NOT EXISTS agents.playbooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    playbook_version INT DEFAULT 1,
    legal_theories TEXT[],
    strategies_by_phase JSONB,
    predicted_defenses JSONB,
    settlement_strategy JSONB,
    trial_strategy JSONB,
    probability_of_win FLOAT,
    expected_case_value DECIMAL(15, 2),
    expected_value DECIMAL(15, 2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    INDEX idx_case_id (case_id)
);

-- ============================================
-- ML SCHEMA - Machine Learning Models & Predictions
-- ============================================

CREATE TABLE IF NOT EXISTS research.ml_predictions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    prediction_type VARCHAR(100) NOT NULL,
    predicted_value FLOAT,
    confidence_score FLOAT,
    low_estimate FLOAT,
    high_estimate FLOAT,
    model_version VARCHAR(50),
    feature_values JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_case_id (case_id),
    INDEX idx_prediction_type (prediction_type)
);

-- ============================================
-- BLOCKCHAIN SCHEMA - Web3 Integration
-- ============================================

CREATE TABLE IF NOT EXISTS blockchain.case_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    case_id UUID NOT NULL REFERENCES legal.cases(id) ON DELETE CASCADE,
    transaction_hash VARCHAR(255) NOT NULL UNIQUE,
    block_number INT,
    contract_address VARCHAR(255),
    network VARCHAR(50),
    registration_status VARCHAR(50),
    timestamp TIMESTAMP,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_case_id (case_id),
    INDEX idx_network (network)
);

-- ============================================
-- AUDIT & MONITORING
-- ============================================

CREATE TABLE IF NOT EXISTS legal.audit_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    actor_id UUID,
    changes JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_entity (entity_type, entity_id),
    INDEX idx_created_at (created_at)
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_evidence_case_id ON legal.evidence(case_id);
CREATE INDEX IF NOT EXISTS idx_timeline_case_id ON legal.timeline_events(case_id);
CREATE INDEX IF NOT EXISTS idx_theories_case_id ON legal.legal_theories(case_id);
CREATE INDEX IF NOT EXISTS idx_defenses_case_id ON legal.defenses(case_id);
CREATE INDEX IF NOT EXISTS idx_case_law_courts ON research.case_law(court);
CREATE INDEX IF NOT EXISTS idx_playbook_case_id ON agents.playbooks(case_id);

-- ============================================
-- GRANTS & PERMISSIONS
-- ============================================

GRANT ALL PRIVILEGES ON SCHEMA legal TO legal_user;
GRANT ALL PRIVILEGES ON SCHEMA research TO legal_user;
GRANT ALL PRIVILEGES ON SCHEMA agents TO legal_user;
GRANT ALL PRIVILEGES ON SCHEMA blockchain TO legal_user;

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA legal TO legal_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA research TO legal_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA agents TO legal_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA blockchain TO legal_user;

GRANT USAGE, CREATE ON SCHEMA legal TO legal_user;
GRANT USAGE, CREATE ON SCHEMA research TO legal_user;
GRANT USAGE, CREATE ON SCHEMA agents TO legal_user;
GRANT USAGE, CREATE ON SCHEMA blockchain TO legal_user;

-- Create audit function
CREATE OR REPLACE FUNCTION update_audit_log()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO legal.audit_log (entity_type, entity_id, action, changes)
  VALUES (TG_TABLE_NAME, NEW.id, TG_OP, row_to_json(NEW));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Audit triggers
CREATE TRIGGER audit_cases AFTER INSERT OR UPDATE ON legal.cases
FOR EACH ROW EXECUTE FUNCTION update_audit_log();

CREATE TRIGGER audit_playbooks AFTER INSERT OR UPDATE ON agents.playbooks
FOR EACH ROW EXECUTE FUNCTION update_audit_log();

COMMIT;
