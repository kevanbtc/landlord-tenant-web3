-- ============================================================================
-- PHASE 3: AI SWARM ORCHESTRATION
-- Database tables for multi-agent coordination and task management
-- ============================================================================

-- 1. Create ai_swarm_tasks table
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_swarm_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Task metadata
  task_type VARCHAR(100) NOT NULL,  -- 'full_case_analysis', 'evidence_analysis', etc.
  status VARCHAR(50) DEFAULT 'pending',  -- pending, in_progress, completed, failed
  
  -- Workflow
  workflow_id VARCHAR(255),  -- e.g., 'workflow_full_case_analysis_v1'
  current_agent VARCHAR(100),
  agents_completed JSONB DEFAULT '[]',
  agents_remaining JSONB DEFAULT '[]',
  
  -- Results
  result JSONB,
  intermediate_results JSONB DEFAULT '{}',
  error_message TEXT,
  
  -- Timing
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  estimated_completion TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_swarm_tasks_case_id ON ai_swarm_tasks(case_id);
CREATE INDEX idx_ai_swarm_tasks_user_id ON ai_swarm_tasks(user_id);
CREATE INDEX idx_ai_swarm_tasks_status ON ai_swarm_tasks(status);
CREATE INDEX idx_ai_swarm_tasks_task_type ON ai_swarm_tasks(task_type);
CREATE INDEX idx_ai_swarm_tasks_created_at ON ai_swarm_tasks(created_at);

-- 2. Create ai_agent_communications table
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_agent_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES ai_swarm_tasks(id) ON DELETE CASCADE,
  
  -- Agent information
  from_agent VARCHAR(100) NOT NULL,
  to_agent VARCHAR(100),
  
  -- Communication
  message_type VARCHAR(100) NOT NULL,  -- 'request', 'response', 'context_update'
  content TEXT NOT NULL,
  data JSONB,
  
  -- Sequence
  sequence_number INT,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_agent_communications_task_id ON ai_agent_communications(task_id);
CREATE INDEX idx_ai_agent_communications_from_agent ON ai_agent_communications(from_agent);
CREATE INDEX idx_ai_agent_communications_to_agent ON ai_agent_communications(to_agent);
CREATE INDEX idx_ai_agent_communications_message_type ON ai_agent_communications(message_type);

-- 3. Create swarm_workflows table
-- ============================================================================
CREATE TABLE IF NOT EXISTS swarm_workflows (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  
  -- Workflow definition
  agents JSONB NOT NULL,  -- Array of {agent: string, depends_on: array, config: object}
  sequence_type VARCHAR(50),  -- 'sequential', 'parallel'
  
  -- Configuration
  timeout_minutes INT DEFAULT 30,
  max_retries INT DEFAULT 3,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_swarm_workflows_name ON swarm_workflows(name);

-- 4. Insert predefined workflows
-- ============================================================================
INSERT INTO swarm_workflows (id, name, description, agents, sequence_type, timeout_minutes)
VALUES (
  'workflow_full_case_analysis_v1',
  'Full Case Analysis',
  'Comprehensive analysis: intake → timeline → legal research → strategy → documents',
  '[
    {
      "agent": "intake_bot",
      "depends_on": [],
      "config": {"priority": 1}
    },
    {
      "agent": "timeline_bot",
      "depends_on": ["intake_bot"],
      "config": {"priority": 2}
    },
    {
      "agent": "law_mapping_bot",
      "depends_on": ["intake_bot"],
      "config": {"priority": 2}
    },
    {
      "agent": "research_bot",
      "depends_on": ["law_mapping_bot"],
      "config": {"priority": 3}
    },
    {
      "agent": "damages_bot",
      "depends_on": ["research_bot"],
      "config": {"priority": 4}
    },
    {
      "agent": "drafting_bot",
      "depends_on": ["damages_bot", "timeline_bot"],
      "config": {"priority": 5}
    },
    {
      "agent": "defense_sim_bot",
      "depends_on": ["drafting_bot"],
      "config": {"priority": 6}
    },
    {
      "agent": "rebuttal_bot",
      "depends_on": ["defense_sim_bot"],
      "config": {"priority": 7}
    }
  ]'::jsonb,
  'sequential',
  60
) ON CONFLICT (id) DO NOTHING;

