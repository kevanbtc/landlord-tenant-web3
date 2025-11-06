-- ============================================================================
-- PHASE 2: AI CHATBOT WITH PERSISTENT MEMORY
-- Database tables for conversation management and context storage
-- ============================================================================

-- 1. Create ai_conversations table
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_domain_id UUID REFERENCES tenant_domains(id) ON DELETE SET NULL,
  case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
  title VARCHAR(255),
  summary TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  is_archived BOOLEAN DEFAULT FALSE,
  metadata JSONB DEFAULT '{}',
  
  CONSTRAINT conversation_context CHECK (tenant_domain_id IS NOT NULL OR case_id IS NOT NULL)
);

CREATE INDEX idx_ai_conversations_user_id ON ai_conversations(user_id);
CREATE INDEX idx_ai_conversations_tenant_domain_id ON ai_conversations(tenant_domain_id);
CREATE INDEX idx_ai_conversations_case_id ON ai_conversations(case_id);
CREATE INDEX idx_ai_conversations_created_at ON ai_conversations(created_at);
CREATE INDEX idx_ai_conversations_is_archived ON ai_conversations(is_archived);

-- 2. Create ai_messages table
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  role VARCHAR(50) NOT NULL,  -- 'user', 'assistant', 'system'
  content TEXT NOT NULL,
  agent_type VARCHAR(100),    -- e.g., 'intake_bot', 'research_bot', etc.
  embedding vector(1536),     -- OpenAI embeddings for semantic search
  metadata JSONB DEFAULT '{}',
  tokens_used INT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_messages_conversation_id ON ai_messages(conversation_id);
CREATE INDEX idx_ai_messages_role ON ai_messages(role);
CREATE INDEX idx_ai_messages_created_at ON ai_messages(created_at);
CREATE INDEX idx_ai_messages_embedding ON ai_messages USING ivfflat (embedding vector_cosine_ops);

-- 3. Create user_ai_context table
-- ============================================================================
CREATE TABLE IF NOT EXISTS user_ai_context (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tenant_domain_id UUID REFERENCES tenant_domains(id) ON DELETE SET NULL,
  
  -- Context data
  preferred_communication_style VARCHAR(100),
  case_summary TEXT,
  key_dates JSONB,              -- Important dates related to user
  key_facts JSONB,              -- Important facts extracted from conversations
  preferences JSONB,            -- User preferences for AI
  
  -- Memory management
  last_summarized_at TIMESTAMP WITH TIME ZONE,
  summary_token_count INT,
  total_conversations INT DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_domain_context UNIQUE(user_id, tenant_domain_id)
);

CREATE INDEX idx_user_ai_context_user_id ON user_ai_context(user_id);
CREATE INDEX idx_user_ai_context_tenant_domain_id ON user_ai_context(tenant_domain_id);

-- 4. Create ai_context_extractions table
-- ============================================================================
CREATE TABLE IF NOT EXISTS ai_context_extractions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES ai_conversations(id) ON DELETE CASCADE,
  message_id UUID NOT NULL REFERENCES ai_messages(id) ON DELETE CASCADE,
  
  extraction_type VARCHAR(100),  -- 'date', 'entity', 'issue', 'fact', etc.
  value TEXT NOT NULL,
  confidence FLOAT,              -- 0-1 confidence score
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ai_context_extractions_conversation_id ON ai_context_extractions(conversation_id);
CREATE INDEX idx_ai_context_extractions_extraction_type ON ai_context_extractions(extraction_type);

-- 5. Enable RLS on chatbot tables
-- ============================================================================
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_ai_context ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_context_extractions ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies for ai_conversations
-- ============================================================================
-- Users can read their own conversations
CREATE POLICY "Users can read own conversations" ON ai_conversations
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM tenant_domains
      WHERE tenant_domains.id = ai_conversations.tenant_domain_id
      AND tenant_domains.owner_id = auth.uid()
    )
    OR has_role(auth.uid(), 'admin')
  );

-- Users can create conversations
CREATE POLICY "Users can create conversations" ON ai_conversations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own conversations
CREATE POLICY "Users can update own conversations" ON ai_conversations
  FOR UPDATE USING (
    auth.uid() = user_id
    OR has_role(auth.uid(), 'admin')
  );

-- 7. RLS Policies for ai_messages
-- ============================================================================
-- Users can read messages from their conversations
CREATE POLICY "Users can read own messages" ON ai_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM ai_conversations
      WHERE ai_conversations.id = ai_messages.conversation_id
      AND (ai_conversations.user_id = auth.uid() OR has_role(auth.uid(), 'admin'))
    )
  );

-- System can insert messages
CREATE POLICY "Messages can be created" ON ai_messages
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM ai_conversations
      WHERE ai_conversations.id = ai_messages.conversation_id
      AND (ai_conversations.user_id = auth.uid() OR has_role(auth.uid(), 'admin'))
    )
  );

-- 8. RLS Policies for user_ai_context
-- ============================================================================
-- Users can read their own context
CREATE POLICY "Users can read own context" ON user_ai_context
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- System can update context
CREATE POLICY "Users can update own context" ON user_ai_context
  FOR UPDATE USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- 9. Helper function: get_conversation_summary
