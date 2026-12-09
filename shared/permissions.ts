export type PermissionKey =
  | 'LIVE_MAP'
  | 'HISTORY_PLAYBACK'
  | 'GEOFENCES'
  | 'ROUTE_OPTIMIZER'
  | 'DRIVERS_MANAGE'
  | 'TRACKERS_MANAGE'
  | 'DISPATCH_DELIVERY'
  | 'ALERTS_MANAGE'
  | 'WHATSAPP_SHARE'
  | 'SUBUSERS_CREATE'
  | 'LANGUAGE_EDITOR'
  | 'SETTINGS'
  | 'REPORTS_TRIPS'
  | 'REPORTS_IDLE'
  | 'REPORTS_GEOFENCE'
  | 'REPORTS_DUTY'
  | 'REPORTS_EXPENSE';

export interface PermissionMeta {
  key: PermissionKey;
  label: string;
  group: 'feature' | 'report';
}

export const FEATURE_PERMISSIONS: PermissionMeta[] = [
  { key: 'LIVE_MAP', label: 'Live Map & Tracking', group: 'feature' },
  { key: 'HISTORY_PLAYBACK', label: 'Route History Playback', group: 'feature' },
  { key: 'TRACKERS_MANAGE', label: 'Trackers Manager', group: 'feature' },
  { key: 'DRIVERS_MANAGE', label: 'Drivers Management', group: 'feature' },
  { key: 'GEOFENCES', label: 'Geofence Drawing', group: 'feature' },
  { key: 'ROUTE_OPTIMIZER', label: 'Route Optimizer', group: 'feature' },
  { key: 'DISPATCH_DELIVERY', label: 'Dispatch & Delivery', group: 'feature' },
  { key: 'ALERTS_MANAGE', label: 'Alert Management', group: 'feature' },
  { key: 'WHATSAPP_SHARE', label: 'WhatsApp Live Sharing', group: 'feature' },
  { key: 'SUBUSERS_CREATE', label: 'Sub-Users Creation', group: 'feature' },
  { key: 'LANGUAGE_EDITOR', label: 'Language Editor', group: 'feature' },
  { key: 'SETTINGS', label: 'Account Settings', group: 'feature' },
];

export const REPORT_PERMISSIONS: PermissionMeta[] = [
  { key: 'REPORTS_TRIPS', label: 'Trip & Distance Report', group: 'report' },
  { key: 'REPORTS_IDLE', label: 'Idle & Stoppage Report', group: 'report' },
  { key: 'REPORTS_GEOFENCE', label: 'Geofence Entry / Exit Log', group: 'report' },
  { key: 'REPORTS_DUTY', label: 'Driver Duty Shift Log', group: 'report' },
  { key: 'REPORTS_EXPENSE', label: 'Billing & Expense Summary', group: 'report' },
];

export const ALL_PERMISSIONS: PermissionKey[] = [
  ...FEATURE_PERMISSIONS.map((p) => p.key),
  ...REPORT_PERMISSIONS.map((p) => p.key),
];

export const PERMISSION_TEMPLATES: { id: string; label: string; keys: PermissionKey[] }[] = [
  {
    id: 'partner_admin',
    label: 'Partner Admin (Full Sub-User Control)',
    keys: ALL_PERMISSIONS.filter((k) => k !== 'LANGUAGE_EDITOR'),
  },
  {
    id: 'cargo_fleet',
    label: 'Cargo & Truck Fleet',
    keys: [
      'LIVE_MAP',
      'HISTORY_PLAYBACK',
      'TRACKERS_MANAGE',
      'DRIVERS_MANAGE',
      'GEOFENCES',
      'DISPATCH_DELIVERY',
      'ALERTS_MANAGE',
      'WHATSAPP_SHARE',
      'REPORTS_TRIPS',
      'REPORTS_IDLE',
      'REPORTS_DUTY',
    ],
  },
  {
    id: 'school_bus',
    label: 'School Bus & Shuttle',
    keys: [
      'LIVE_MAP',
      'HISTORY_PLAYBACK',
      'GEOFENCES',
      'ALERTS_MANAGE',
      'WHATSAPP_SHARE',
      'REPORTS_TRIPS',
      'REPORTS_GEOFENCE',
      'REPORTS_DUTY',
    ],
  },
  {
    id: 'dispatcher_readonly',
    label: 'Dispatcher (View Only)',
    keys: ['LIVE_MAP', 'HISTORY_PLAYBACK', 'REPORTS_TRIPS', 'REPORTS_IDLE'],
  },
];
