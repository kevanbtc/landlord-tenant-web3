// ============================================================================
// PHASE 1: USER ROLES - React Components
// ============================================================================

import React, { useState } from 'react';
import { useRole, useIsAdmin } from '../../contexts/RoleContext';
import { UserRole, getRoleDisplayName, getRoleDescription } from '../../types/roles';
import { Loader, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

// ============================================================================
// RoleBadge Component
// ============================================================================

interface RoleBadgeProps {
  role: UserRole;
  size?: 'sm' | 'md' | 'lg';
  showDescription?: boolean;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  size = 'md',
  showDescription = false,
}) => {
  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  };

  const roleColors: Record<UserRole, string> = {
    [UserRole.ADMIN]: 'bg-red-100 text-red-800 border-red-300',
    [UserRole.LAWYER]: 'bg-blue-100 text-blue-800 border-blue-300',
    [UserRole.PARALEGAL]: 'bg-purple-100 text-purple-800 border-purple-300',
    [UserRole.TENANT]: 'bg-green-100 text-green-800 border-green-300',
    [UserRole.VIEWER]: 'bg-gray-100 text-gray-800 border-gray-300',
  };

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`
          inline-flex items-center font-semibold rounded-full border
          ${sizeClasses[size]}
          ${roleColors[role]}
        `}
      >
        {getRoleDisplayName(role)}
      </span>
      {showDescription && (
        <p className="text-xs text-gray-600">{getRoleDescription(role)}</p>
      )}
    </div>
  );
};

// ============================================================================
// UserRolesDisplay Component
// ============================================================================

interface UserRolesDisplayProps {
  userId: string;
  email: string;
  roles: UserRole[];
  primaryRole: UserRole;
}

export const UserRolesDisplay: React.FC<UserRolesDisplayProps> = ({
  userId,
  email,
  roles,
  primaryRole,
}) => {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <div className="space-y-3">
        <div>
          <h3 className="font-semibold text-gray-900">{email}</h3>
          <p className="text-sm text-gray-500">{userId}</p>
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Primary Role</p>
          <RoleBadge role={primaryRole} size="sm" />
        </div>

        {roles.length > 1 && (
          <div>
            <p className="text-sm font-medium text-gray-700 mb-2">Additional Roles</p>
            <div className="flex flex-wrap gap-2">
              {roles
                .filter((r) => r !== primaryRole)
                .map((role) => (
                  <RoleBadge key={role} role={role} size="sm" />
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// RoleGrantForm Component (Admin only)
// ============================================================================

interface RoleGrantFormProps {
  userId: string;
  currentRoles: UserRole[];
  onGrantRole: (role: UserRole) => Promise<void>;
  onRevokeRole: (role: UserRole) => Promise<void>;
}

export const RoleGrantForm: React.FC<RoleGrantFormProps> = ({
  userId,
  currentRoles,
  onGrantRole,
  onRevokeRole,
}) => {
  const isAdmin = useIsAdmin();
  const [loading, setLoading] = useState<UserRole | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  if (!isAdmin) {
    return null;
  }

  const allRoles = Object.values(UserRole);

  const handleGrantRole = async (role: UserRole) => {
    if (currentRoles.includes(role)) return;

    try {
      setLoading(role);
      setError(null);
      setSuccess(null);
      await onGrantRole(role);
      setSuccess(`Role ${role} granted successfully`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to grant role');
    } finally {
      setLoading(null);
    }
  };

  const handleRevokeRole = async (role: UserRole) => {
    try {
      setLoading(role);
      setError(null);
      setSuccess(null);
      await onRevokeRole(role);
      setSuccess(`Role ${role} revoked successfully`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke role');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h3 className="font-semibold text-gray-900 mb-4">Manage Roles</h3>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex gap-2">
          <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-700">{success}</p>
        </div>
      )}

      <div className="space-y-2">
        {allRoles.map((role) => {
          const hasRole = currentRoles.includes(role);

          return (
            <div
              key={role}
              className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
            >
              <div>
                <p className="font-medium text-gray-900">{getRoleDisplayName(role)}</p>
                <p className="text-xs text-gray-500">{getRoleDescription(role)}</p>
              </div>

              <button
                onClick={() =>
                  hasRole ? handleRevokeRole(role) : handleGrantRole(role)
                }
                disabled={loading === role}
                className={`
                  px-3 py-1.5 rounded-lg font-medium text-sm transition-colors
                  flex items-center gap-2
                  ${
                    hasRole
                      ? 'bg-red-100 text-red-700 hover:bg-red-200 disabled:opacity-50'
                      : 'bg-green-100 text-green-700 hover:bg-green-200 disabled:opacity-50'
                  }
                `}
              >
                {loading === role ? (
                  <Loader className="w-4 h-4 animate-spin" />
                ) : hasRole ? (
                  <>
                    <XCircle className="w-4 h-4" />
                    Revoke
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    Grant
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// RoleAwareNavigation Component
// ============================================================================

interface NavItem {
  label: string;
  href: string;
  requiredRoles: UserRole[];
  icon?: React.ReactNode;
}

interface RoleAwareNavigationProps {
  items: NavItem[];
  currentPath: string;
}

export const RoleAwareNavigation: React.FC<RoleAwareNavigationProps> = ({
  items,
  currentPath,
}) => {
  const { hasAnyRole } = useRole();

  const visibleItems = items.filter((item) => hasAnyRole(item.requiredRoles));

  return (
    <nav className="space-y-1">
      {visibleItems.map((item) => (
        <a
          key={item.href}
          href={item.href}
          className={`
            flex items-center gap-3 px-4 py-2 rounded-lg transition-colors
            ${
              currentPath === item.href
                ? 'bg-blue-100 text-blue-900 font-medium'
                : 'text-gray-700 hover:bg-gray-100'
            }
          `}
        >
          {item.icon && <span className="w-5 h-5">{item.icon}</span>}
          {item.label}
        </a>
      ))}
    </nav>
  );
};

// ============================================================================
// PermissionRequired Component
// ============================================================================

interface PermissionRequiredProps {
  resource: string;
  action: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const PermissionRequired: React.FC<PermissionRequiredProps> = ({
  resource,
  action,
  children,
  fallback,
}) => {
  const { canAccess } = useRole();

  if (!canAccess(resource, action)) {
    return fallback ? (
      <>{fallback}</>
    ) : (
      <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          You don't have permission to access this feature.
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

// ============================================================================
// RoleSettings Component (Settings page)
// ============================================================================

interface RoleSettingsProps {
  onUserUpdated?: () => void;
}

export const RoleSettings: React.FC<RoleSettingsProps> = ({ onUserUpdated }) => {
  const { user, roles, primaryRole, grantRole, revokeRole, loading } = useRole();

  if (loading) {
    return (
      <div className="flex justify-center items-center p-8">
        <Loader className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  if (!user) {
    return <p className="text-gray-500">Unable to load user roles</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-4">User Roles</h2>
        <p className="text-gray-600 mb-4">
          Manage your roles and permissions in the Legal AI Swarm system.
        </p>
      </div>

      <UserRolesDisplay
        userId={user.id}
        email={user.email}
        roles={roles}
        primaryRole={primaryRole || UserRole.TENANT}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {roles.map((role) => (
          <div key={role} className="bg-white rounded-lg border border-gray-200 p-4">
            <RoleBadge role={role} size="md" showDescription={true} />
          </div>
        ))}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-800">
          <strong>Need additional roles?</strong> Contact your administrator to request access.
        </p>
      </div>
    </div>
  );
};
