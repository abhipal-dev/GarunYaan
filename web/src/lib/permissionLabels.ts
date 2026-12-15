import { FEATURE_PERMISSIONS, REPORT_PERMISSIONS, type PermissionKey } from '@shared/permissions';
export const permissionsCatalog = [...FEATURE_PERMISSIONS, ...REPORT_PERMISSIONS];
export function permissionLabel(
  key: PermissionKey,
  translate?: (k: string, fallback: string) => string
) {
  const label =
    permissionsCatalog.find((p) => p.key === key)?.label ??
    key
      .toLowerCase()
      .replaceAll('_', ' ')
      .replace(/^./, (c) => c.toUpperCase());
  const translated = translate?.(key, label);
  return translated && translated !== key ? translated : label;
}
export const descriptions: Record<PermissionKey, string> = {
  LIVE_MAP: 'View the latest reported tracker locations.',
  HISTORY_PLAYBACK: 'Review previously recorded locations.',
  GEOFENCES: 'Draw boundaries on the map.',
  ROUTE_OPTIMIZER: 'Optimize routes between stops.',
  DRIVERS_MANAGE: 'Maintain driver records.',
  TRACKERS_MANAGE: 'Manage devices and their assignments.',
  DISPATCH_DELIVERY: 'Coordinate dispatch and delivery.',
  ALERTS_MANAGE: 'Manage tracking alerts.',
  WHATSAPP_SHARE: 'Share live locations through WhatsApp.',
  SUBUSERS_CREATE: 'Create accounts within your allocation.',
  LANGUAGE_EDITOR: 'Edit interface translations.',
  SETTINGS: 'Manage account preferences.',
  REPORTS_TRIPS: 'Review travel distances and trips.',
  REPORTS_IDLE: 'Review idle periods and stops.',
  REPORTS_GEOFENCE: 'See recorded entries and exits.',
  REPORTS_DUTY: 'Review duty and shift records.',
  REPORTS_EXPENSE: 'Review billing and expenses.',
};
