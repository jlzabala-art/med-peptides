/**
 * Pure same-origin post-login redirect resolver extracted from AuthContext.jsx.
 */
export const ROLE_HOME_MAP = {
  admin: '/admin',
  account_manager: '/admin/prescriptions',
  doctor: '/doctor',
  medical_director: '/doctor',
  fagron_doctor: '/doctor',
  wholesaler: '/wholesaler',
  wholeseller: '/wholesaler',
  supplier: '/supplier',
  clinic: '/clinic',
  pharmacy: '/pharmacy',
  compounding_pharmacy: '/pharmacy',
  patient: '/patient',
};

export function resolvePostLoginDestination({
  role = 'pending',
  isAdmin = false,
  isAccountManager = false,
  storedTarget = '',
} = {}) {
  const cleanRole = String(role || 'pending').toLowerCase();
  const safeTarget =
    typeof storedTarget === 'string' &&
    storedTarget.startsWith('/') &&
    !storedTarget.startsWith('//')
      ? storedTarget
      : '';

  if (isAccountManager || cleanRole === 'account_manager') return '/admin/prescriptions';
  if (isAdmin || cleanRole === 'admin') {
    return safeTarget && safeTarget.startsWith('/admin') ? safeTarget : '/admin';
  }
  if (cleanRole === 'pending') return '/auth?tab=register';
  if (
    safeTarget &&
    !safeTarget.startsWith('/auth') &&
    !safeTarget.startsWith('/login') &&
    safeTarget !== '/' &&
    safeTarget !== '/customer'
  ) {
    return safeTarget;
  }
  return ROLE_HOME_MAP[cleanRole] || '/patient';
}
