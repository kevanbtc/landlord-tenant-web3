-- ============================================================================
-- PHASE 4: LEGAL COMPLIANCE FRAMEWORK
-- Jurisdiction rules, compliance checks, and regulatory requirements
-- ============================================================================

-- 1. Create supported_jurisdictions table
-- ============================================================================
CREATE TABLE IF NOT EXISTS supported_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Jurisdiction info
  code VARCHAR(10) NOT NULL UNIQUE,  -- 'US_CA', 'US_NY', 'EU_UK', etc.
  name VARCHAR(255) NOT NULL,
  region VARCHAR(100),  -- 'USA', 'EU', 'CA', etc.
  country_code VARCHAR(2),
  
  -- Service availability
  is_available BOOLEAN DEFAULT TRUE,
  launch_date TIMESTAMP WITH TIME ZONE,
  sunset_date TIMESTAMP WITH TIME ZONE,
  
  -- Contact info
  contact_email VARCHAR(255),
  support_phone VARCHAR(20),
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_supported_jurisdictions_code ON supported_jurisdictions(code);
CREATE INDEX idx_supported_jurisdictions_is_available ON supported_jurisdictions(is_available);

-- 2. Create jurisdiction_compliance_rules table
-- ============================================================================
CREATE TABLE IF NOT EXISTS jurisdiction_compliance_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction_id UUID NOT NULL REFERENCES supported_jurisdictions(id) ON DELETE CASCADE,
  
  -- Rule metadata
  rule_type VARCHAR(100) NOT NULL,  -- 'data_retention', 'privacy', 'attorney_relationship', etc.
  category VARCHAR(100),
  
  -- Rule details
  rule_name VARCHAR(255) NOT NULL,
  description TEXT,
  regulation_reference VARCHAR(255),  -- e.g., 'GDPR Article 5'
  
  -- Requirements
  requirement_text TEXT NOT NULL,
  is_mandatory BOOLEAN DEFAULT TRUE,
  
  -- Implementation
  implementation_notes TEXT,
  exemptions JSONB,  -- Array of exemption conditions
  
  -- Dates
  effective_date TIMESTAMP WITH TIME ZONE,
  expiration_date TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_jurisdiction_compliance_rules_jurisdiction_id ON jurisdiction_compliance_rules(jurisdiction_id);
CREATE INDEX idx_jurisdiction_compliance_rules_rule_type ON jurisdiction_compliance_rules(rule_type);

-- 3. Create user_jurisdiction_verification table
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_jurisdiction_verification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Jurisdiction
  jurisdiction_code VARCHAR(10) NOT NULL,
  
  -- Verification methods
  verification_method VARCHAR(100),  -- 'ip_address', 'self_reported', 'document_upload'
  ip_address INET,
  city VARCHAR(100),
  state_province VARCHAR(100),
  country VARCHAR(100),
  
  -- Status
  is_verified BOOLEAN DEFAULT FALSE,
  verification_timestamp TIMESTAMP WITH TIME ZONE,
  
  -- Compliance agreements
  terms_of_service_accepted BOOLEAN DEFAULT FALSE,
  privacy_policy_accepted BOOLEAN DEFAULT FALSE,
  disclaimers_acknowledged BOOLEAN DEFAULT FALSE,
  ai_consent_given BOOLEAN DEFAULT FALSE,
  
  -- Dates
  verified_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_jurisdiction UNIQUE(user_id, jurisdiction_code)
);

CREATE INDEX idx_user_jurisdiction_verification_user_id ON user_jurisdiction_verification(user_id);
CREATE INDEX idx_user_jurisdiction_verification_jurisdiction_code ON user_jurisdiction_verification(jurisdiction_code);
CREATE INDEX idx_user_jurisdiction_verification_is_verified ON user_jurisdiction_verification(is_verified);

-- 4. Create compliance_audit_log table
-- ============================================================================
CREATE TABLE IF NOT EXISTS compliance_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Audit details
  action VARCHAR(255) NOT NULL,
  jurisdiction_code VARCHAR(10),
  resource_type VARCHAR(100),
  resource_id UUID,
  
  -- Compliance status
  compliance_status VARCHAR(50),  -- 'compliant', 'non_compliant', 'warning'
  details JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_compliance_audit_log_user_id ON compliance_audit_log(user_id);
CREATE INDEX idx_compliance_audit_log_jurisdiction_code ON compliance_audit_log(jurisdiction_code);
CREATE INDEX idx_compliance_audit_log_created_at ON compliance_audit_log(created_at);

-- 5. Create attorney_referral_directory table
-- ============================================================================
CREATE TABLE IF NOT EXISTS attorney_referral_directory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Attorney info
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(20),
  website VARCHAR(255),
  
  -- Practice areas
  jurisdictions JSONB NOT NULL,  -- Array of jurisdiction codes
  practice_areas JSONB NOT NULL,  -- Array of practice areas
  
  -- Qualifications
  bar_number VARCHAR(100),
  state_bar_verification_url VARCHAR(500),
  years_experience INT,
  
  -- Rating & reviews
  average_rating FLOAT,
  review_count INT DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_attorney_referral_directory_jurisdictions ON attorney_referral_directory USING GIN (jurisdictions);