INSERT INTO swarm_workflows (id, name, description, agents, sequence_type, timeout_minutes)
VALUES (
  'workflow_evidence_analysis_v1',
  'Evidence Analysis',
  'Analyze evidence: upload → blockchain verify → legal mapping → brief generation',
  '[
    {
      "agent": "evidence_intake_bot",
      "depends_on": [],
      "config": {"priority": 1}
    },
    {
      "agent": "blockchain_verify_bot",
      "depends_on": ["evidence_intake_bot"],
      "config": {"priority": 2}
    },
    {
      "agent": "law_mapping_bot",
      "depends_on": ["blockchain_verify_bot"],
      "config": {"priority": 3}
    },
    {
      "agent": "drafting_bot",
      "depends_on": ["law_mapping_bot"],
      "config": {"priority": 4}
    }
  ]'::jsonb,
  'sequential',
  30
) ON CONFLICT (id) DO NOTHING;

INSERT INTO swarm_workflows (id, name, description, agents, sequence_type, timeout_minutes)
VALUES (
  'workflow_landlord_check_v1',
  'Landlord Check',
  'Reputation check: email alerts → legal violations → trend analysis',
  '[
    {
      "agent": "reputation_check_bot",
      "depends_on": [],
      "config": {"priority": 1}
    },
    {
      "agent": "legal_violations_bot",
      "depends_on": ["reputation_check_bot"],
      "config": {"priority": 2}
    },
    {
      "agent": "trend_analysis_bot",
      "depends_on": ["legal_violations_bot"],
      "config": {"priority": 3}
    }
  ]'::jsonb,
  'sequential',
  20
) ON CONFLICT (id) DO NOTHING;

-- 5. Enable RLS on swarm tables
-- ============================================================================
ALTER TABLE ai_swarm_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_agent_communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE swarm_workflows ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for ai_swarm_tasks
-- ============================================================================
-- Users can view their own tasks
CREATE POLICY "Users can view own tasks" ON ai_swarm_tasks
  FOR SELECT USING (
    auth.uid() = user_id
    OR has_role(auth.uid(), 'lawyer')
    OR has_role(auth.uid(), 'admin')
  );

-- Users can create tasks for their cases
CREATE POLICY "Users can create tasks" ON ai_swarm_tasks
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- 7. RLS Policies for ai_agent_communications
-- ============================================================================
-- Users can view communications from their tasks
CREATE POLICY "Users can view communications" ON ai_agent_communications
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM ai_swarm_tasks
      WHERE ai_swarm_tasks.id = ai_agent_communications.task_id
      AND (ai_swarm_tasks.user_id = auth.uid() OR has_role(auth.uid(), 'admin'))
    )
  );

-- 8. RLS Policies for swarm_workflows
-- ============================================================================
-- Everyone can view workflows
CREATE POLICY "Everyone can view workflows" ON swarm_workflows
  FOR SELECT USING (TRUE);