-- ============================================================================
CREATE OR REPLACE FUNCTION get_conversation_summary(conversation_id UUID)
RETURNS TABLE(
  conversation_id UUID,
  message_count INT,
  latest_message_at TIMESTAMP WITH TIME ZONE,
  has_files BOOLEAN,
  estimated_tokens INT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    $1 as conversation_id,
    COUNT(*)::INT as message_count,
    MAX(ai_messages.created_at) as latest_message_at,
    CASE WHEN COUNT(*) FILTER (WHERE ai_messages.metadata->>'file_url' IS NOT NULL) > 0 THEN TRUE ELSE FALSE END as has_files,
    SUM(COALESCE(ai_messages.tokens_used, 0))::INT as estimated_tokens
  FROM ai_messages
  WHERE ai_messages.conversation_id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 10. Helper function: get_recent_context
-- Returns recent messages and extracted context for AI
-- ============================================================================
CREATE OR REPLACE FUNCTION get_recent_context(
  conversation_id UUID,
  max_messages INT DEFAULT 20
)
RETURNS TABLE(
  message_id UUID,
  role VARCHAR,
  content TEXT,
  agent_type VARCHAR,
  created_at TIMESTAMP WITH TIME ZONE,
  context_extractions JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    ai_messages.id,
    ai_messages.role,
    ai_messages.content,
    ai_messages.agent_type,
    ai_messages.created_at,
    COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'type', ace.extraction_type,
          'value', ace.value,
          'confidence', ace.confidence
        )
      ) FILTER (WHERE ace.id IS NOT NULL),
      '[]'::jsonb
    ) as context_extractions
  FROM ai_messages
  LEFT JOIN ai_context_extractions ace ON ai_messages.id = ace.message_id
  WHERE ai_messages.conversation_id = $1
  GROUP BY ai_messages.id, ai_messages.role, ai_messages.content, ai_messages.agent_type, ai_messages.created_at
  ORDER BY ai_messages.created_at DESC
  LIMIT $2;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 11. Helper function: get_user_context_for_ai
-- Gets all relevant context for a user to inject into AI prompts
-- ============================================================================
CREATE OR REPLACE FUNCTION get_user_context_for_ai(
  user_id UUID,
  tenant_domain_id UUID
)
RETURNS TABLE(
  case_count INT,
  recent_cases JSONB,
  extracted_facts JSONB,
  key_dates JSONB,
  conversation_history JSONB,
  preferences JSONB
) AS $$
DECLARE
  v_case_count INT;
  v_recent_cases JSONB;
  v_extracted_facts JSONB;
  v_key_dates JSONB;
  v_conversation_history JSONB;
  v_preferences JSONB;
BEGIN
  -- Count cases
  SELECT COUNT(*) INTO v_case_count
  FROM cases
  WHERE cases.tenant_id = $1;
  
  -- Get recent cases
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', cases.id,
      'title', cases.title,
      'case_type', cases.case_type,
      'status', cases.status,
      'created_at', cases.created_at
    )
  ) INTO v_recent_cases
  FROM cases
  WHERE cases.tenant_id = $1
  ORDER BY cases.created_at DESC
  LIMIT 5;
  
  -- Get extracted facts
  SELECT COALESCE(key_facts, '{}'::jsonb) INTO v_extracted_facts
  FROM user_ai_context
  WHERE user_ai_context.user_id = $1 AND user_ai_context.tenant_domain_id = $2;
  
  -- Get key dates
  SELECT COALESCE(key_dates, '{}'::jsonb) INTO v_key_dates
  FROM user_ai_context
  WHERE user_ai_context.user_id = $1 AND user_ai_context.tenant_domain_id = $2;
  
  -- Get recent conversation history (last 10 messages)
  SELECT jsonb_agg(
    jsonb_build_object(
      'role', ai_messages.role,
      'content', LEFT(ai_messages.content, 200),
      'created_at', ai_messages.created_at
    )
  ) INTO v_conversation_history
  FROM ai_messages
  JOIN ai_conversations ON ai_messages.conversation_id = ai_conversations.id
  WHERE ai_conversations.user_id = $1
  AND ai_conversations.tenant_domain_id = $2
  ORDER BY ai_messages.created_at DESC
  LIMIT 10;
  
  -- Get preferences
  SELECT COALESCE(preferences, '{}'::jsonb) INTO v_preferences
  FROM user_ai_context
  WHERE user_ai_context.user_id = $1 AND user_ai_context.tenant_domain_id = $2;
  
  RETURN QUERY SELECT v_case_count, v_recent_cases, v_extracted_facts, v_key_dates, v_conversation_history, v_preferences;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 12. Grant function permissions
-- ============================================================================
GRANT EXECUTE ON FUNCTION get_conversation_summary TO authenticated;
GRANT EXECUTE ON FUNCTION get_recent_context TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_context_for_ai TO authenticated;

-- ============================================================================
-- END PHASE 2 MIGRATION
-- ============================================================================
-- Status: AI Chatbot database tables and functions complete
-- Next: Phase 3 - AI Swarm Orchestration
-- ============================================================================
