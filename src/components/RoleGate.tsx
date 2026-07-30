'use client';

import { useSession } from 'next-auth/react';
import { hasPermission, Permission } from '@/lib/permissions';
import type { ReactNode } from 'react';

interface RoleGateProps {
  /** The permission required to see children */
  permission: Permission;
  /** What to render when access is denied. Defaults to null (hidden). */
  fallback?: ReactNode;
  children: ReactNode;
}

/**
 * Conditionally renders children based on the current user's role permissions.
 * Superadmin always has access to everything.
 *
 * Usage:
 *   <RoleGate permission="students:create">
 *     <button>Add Student</button>
 *   </RoleGate>
 */
export default function RoleGate({ permission, fallback = null, children }: RoleGateProps) {
  const { data: session } = useSession();
  const role = session?.user?.role || '';

  // Superadmin bypasses all permission checks
  if (role === 'superadmin') {
    return <>{children}</>;
  }

  if (!hasPermission(role, permission)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
