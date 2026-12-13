/**
 * Canonical role-to-home route resolver (Single Source of Truth).
 * Used across PanelShell, PublicUnifiedHeader, PatientDnaPortalClient, and ProtectedRoute.
 */
export function getRoleHome(userProfile = null, roleOverride = null) {
  const rawRole = String(roleOverride || userProfile?.role || '').trim().toLowerCase();
  const isAccountManager =
    userProfile?.isAccountManager === true ||
    rawRole === 'account_manager' ||
    rawRole === 'manager';

  if (isAccountManager) {
    return { href: '/admin/prescriptions', labelEn: 'Prescriptions Home', labelEs: 'Inicio Prescripciones', isPortal: true };
  }
  if (rawRole === 'admin') {
    return { href: '/admin', labelEn: 'Admin Home', labelEs: 'Inicio Admin', isPortal: true };
  }
  if (['doctor', 'physician', 'medical_director', 'fagron_doctor'].includes(rawRole)) {
    return { href: '/doctor', labelEn: 'Doctor Home', labelEs: 'Portal Médico', isPortal: true };
  }
  if (rawRole === 'clinic') {
    return { href: '/clinic', labelEn: 'Clinic Home', labelEs: 'Portal Clínica', isPortal: true };
  }
  if (rawRole === 'pending') {
    return { href: '/auth?tab=register', labelEn: 'Registration', labelEs: 'Registro', isPortal: false };
  }
  if (rawRole === 'patient') {
    return { href: '/patient', labelEn: 'Patient Home', labelEs: 'Mi Portal', isPortal: true };
  }
  if (rawRole === 'wholeseller' || rawRole === 'wholesaler') {
    return { href: '/wholesaler', labelEn: 'Wholesaler Home', labelEs: 'Portal Mayorista', isPortal: true };
  }
  if (rawRole === 'supplier') {
    return { href: '/supplier', labelEn: 'Supplier Home', labelEs: 'Portal Proveedor', isPortal: true };
  }
  if (['pharmacy', 'compounding_pharmacy'].includes(rawRole)) {
    return { href: '/pharmacy', labelEn: 'Pharmacy Home', labelEs: 'Portal Farmacia', isPortal: true };
  }
  return { href: '/', labelEn: 'Home', labelEs: 'Inicio', isPortal: false };
}