CREATE INDEX idx_attorney_referral_directory_practice_areas ON attorney_referral_directory USING GIN (practice_areas);

-- 6. Insert supported jurisdictions
-- ============================================================================
INSERT INTO supported_jurisdictions (code, name, region, country_code, is_available)
VALUES
  ('US_CA', 'California', 'USA', 'US', TRUE),
  ('US_NY', 'New York', 'USA', 'US', TRUE),
  ('US_TX', 'Texas', 'USA', 'US', TRUE),
  ('US_FL', 'Florida', 'USA', 'US', TRUE),
  ('US_IL', 'Illinois', 'USA', 'US', TRUE),
  ('US_WA', 'Washington', 'USA', 'US', TRUE),
  ('EU_UK', 'United Kingdom', 'EU', 'GB', TRUE),
  ('EU_DE', 'Germany', 'EU', 'DE', FALSE),
  ('EU_FR', 'France', 'EU', 'FR', FALSE),
  ('CA_ON', 'Ontario', 'Canada', 'CA', FALSE)
ON CONFLICT (code) DO NOTHING;

-- 7. Insert compliance rules
-- ============================================================================
INSERT INTO jurisdiction_compliance_rules (
  jurisdiction_id,
  rule_type,
  category,
  rule_name,
  description,
  regulation_reference,
  requirement_text,
  is_mandatory
)
SELECT
  id,
  'ai_disclaimer',
  'Legal',
  'AI System Disclosure',
  'Users must be informed they are communicating with an AI system',
  'State Bar Regulation',
  'System must prominently display that responses are from AI, not a licensed attorney',
  TRUE
FROM supported_jurisdictions WHERE code = 'US_CA'
UNION ALL
SELECT
  id,
  'attorney_privilege',
  'Legal',
  'No Attorney-Client Privilege',
  'AI communications do not create attorney-client privilege',
  'Legal Ethics Opinion',
  'Must clearly state: This system does not create an attorney-client relationship',
  TRUE
FROM supported_jurisdictions WHERE code = 'US_CA'
UNION ALL
SELECT
  id,
  'data_retention',
  'Privacy',
  'Data Retention Limits',
  'California: 2555 days (7 years) for legal holds, then deletion',
  'California Records Retention Act',
  'User data must be deleted after 7 years unless legal hold is active',
  TRUE
FROM supported_jurisdictions WHERE code = 'US_CA'
UNION ALL
SELECT
  id,
  'privacy',
  'Privacy',
  'CCPA Compliance',
  'California Consumer Privacy Act: Users can request data deletion',
  'CCPA Section 1798.105',
  'Provide user data export and deletion capabilities',
  TRUE
FROM supported_jurisdictions WHERE code = 'US_CA'
ON CONFLICT DO NOTHING;

-- 8. Enable RLS on compliance tables
-- ============================================================================
ALTER TABLE supported_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE jurisdiction_compliance_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_jurisdiction_verification ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE attorney_referral_directory ENABLE ROW LEVEL SECURITY;

-- 9. RLS Policies
-- ============================================================================
-- Everyone can read jurisdictions
CREATE POLICY "Everyone can read jurisdictions" ON supported_jurisdictions
  FOR SELECT USING (TRUE);

-- Everyone can read compliance rules
CREATE POLICY "Everyone can read rules" ON jurisdiction_compliance_rules
  FOR SELECT USING (TRUE);

-- Users can read own verification
CREATE POLICY "Users can read own verification" ON user_jurisdiction_verification
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Users can update own verification
CREATE POLICY "Users can update own verification" ON user_jurisdiction_verification
  FOR UPDATE USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Admins can view audit logs
CREATE POLICY "Admins can view audit logs" ON compliance_audit_log
  FOR SELECT USING (has_role(auth.uid(), 'admin'));

-- Everyone can read attorney directory
CREATE POLICY "Everyone can read directory" ON attorney_referral_directory
  FOR SELECT USING (TRUE);

