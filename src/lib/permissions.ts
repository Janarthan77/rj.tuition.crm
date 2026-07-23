/**
 * Centralized role permission map.
 * Use this to gate UI elements and inform API route guards.
 */

export type Role = 'owner' | 'teacher' | 'parent' | 'student' | 'admin';

export type Permission =
  | 'dashboard:view'
  | 'students:view_all'
  | 'students:view_self'
  | 'students:view_child'
  | 'students:create'
  | 'students:edit'
  | 'students:delete'
  | 'teachers:view_all'
  | 'teachers:create'
  | 'teachers:edit'
  | 'teachers:delete'
  | 'batches:view'
  | 'batches:create'
  | 'batches:edit'
  | 'attendance:view'
  | 'attendance:mark'
  | 'attendance:edit'
  | 'fees:view'
  | 'fees:pay'
  | 'fees:manage'
  | 'homework:view'
  | 'homework:submit'
  | 'homework:assign'
  | 'homework:grade'
  | 'notes:view'
  | 'notes:upload'
  | 'notes:delete'
  | 'exams:view'
  | 'exams:create'
  | 'exams:grade'
  | 'exams:publish'
  | 'reports:view_all'
  | 'reports:view_limited'
  | 'reports:view_child'
  | 'reports:view_self'
  | 'ai:full'
  | 'ai:limited'
  | 'ai:study_assistant'
  | 'settings:view'
  | 'settings:edit';

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    'dashboard:view',
    'students:view_all', 'students:create', 'students:edit', 'students:delete',
    'teachers:view_all', 'teachers:create', 'teachers:edit', 'teachers:delete',
    'batches:view', 'batches:create', 'batches:edit',
    'attendance:view', 'attendance:mark', 'attendance:edit',
    'fees:view', 'fees:manage',
    'homework:view', 'homework:assign', 'homework:grade',
    'notes:view', 'notes:upload', 'notes:delete',
    'exams:view', 'exams:create', 'exams:grade', 'exams:publish',
    'reports:view_all',
    'ai:full',
    'settings:view', 'settings:edit',
  ],
  admin: [
    'dashboard:view',
    'students:view_all', 'students:create', 'students:edit', 'students:delete',
    'teachers:view_all', 'teachers:create', 'teachers:edit', 'teachers:delete',
    'batches:view', 'batches:create', 'batches:edit',
    'attendance:view', 'attendance:mark', 'attendance:edit',
    'fees:view', 'fees:manage',
    'homework:view', 'homework:assign', 'homework:grade',
    'notes:view', 'notes:upload', 'notes:delete',
    'exams:view', 'exams:create', 'exams:grade', 'exams:publish',
    'reports:view_all',
    'ai:full',
    'settings:view', 'settings:edit',
  ],
  teacher: [
    'dashboard:view',
    'students:view_all',
    'batches:view',
    'attendance:view', 'attendance:mark',
    'fees:view',
    'homework:view', 'homework:assign', 'homework:grade',
    'notes:view', 'notes:upload',
    'exams:view', 'exams:create', 'exams:grade',
    'reports:view_limited',
    'ai:limited',
  ],
  parent: [
    'dashboard:view',
    'students:view_child',
    'attendance:view',
    'fees:view', 'fees:pay',
    'homework:view',
    'notes:view',
    'exams:view',
    'reports:view_child',
  ],
  student: [
    'dashboard:view',
    'students:view_self',
    'batches:view',
    'attendance:view',
    'fees:view',
    'homework:view', 'homework:submit',
    'notes:view',
    'exams:view',
    'reports:view_self',
    'ai:study_assistant',
  ],
};

export function hasPermission(role: Role | string, permission: Permission): boolean {
  const perms = ROLE_PERMISSIONS[role as Role];
  if (!perms) return false;
  return perms.includes(permission);
}

export function getPermissions(role: Role | string): Permission[] {
  return ROLE_PERMISSIONS[role as Role] || [];
}

export function canAccess(role: Role | string, permissions: Permission[]): boolean {
  return permissions.some(p => hasPermission(role, p));
}