-- 9. Helper function: create_swarm_task
-- ============================================================================
CREATE OR REPLACE FUNCTION create_swarm_task(
  case_id UUID,
  user_id UUID,
  task_type VARCHAR,
  workflow_id VARCHAR,
  metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS TABLE(
  task_id UUID,
  status VARCHAR,
  message VARCHAR
) AS $$
DECLARE
  v_task_id UUID;
  v_agents JSONB;
BEGIN
  -- Get workflow
  SELECT agents INTO v_agents FROM swarm_workflows WHERE id = workflow_id;
  
  IF v_agents IS NULL THEN
    RETURN QUERY SELECT NULL::UUID, 'error'::VARCHAR, 'Workflow not found'::VARCHAR;
    RETURN;
  END IF;
  
  -- Create task
  INSERT INTO ai_swarm_tasks (
    case_id,
    user_id,
    task_type,
    workflow_id,
    agents_remaining,
    started_at,
    metadata
  ) VALUES (
    case_id,
    user_id,
    task_type,
    workflow_id,
    v_agents,
    NOW(),
    metadata
  )
  RETURNING ai_swarm_tasks.id INTO v_task_id;
  
  RETURN QUERY SELECT v_task_id, 'pending'::VARCHAR, 'Task created'::VARCHAR;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Helper function: update_task_status
-- ============================================================================
CREATE OR REPLACE FUNCTION update_task_status(
  task_id UUID,
  new_status VARCHAR,
  current_agent VARCHAR,
  result JSONB DEFAULT NULL,
  error_msg VARCHAR DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  UPDATE ai_swarm_tasks
  SET
    status = new_status,
    current_agent = current_agent,
    result = COALESCE(result, result),
    error_message = error_msg,
    updated_at = NOW(),
    completed_at = CASE WHEN new_status = 'completed' THEN NOW() ELSE completed_at END
  WHERE id = task_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Helper function: log_agent_communication
-- ============================================================================
CREATE OR REPLACE FUNCTION log_agent_communication(
  task_id UUID,
  from_agent VARCHAR,
  to_agent VARCHAR,
  message_type VARCHAR,
  content TEXT,
  data JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_seq INT;
  v_comm_id UUID;
BEGIN
  -- Get next sequence number
  SELECT COALESCE(MAX(sequence_number), 0) + 1 INTO v_seq
  FROM ai_agent_communications
  WHERE ai_agent_communications.task_id = $1;
  
  -- Insert communication
  INSERT INTO ai_agent_communications (
    task_id,
    from_agent,
    to_agent,
    message_type,
    content,
    data,
    sequence_number
  ) VALUES (
    task_id,
    from_agent,
    to_agent,
    message_type,
    content,
    data,
    v_seq
  )
  RETURNING id INTO v_comm_id;
  
  RETURN v_comm_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Helper function: get_swarm_task_status
-- ============================================================================
CREATE OR REPLACE FUNCTION get_swarm_task_status(task_id UUID)
RETURNS TABLE(
  id UUID,
  task_type VARCHAR,
  status VARCHAR,
  current_agent VARCHAR,
  agents_completed JSONB,
  agents_remaining JSONB,
  progress_percent INT,
  messages_count INT,
  created_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ai_swarm_tasks.id,
    ai_swarm_tasks.task_type,
    ai_swarm_tasks.status,
    ai_swarm_tasks.current_agent,
    ai_swarm_tasks.agents_completed,
    ai_swarm_tasks.agents_remaining,
    CASE
      WHEN jsonb_array_length(ai_swarm_tasks.agents_completed) + jsonb_array_length(ai_swarm_tasks.agents_remaining) = 0 THEN 0
      ELSE (jsonb_array_length(ai_swarm_tasks.agents_completed) * 100) / (jsonb_array_length(ai_swarm_tasks.agents_completed) + jsonb_array_length(ai_swarm_tasks.agents_remaining))
    END::INT as progress_percent,
    (SELECT COUNT(*) FROM ai_agent_communications WHERE ai_agent_communications.task_id = ai_swarm_tasks.id)::INT as messages_count,
    ai_swarm_tasks.created_at,
    ai_swarm_tasks.completed_at
  FROM ai_swarm_tasks
  WHERE ai_swarm_tasks.id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 13. Grant function permissions
-- ============================================================================
GRANT EXECUTE ON FUNCTION create_swarm_task TO authenticated;
GRANT EXECUTE ON FUNCTION update_task_status TO authenticated;
GRANT EXECUTE ON FUNCTION log_agent_communication TO authenticated;
GRANT EXECUTE ON FUNCTION get_swarm_task_status TO authenticated;

-- ============================================================================
-- END PHASE 3 MIGRATION
-- ============================================================================
-- Status: AI Swarm Orchestration database tables complete
-- Next: Phase 4 - Legal Compliance Framework
-- ============================================================================
