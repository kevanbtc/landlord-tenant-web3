// ============================================================================
// PHASE 1: USER ROLES - React Context & Hooks
// ============================================================================

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import {
  UserRole,
  UserWithRoles,
  UserRoleRecord,
  canUserAccess,
  isRoleHigherThan,
} from '../types/roles';

interface RoleContextType {
  user: UserWithRoles | null;
  roles: UserRole[];
  primaryRole: UserRole | null;
  loading: boolean;
  error: string | null;
  
  // Permission checking
  hasRole: (role: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
  hasAllRoles: (roles: UserRole[]) => boolean;
  canAccess: (resource: string, action: string) => boolean;
  
  // Role management (admin only)
  grantRole: (userId: string, role: UserRole) => Promise<void>;
  revokeRole: (userId: string, role: UserRole) => Promise<void>;
  refetchRoles: () => Promise<void>;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

export const RoleProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user: authUser } = useAuth();
  const [user, setUser] = useState<UserWithRoles | null>(null);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [primaryRole, setPrimaryRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user roles
  const fetchUserRoles = useCallback(async () => {
    if (!authUser?.id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Get user with roles
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select(`
          id,
          email,
          primary_role,
          created_at,
          updated_at
        `)
        .eq('id', authUser.id)
        .single();

      if (userError) throw userError;

      // Get all roles for user
      const { data: rolesData, error: rolesError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', authUser.id);

      if (rolesError) throw rolesError;

      const userRoles = (rolesData || []).map((r: UserRoleRecord) => r.role);
      
      setUser({
        ...userData,
        roles: userRoles,
      } as UserWithRoles);
      
      setRoles(userRoles);
      setPrimaryRole((userData?.primary_role || 'tenant') as UserRole);
    } catch (err) {
      console.error('Error fetching user roles:', err);
      setError(err instanceof Error ? err.message : 'Failed to load user roles');
    } finally {
      setLoading(false);
    }
  }, [authUser?.id]);

  // Fetch roles on auth user change
  useEffect(() => {
    fetchUserRoles();
  }, [fetchUserRoles]);

  // Permission checking functions
  const hasRole = useCallback(
    (role: UserRole): boolean => roles.includes(role),
    [roles]
  );

  const hasAnyRole = useCallback(
    (requiredRoles: UserRole[]): boolean =>
      requiredRoles.some((role) => roles.includes(role)),
    [roles]
  );

  const hasAllRoles = useCallback(
    (requiredRoles: UserRole[]): boolean =>
      requiredRoles.every((role) => roles.includes(role)),
    [roles]
  );

  const canAccess = useCallback(
    (resource: string, action: string): boolean => {
      // If admin, allow everything
      if (hasRole(UserRole.ADMIN)) return true;

      // Check if any of user's roles has permission
      return roles.some((role) => canUserAccess(role, resource, action));
    },
    [roles, hasRole]
  );

  // Admin-only role management
  const grantRole = useCallback(
    async (userId: string, role: UserRole) => {
      if (!hasRole(UserRole.ADMIN)) {
        throw new Error('Only admins can grant roles');
      }

      try {
        const { error } = await supabase.rpc('grant_role', {
          target_user_id: userId,
          target_role: role,
          granter_id: authUser?.id,
        });

        if (error) throw error;

        // Refetch if it's the current user
        if (userId === authUser?.id) {
          await fetchUserRoles();
        }
      } catch (err) {
        throw err instanceof Error ? err : new Error('Failed to grant role');
      }
    },
    [authUser?.id, hasRole, fetchUserRoles]
  );

  const revokeRole = useCallback(
    async (userId: string, role: UserRole) => {
      if (!hasRole(UserRole.ADMIN)) {
        throw new Error('Only admins can revoke roles');
      }

      try {
        const { error } = await supabase.rpc('revoke_role', {
          target_user_id: userId,
          target_role: role,
          revoker_id: authUser?.id,
        });

        if (error) throw error;

        // Refetch if it's the current user
        if (userId === authUser?.id) {
          await fetchUserRoles();
        }
      } catch (err) {
        throw err instanceof Error ? err : new Error('Failed to revoke role');
      }
    },
    [authUser?.id, hasRole, fetchUserRoles]
  );

  const value: RoleContextType = {
    user,
    roles,
    primaryRole,
    loading,
    error,
    hasRole,
    hasAnyRole,
    hasAllRoles,
    canAccess,
    grantRole,
    revokeRole,
    refetchRoles: fetchUserRoles,
  };

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
};

// Custom hook to use role context
export const useRole = (): RoleContextType => {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
};

/**
 * Higher-order component to protect routes by role
 */
export function withRoleProtection<P extends object>(
  Component: React.ComponentType<P>,
  requiredRoles: UserRole[],
  fallback?: React.ReactNode
): React.FC<P> {
  return function ProtectedComponent(props: P) {
    const { hasAnyRole, loading } = useRole();

    if (loading) {
      return <div>Loading permissions...</div>;
    }

    if (!hasAnyRole(requiredRoles)) {
      return fallback ? (
        <>{fallback}</>
      ) : (
        <div className="p-8 text-center">
          <p className="text-red-600 font-semibold">
            You don't have permission to access this page.
          </p>
        </div>
      );
    }

    return <Component {...props} />;
  };
}

/**
 * Utility hook for checking if user is admin
 */
export function useIsAdmin(): boolean {
  const { hasRole } = useRole();
  return hasRole(UserRole.ADMIN);
}

/**
 * Utility hook for checking if user is lawyer or above
 */
export function useIsLawyer(): boolean {
  const { hasAnyRole } = useRole();
  return hasAnyRole([UserRole.LAWYER, UserRole.ADMIN]);
}

/**
 * Utility hook for checking if user can access resource/action
 */
export function useCanAccess(resource: string, action: string): boolean {
  const { canAccess } = useRole();
  return canAccess(resource, action);
}
