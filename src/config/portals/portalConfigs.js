import {
  LayoutDashboard,
  ShoppingBag,
  Plus,
  History,
  Settings,
  FlaskConical,
  Inbox,
  MessageSquare,
  Brain,
  Globe,
  Package,
  FileText,
  Truck,
  Users,
  ClipboardList,
  Calendar,
} from '@/lib/icons';

export const CLINIC_PORTAL_CONFIG = {
  roleContext: 'clinic',
  basePath: '/clinic',
  portalTitle: 'Clinic Portal',
  allowedRoles: ['clinic', 'admin'],
  navGroups: [
    {
      id: 'overview',
      label: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'clinical-ai', label: 'Atlas Health', icon: Brain },
      ],
    },
    {
      id: 'orders',
      label: 'Orders & Inventory',
      items: [
        { id: 'new-order', label: 'New Order', icon: Plus },
        { id: 'order-history', label: 'Order History', icon: History },
        { id: 'inventory', label: 'Inventory', icon: ShoppingBag },
      ],
    },
    {
      id: 'settings',
      label: 'Account',
      items: [{ id: 'settings', label: 'Settings', icon: Settings }],
    },
  ],
};

export const PHARMACY_PORTAL_CONFIG = {
  roleContext: 'compounding_pharmacy',
  basePath: '/pharmacy',
  portalTitle: 'Pharmacy Portal',
  allowedRoles: ['compounding_pharmacy', 'admin'],
  navGroups: [
    {
      id: 'overview',
      label: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'clinical-ai', label: 'Atlas Health', icon: Brain },
      ],
    },
    {
      id: 'sales',
      label: 'Sales & Formulations (Downstream)',
      items: [
        { id: 'incoming-orders', label: 'Incoming Orders', icon: Inbox },
        { id: 'formulations', label: 'Formulations', icon: FlaskConical },
      ],
    },
    {
      id: 'procurement',
      label: 'Procurement (Upstream)',
      items: [
        { id: 'new-order', label: 'Buy APIs & Products', icon: Plus },
        { id: 'order-history', label: 'Order History', icon: History },
        { id: 'inventory', label: 'Inventory', icon: ShoppingBag },
      ],
    },
    {
      id: 'settings',
      label: 'Account',
      items: [{ id: 'settings', label: 'Settings', icon: Settings }],
    },
  ],
};

export const SUPPLIER_PORTAL_CONFIG = {
  roleContext: 'supplier',
  basePath: '/supplier',
  portalTitle: 'Supplier Portal',
  allowedRoles: ['supplier', 'admin'],
  navGroups: [
    {
      id: 'overview',
      label: 'Overview',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
      ],
    },
    {
      id: 'operations',
      label: 'B2B Sales Operations',
      items: [
        { id: 'catalog', label: 'Mass Catalog / APIs', icon: Package },
        { id: 'orders', label: 'Wholesale Orders', icon: ShoppingBag },
        { id: 'rfqs', label: 'Quote Requests (RFQs)', icon: FileText },
        { id: 'shipments', label: 'Shipment Tracker', icon: Truck },
        { id: 'clients', label: 'B2B Clients', icon: Globe },
      ],
    },
    {
      id: 'settings',
      label: 'Account',
      items: [{ id: 'settings', label: 'Settings', icon: Settings }],
    },
  ],
};

export const PATIENT_PORTAL_CONFIG = {
  roleContext: 'patient',
  basePath: '/patient',
  portalTitle: 'Patient Portal',
  allowedRoles: ['patient', 'admin'],
  navGroups: [
    {
      id: 'overview',
      label: '',
      items: [{ id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }],
    },
    {
      id: 'health',
      label: 'HEALTH',
      items: [
        { id: 'appointments', label: 'Care Team', icon: Users },
        { id: 'prescriptions', label: 'My Prescriptions', icon: ClipboardList },
        { id: 'calendar', label: 'My Calendar', icon: Calendar },
        { id: 'messages', label: 'Messages', icon: MessageSquare },
        { id: 'clinical-ai', label: 'Atlas Health', icon: Brain },
      ],
    },
    {
      id: 'account',
      label: 'ACCOUNT',
      items: [
        { id: 'orders', label: 'My Orders', icon: Package },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ],
};
