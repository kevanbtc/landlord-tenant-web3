-- ============================================================================
-- PHASE 1: USER ROLES & SECURITY INFRASTRUCTURE
-- Creates comprehensive role-based access control system
-- ============================================================================

-- 1. Create app_role ENUM type
-- ============================================================================
CREATE TYPE app_role AS ENUM ('tenant', 'lawyer', 'paralegal', 'admin', 'viewer');

-- 2. Create user_roles table
-- ============================================================================
CREATE TABLE user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'tenant',
  assigned_by UUID REFERENCES auth.users(id),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_user_role UNIQUE(user_id, role)
);

-- 3. Create role permissions table
-- ============================================================================
CREATE TABLE role_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role app_role NOT NULL,
  resource VARCHAR NOT NULL,
  action VARCHAR NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  CONSTRAINT unique_role_permission UNIQUE(role, resource, action)
);

-- 4. Add role column to users table if it doesn't exist
-- ============================================================================
ALTER TABLE users
ADD COLUMN IF NOT EXISTS primary_role app_role DEFAULT 'tenant';

-- 5. Create security definer function: has_role()
-- ============================================================================
CREATE OR REPLACE FUNCTION has_role(user_id UUID, required_role app_role)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_roles.user_id = $1
    AND user_roles.role = $2
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 6. Create security definer function: get_user_roles()
-- ============================================================================
CREATE OR REPLACE FUNCTION get_user_roles(user_id UUID)
RETURNS SETOF app_role AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT role FROM user_roles WHERE user_roles.user_id = $1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 7. Create security definer function: grant_role()
-- Admin only - grant roles to users
-- ============================================================================
CREATE OR REPLACE FUNCTION grant_role(
  target_user_id UUID,
  target_role app_role,
  granter_id UUID
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
BEGIN
  -- Check if granter is admin
  IF NOT has_role(granter_id, 'admin') THEN
    RETURN QUERY SELECT FALSE, 'Only admins can grant roles'::TEXT;
    RETURN;
  END IF;
  
  -- Insert role
  INSERT INTO user_roles(user_id, role, assigned_by)
  VALUES(target_user_id, target_role, granter_id)
  ON CONFLICT (user_id, role) DO NOTHING;
  
  -- Update primary_role if first role
  IF NOT EXISTS (SELECT 1 FROM user_roles WHERE user_id = target_user_id) THEN
    UPDATE users SET primary_role = target_role WHERE id = target_user_id;
  END IF;
  
  RETURN QUERY SELECT TRUE, format('Role %s granted to user %s', target_role, target_user_id)::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 8. Create security definer function: revoke_role()
-- Admin only
-- ============================================================================
CREATE OR REPLACE FUNCTION revoke_role(
  target_user_id UUID,
  target_role app_role,
  revoker_id UUID
)
RETURNS TABLE(success BOOLEAN, message TEXT) AS $$
BEGIN
  -- Check if revoker is admin
  IF NOT has_role(revoker_id, 'admin') THEN
    RETURN QUERY SELECT FALSE, 'Only admins can revoke roles'::TEXT;
    RETURN;
  END IF;
  
  -- Delete role
  DELETE FROM user_roles
  WHERE user_id = target_user_id AND role = target_role;
  
  RETURN QUERY SELECT TRUE, format('Role %s revoked from user %s', target_role, target_user_id)::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. Insert default role permissions
-- ============================================================================
INSERT INTO role_permissions (role, resource, action) VALUES
-- TENANT permissions
('tenant', 'cases', 'read_own'),
('tenant', 'cases', 'create'),
('tenant', 'cases', 'update_own'),
('tenant', 'documents', 'read_own'),
('tenant', 'documents', 'upload_own'),
('tenant', 'evidence', 'read_own'),
('tenant', 'evidence', 'create_own'),
('tenant', 'ai_chatbot', 'use'),
('tenant', 'ai_chatbot', 'memory_access'),
('tenant', 'research_library', 'read'),
('tenant', 'timeline', 'read_own'),
('tenant', 'timeline', 'create_own'),
('tenant', 'user_settings', 'read_own'),
('tenant', 'user_settings', 'update_own'),
('tenant', 'notifications', 'read_own'),
('tenant', 'notifications', 'create_own'),

-- LAWYER permissions (everything tenant has + more)
('lawyer', 'cases', 'read_all'),
('lawyer', 'cases', 'read_own'),
('lawyer', 'cases', 'create'),
('lawyer', 'cases', 'update_all'),
('lawyer', 'cases', 'update_own'),
('lawyer', 'cases', 'delete_own'),
('lawyer', 'documents', 'read_all'),
('lawyer', 'documents', 'read_own'),
('lawyer', 'documents', 'upload_all'),
('lawyer', 'documents', 'upload_own'),
('lawyer', 'documents', 'delete_own'),
('lawyer', 'evidence', 'read_all'),
('lawyer', 'evidence', 'read_own'),
('lawyer', 'evidence', 'create_all'),
('lawyer', 'evidence', 'create_own'),
('lawyer', 'ai_chatbot', 'use'),
('lawyer', 'ai_chatbot', 'memory_access'),
('lawyer', 'ai_swarm', 'use'),
('lawyer', 'ai_swarm', 'view_all_tasks'),
('lawyer', 'research_library', 'read'),
('lawyer', 'research_library', 'write'),
('lawyer', 'timeline', 'read_all'),
('lawyer', 'timeline', 'read_own'),
('lawyer', 'timeline', 'create_all'),
('lawyer', 'timeline', 'create_own'),
('lawyer', 'playbooks', 'read_all'),
('lawyer', 'playbooks', 'create'),
('lawyer', 'draft_documents', 'use'),
('lawyer', 'settlement_tools', 'use'),

-- PARALEGAL permissions (subset of lawyer)
('paralegal', 'cases', 'read_all'),
('paralegal', 'cases', 'read_own'),
('paralegal', 'cases', 'create'),
('paralegal', 'cases', 'update_all'),
('paralegal', 'cases', 'update_own'),
('paralegal', 'documents', 'read_all'),
('paralegal', 'documents', 'read_own'),
('paralegal', 'documents', 'upload_all'),
('paralegal', 'documents', 'upload_own'),
('paralegal', 'evidence', 'read_all'),
('paralegal', 'evidence', 'read_own'),
('paralegal', 'evidence', 'create_all'),
('paralegal', 'evidence', 'create_own'),
('paralegal', 'ai_chatbot', 'use'),
('paralegal', 'ai_chatbot', 'memory_access'),
('paralegal', 'research_library', 'read'),
('paralegal', 'timeline', 'read_all'),
('paralegal', 'timeline', 'read_own'),
('paralegal', 'timeline', 'create_all'),
('paralegal', 'timeline', 'create_own'),
('paralegal', 'playbooks', 'read_all'),
('paralegal', 'draft_documents', 'use'),

-- ADMIN permissions (everything)
('admin', 'cases', 'read_all'),
('admin', 'cases', 'create'),
('admin', 'cases', 'update_all'),
('admin', 'cases', 'delete_all'),
('admin', 'documents', 'read_all'),
('admin', 'documents', 'upload_all'),
('admin', 'documents', 'delete_all'),
('admin', 'evidence', 'read_all'),
('admin', 'evidence', 'create_all'),
('admin', 'evidence', 'delete_all'),
('admin', 'user_management', 'read_all'),
('admin', 'user_management', 'update_all'),
('admin', 'user_management', 'grant_roles'),
('admin', 'user_management', 'revoke_roles'),
('admin', 'ai_chatbot', 'use'),
('admin', 'ai_chatbot', 'memory_access'),
('admin', 'ai_chatbot', 'view_all_conversations'),
('admin', 'ai_swarm', 'use'),
('admin', 'ai_swarm', 'view_all_tasks'),
('admin', 'ai_swarm', 'manage_workflows'),
('admin', 'research_library', 'read'),
('admin', 'research_library', 'write'),
('admin', 'research_library', 'manage'),
('admin', 'timeline', 'read_all'),
('admin', 'timeline', 'create_all'),
('admin', 'timeline', 'delete_all'),
('admin', 'playbooks', 'read_all'),
('admin', 'playbooks', 'create'),
('admin', 'playbooks', 'manage'),
('admin', 'settings', 'read_all'),
('admin', 'settings', 'update_all'),
('admin', 'compliance', 'view_all'),
('admin', 'compliance', 'manage'),
('admin', 'audit_logs', 'view'),
('admin', 'system_settings', 'manage'),

-- VIEWER permissions (read-only)
('viewer', 'cases', 'read_all'),
('viewer', 'documents', 'read_all'),
('viewer', 'evidence', 'read_all'),
('viewer', 'timeline', 'read_all'),
('viewer', 'playbooks', 'read_all'),
('viewer', 'research_library', 'read');

-- 10. Create indexes for performance
-- ============================================================================
CREATE INDEX idx_user_roles_user_id ON user_roles(user_id);
CREATE INDEX idx_user_roles_role ON user_roles(role);
CREATE INDEX idx_role_permissions_role ON role_permissions(role);

-- 11. Enable RLS on user_roles table
-- ============================================================================
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Users can read their own roles
CREATE POLICY "Users can read own roles" ON user_roles
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- Admins can manage all roles
CREATE POLICY "Admins can manage roles" ON user_roles
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- 12. Enable RLS on role_permissions table
-- ============================================================================
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;

-- Everyone can read role permissions
CREATE POLICY "Everyone can read role permissions" ON role_permissions
  FOR SELECT USING (TRUE);

-- Admins can manage role permissions
CREATE POLICY "Admins can manage role permissions" ON role_permissions
  FOR ALL USING (has_role(auth.uid(), 'admin'));

-- 13. Add RLS policies to existing tables based on roles
-- ============================================================================

-- Update cases table RLS
CREATE POLICY "Tenants can read own cases" ON cases
  FOR SELECT USING (
    tenant_id = auth.uid() 
    OR has_role(auth.uid(), 'lawyer') 
    OR has_role(auth.uid(), 'paralegal')
    OR has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Tenants can create cases" ON cases
  FOR INSERT WITH CHECK (tenant_id = auth.uid());

CREATE POLICY "Tenants can update own cases" ON cases
  FOR UPDATE USING (
    tenant_id = auth.uid()
    OR has_role(auth.uid(), 'lawyer')
    OR has_role(auth.uid(), 'admin')
  );

-- Update documents table RLS
CREATE POLICY "Users can read documents for their cases" ON documents
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM cases 
      WHERE cases.id = documents.case_id
      AND (cases.tenant_id = auth.uid() 
           OR has_role(auth.uid(), 'lawyer')
           OR has_role(auth.uid(), 'paralegal')
           OR has_role(auth.uid(), 'admin'))
    )
  );

