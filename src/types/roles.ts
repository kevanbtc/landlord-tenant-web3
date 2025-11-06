// ============================================================================
// PHASE 1: USER ROLES & SECURITY - TypeScript Types
// ============================================================================

/**
 * Enum for user roles in the system
 */
export enum UserRole {
  TENANT = 'tenant',
  LAWYER = 'lawyer',
  PARALEGAL = 'paralegal',
  ADMIN = 'admin',
  VIEWER = 'viewer',
}

/**
 * User role record from database
 */
export interface UserRoleRecord {
  id: string;
  user_id: string;
  role: UserRole;
  assigned_by?: string;
  assigned_at: string;
  created_at: string;
  updated_at: string;
}

/**
 * Role permission definition
 */
export interface RolePermission {
  id: string;
  role: UserRole;
  resource: string;
  action: string;
  created_at: string;
}

/**
 * User with role information
 */
export interface UserWithRoles {
  id: string;
  email: string;
  primary_role: UserRole;
  roles: UserRole[];
  created_at: string;
  updated_at: string;
}

/**
 * Audit log entry
 */
export interface AuditLogEntry {
  id: string;
  user_id: string;
  action: string;
  resource: string;
  resource_id?: string;
  old_data?: Record<string, any>;
  new_data?: Record<string, any>;
  created_at: string;
}

/**
 * Result of a role operation
 */
export interface RoleOperationResult {
  success: boolean;
  message: string;
}

/**
 * Permissions map for a role
 */
export interface RolePermissions {
  [resource: string]: string[];
}

/**
 * Role capabilities by resource and action
 */
export const ROLE_CAPABILITIES: Record<UserRole, RolePermissions> = {
  [UserRole.TENANT]: {
    cases: ['read_own', 'create', 'update_own'],
    documents: ['read_own', 'upload_own'],
    evidence: ['read_own', 'create_own'],
    ai_chatbot: ['use', 'memory_access'],
    research_library: ['read'],
    timeline: ['read_own', 'create_own'],
    user_settings: ['read_own', 'update_own'],
    notifications: ['read_own', 'create_own'],
  },
  [UserRole.LAWYER]: {
    cases: ['read_all', 'read_own', 'create', 'update_all', 'update_own', 'delete_own'],
    documents: ['read_all', 'read_own', 'upload_all', 'upload_own', 'delete_own'],
    evidence: ['read_all', 'read_own', 'create_all', 'create_own'],
    ai_chatbot: ['use', 'memory_access'],
    ai_swarm: ['use', 'view_all_tasks'],
    research_library: ['read', 'write'],
    timeline: ['read_all', 'read_own', 'create_all', 'create_own'],
    playbooks: ['read_all', 'create'],
    draft_documents: ['use'],
    settlement_tools: ['use'],
  },
  [UserRole.PARALEGAL]: {
    cases: ['read_all', 'read_own', 'create', 'update_all', 'update_own'],
    documents: ['read_all', 'read_own', 'upload_all', 'upload_own'],
    evidence: ['read_all', 'read_own', 'create_all', 'create_own'],
    ai_chatbot: ['use', 'memory_access'],
    research_library: ['read'],
    timeline: ['read_all', 'read_own', 'create_all', 'create_own'],
    playbooks: ['read_all'],
    draft_documents: ['use'],
  },
  [UserRole.ADMIN]: {
    cases: ['read_all', 'create', 'update_all', 'delete_all'],
    documents: ['read_all', 'upload_all', 'delete_all'],
    evidence: ['read_all', 'create_all', 'delete_all'],
    user_management: ['read_all', 'update_all', 'grant_roles', 'revoke_roles'],
    ai_chatbot: ['use', 'memory_access', 'view_all_conversations'],
    ai_swarm: ['use', 'view_all_tasks', 'manage_workflows'],
    research_library: ['read', 'write', 'manage'],
    timeline: ['read_all', 'create_all', 'delete_all'],
    playbooks: ['read_all', 'create', 'manage'],
    settings: ['read_all', 'update_all'],
    compliance: ['view_all', 'manage'],
    audit_logs: ['view'],
    system_settings: ['manage'],
  },
  [UserRole.VIEWER]: {
    cases: ['read_all'],
    documents: ['read_all'],
    evidence: ['read_all'],
    timeline: ['read_all'],
    playbooks: ['read_all'],
    research_library: ['read'],
  },
};

/**
 * Check if a role has permission for a resource/action
 */
export function canUserAccess(
  role: UserRole,
  resource: string,
  action: string
): boolean {
  const permissions = ROLE_CAPABILITIES[role];
  if (!permissions) return false;
  
  const resourcePerms = permissions[resource];
  return resourcePerms ? resourcePerms.includes(action) : false;
}

/**
 * Check if a role is higher than another (for permission hierarchy)
 */
export function isRoleHigherThan(role: UserRole, compareToRole: UserRole): boolean {
  const hierarchy: Record<UserRole, number> = {
    [UserRole.VIEWER]: 1,
    [UserRole.TENANT]: 2,
    [UserRole.PARALEGAL]: 3,
    [UserRole.LAWYER]: 4,
    [UserRole.ADMIN]: 5,
  };
  
  return (hierarchy[role] || 0) > (hierarchy[compareToRole] || 0);
}

/**
 * Get role display name
 */
export function getRoleDisplayName(role: UserRole): string {
  const names: Record<UserRole, string> = {
    [UserRole.TENANT]: 'Tenant',
    [UserRole.LAWYER]: 'Lawyer',
    [UserRole.PARALEGAL]: 'Paralegal',
    [UserRole.ADMIN]: 'Administrator',
    [UserRole.VIEWER]: 'Viewer',
  };
  
  return names[role] || role;
}

/**
 * Get role description
 */
export function getRoleDescription(role: UserRole): string {
  const descriptions: Record<UserRole, string> = {
    [UserRole.TENANT]: 'Can view and manage their own cases',
    [UserRole.LAWYER]: 'Can manage all cases and use advanced tools',
    [UserRole.PARALEGAL]: 'Can assist with cases but cannot make final decisions',
    [UserRole.ADMIN]: 'Full system access and user management',
    [UserRole.VIEWER]: 'Read-only access to all information',
  };
  
  return descriptions[role] || 'User role';
}