-- 10. Helper function: get_user_jurisdiction
-- ============================================================================
CREATE OR REPLACE FUNCTION get_user_jurisdiction(user_id UUID)
RETURNS TABLE(
  jurisdiction_code VARCHAR,
  is_verified BOOLEAN,
  has_accepted_terms BOOLEAN,
  has_accepted_privacy BOOLEAN,
  disclaimers_acknowledged BOOLEAN,
  ai_consent_given BOOLEAN
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    user_jurisdiction_verification.jurisdiction_code,
    user_jurisdiction_verification.is_verified,
    user_jurisdiction_verification.terms_of_service_accepted,
    user_jurisdiction_verification.privacy_policy_accepted,
    user_jurisdiction_verification.disclaimers_acknowledged,
    user_jurisdiction_verification.ai_consent_given
  FROM user_jurisdiction_verification
  WHERE user_jurisdiction_verification.user_id = $1
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Helper function: check_jurisdiction_compliance
-- ============================================================================
CREATE OR REPLACE FUNCTION check_jurisdiction_compliance(
  user_id UUID,
  jurisdiction_code VARCHAR,
  resource_type VARCHAR DEFAULT 'ai_chatbot'
)
RETURNS TABLE(
  is_compliant BOOLEAN,
  jurisdiction_available BOOLEAN,
  missing_agreements JSONB,
  required_disclaimers JSONB,
  message TEXT
) AS $$
DECLARE
  v_jurisdiction_available BOOLEAN;
  v_verification_complete BOOLEAN;
  v_missing_agreements JSONB := '[]'::jsonb;
  v_required_disclaimers JSONB := '[]'::jsonb;
  v_message TEXT := '';
BEGIN
  -- Check if jurisdiction is available
  SELECT is_available INTO v_jurisdiction_available
  FROM supported_jurisdictions
  WHERE code = jurisdiction_code;

  IF v_jurisdiction_available IS NULL OR NOT v_jurisdiction_available THEN
    RETURN QUERY SELECT FALSE, FALSE, '[]'::jsonb, '[]'::jsonb, 'Service not available in this jurisdiction'::TEXT;
    RETURN;
  END IF;

  -- Check user verification
  SELECT
    is_verified,
    terms_of_service_accepted,
    privacy_policy_accepted,
    disclaimers_acknowledged,
    ai_consent_given
  INTO
    v_verification_complete,
    (SELECT extract(terms_of_service_accepted) FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2),
    (SELECT extract(privacy_policy_accepted) FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2),
    (SELECT extract(disclaimers_acknowledged) FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2),
    (SELECT extract(ai_consent_given) FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2)
  FROM user_jurisdiction_verification
  WHERE user_jurisdiction_verification.user_id = $1
  AND user_jurisdiction_verification.jurisdiction_code = jurisdiction_code;

  -- Build missing agreements list
  IF NOT COALESCE((SELECT terms_of_service_accepted FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2), FALSE) THEN
    v_missing_agreements := jsonb_insert(v_missing_agreements, '{0}', '"terms_of_service"');
  END IF;

  IF NOT COALESCE((SELECT privacy_policy_accepted FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2), FALSE) THEN
    v_missing_agreements := jsonb_insert(v_missing_agreements, '{1}', '"privacy_policy"');
  END IF;

  IF NOT COALESCE((SELECT ai_consent_given FROM user_jurisdiction_verification WHERE user_id = $1 AND jurisdiction_code = $2), FALSE) THEN
    v_missing_agreements := jsonb_insert(v_missing_agreements, '{2}', '"ai_consent"');
  END IF;

  -- Get required disclaimers for jurisdiction
  SELECT jsonb_agg(rule_name)
  INTO v_required_disclaimers
  FROM jurisdiction_compliance_rules
  JOIN supported_jurisdictions ON supported_jurisdictions.id = jurisdiction_compliance_rules.jurisdiction_id
  WHERE supported_jurisdictions.code = jurisdiction_code
  AND rule_type = 'ai_disclaimer'
  AND is_mandatory = TRUE;

  v_message := 'Jurisdiction check: ' || jurisdiction_code ||
               ' | Available: ' || COALESCE(v_jurisdiction_available::text, 'false') ||
               ' | Agreements pending: ' || (jsonb_array_length(v_missing_agreements))::text;

  RETURN QUERY SELECT
    v_jurisdiction_available AND jsonb_array_length(v_missing_agreements) = 0,
    v_jurisdiction_available,
    v_missing_agreements,
    COALESCE(v_required_disclaimers, '[]'::jsonb),
    v_message;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Helper function: log_compliance_action
-- ============================================================================
CREATE OR REPLACE FUNCTION log_compliance_action(
  user_id UUID,
  action VARCHAR,
  jurisdiction_code VARCHAR,
  resource_type VARCHAR,
  resource_id UUID DEFAULT NULL,
  details JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID AS $$
DECLARE
  v_log_id UUID;
BEGIN
  INSERT INTO compliance_audit_log (
    user_id,
    action,
    jurisdiction_code,
    resource_type,
    resource_id,
    details
  ) VALUES (
    user_id,
    action,
    jurisdiction_code,
    resource_type,
    resource_id,
    details
  )
  RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. Grant function permissions
-- ============================================================================
GRANT EXECUTE ON FUNCTION get_user_jurisdiction TO authenticated;
GRANT EXECUTE ON FUNCTION check_jurisdiction_compliance TO authenticated;
GRANT EXECUTE ON FUNCTION log_compliance_action TO authenticated;

-- ============================================================================
-- END PHASE 4 MIGRATION
-- ============================================================================
-- Status: Legal Compliance Framework complete
-- Next: Phase 5 - Integration & Polish
-- ============================================================================
