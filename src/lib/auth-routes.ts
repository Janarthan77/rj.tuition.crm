export type UserRole = 'superadmin' | 'admin' | 'teacher' | 'parent' | 'student';

/**
 * Returns the default landing dashboard path for each role.
 */
export function getDefaultDashboardForRole(role?: string | null): string {
  const normalized = (role || '').toLowerCase();
  if (normalized === 'parent') return '/parent';
  if (normalized === 'student') return '/student';
  return '/';
}

/**
 * Checks whether a given role is permitted to visit a dashboard pathname.
 */
export function isRouteAllowedForRole(pathname: string, role?: string | null): boolean {
  const normalized = (role || '').toLowerCase();

  if (normalized === 'superadmin' || normalized === 'admin') {
    // Admin/superadmin use main CRM pages; parent/student home routes redirect away on page level
    if (pathname === '/parent' || pathname === '/student') return false;
    return true;
  }

  if (normalized === 'teacher') {
    const teacherBlockedPrefixes = [
      '/users/teachers',
      '/finance',
      '/communications',
      '/settings',
      '/ai-features',
      '/parent',
      '/student',
      '/admin',
    ];
    return !teacherBlockedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }

  if (normalized === 'parent') {
    const parentAllowedPrefixes = [
      '/parent',
      '/attendance',
      '/exams',
      '/homework',
      '/notes',
      '/finance/fees',
      '/communications',
    ];
    return parentAllowedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }

  if (normalized === 'student') {
    const studentAllowedPrefixes = [
      '/student',
      '/batches',
      '/attendance',
      '/exams',
      '/homework',
      '/notes',
      '/finance/fees',
      '/communications',
    ];
    return studentAllowedPrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  }

  return false;
}

/**
 * Validates a callbackUrl so it stays internal, avoids auth loops, and respects role access.
 */
export function resolvePostLoginRedirect(
  callbackUrl: string | null | undefined,
  role?: string | null
): string {
  const defaultPath = getDefaultDashboardForRole(role);
  if (!callbackUrl) return defaultPath;

  let candidate = callbackUrl.trim();
  // Accept same-origin full URLs or relative paths
  if (candidate.startsWith('http://') || candidate.startsWith('https://')) {
    try {
      const parsed = new URL(candidate);
      candidate = `${parsed.pathname}${parsed.search}`;
    } catch {
      return defaultPath;
    }
  }

  if (!candidate.startsWith('/') || candidate.startsWith('//')) {
    return defaultPath;
  }

  const pathnameOnly = candidate.split('?')[0];
  if (pathnameOnly === '/login' || pathnameOnly === '/forgot-password') {
    return defaultPath;
  }

  if (!isRouteAllowedForRole(pathnameOnly, role)) {
    return defaultPath;
  }

  return candidate;
}