CREATE POLICY "Authorized users can upload documents" ON documents
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM cases 
      WHERE cases.id = documents.case_id
      AND (cases.tenant_id = auth.uid() 
           OR has_role(auth.uid(), 'lawyer')
           OR has_role(auth.uid(), 'paralegal')
           OR has_role(auth.uid(), 'admin'))
    )
  );

-- 14. Create audit logging function
-- ============================================================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  action VARCHAR NOT NULL,
  resource VARCHAR NOT NULL,
  resource_id UUID,
  old_data JSONB,
  new_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own audit logs" ON audit_logs
  FOR SELECT USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));

-- 15. Create audit logging function
-- ============================================================================
CREATE OR REPLACE FUNCTION log_audit_action(
  user_id UUID,
  action VARCHAR,
  resource VARCHAR,
  resource_id UUID,
  old_data JSONB DEFAULT NULL,
  new_data JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  audit_id UUID;
BEGIN
  INSERT INTO audit_logs (user_id, action, resource, resource_id, old_data, new_data)
  VALUES (user_id, action, resource, resource_id, old_data, new_data)
  RETURNING id INTO audit_id;
  
  RETURN audit_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 16. Grant appropriate permissions to authenticated users
-- ============================================================================
GRANT EXECUTE ON FUNCTION has_role TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_roles TO authenticated;
GRANT EXECUTE ON FUNCTION grant_role TO authenticated;
GRANT EXECUTE ON FUNCTION revoke_role TO authenticated;
GRANT EXECUTE ON FUNCTION log_audit_action TO authenticated;

-- 17. Create function to sync user role on signup
-- ============================================================================
CREATE OR REPLACE FUNCTION create_user_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  -- Create user record if not exists
  INSERT INTO users (id, email, primary_role)
  VALUES (NEW.id, NEW.email, 'tenant')
  ON CONFLICT (id) DO NOTHING;
  
  -- Assign tenant role
  INSERT INTO user_roles (user_id, role)
  VALUES (NEW.id, 'tenant')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION create_user_on_signup();

-- ============================================================================
-- END PHASE 1 MIGRATION
-- ============================================================================
-- Status: User roles infrastructure complete
-- Next: Phase 2 - AI Chatbot with Persistent Memory
-- ============================================================================
