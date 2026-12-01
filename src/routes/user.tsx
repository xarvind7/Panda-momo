import Customer from '../pages/Customer';
import type { ResolvedRoute } from './types';

/** User APK: only the customer menu. Admin code is never bundled here. */
export function resolveRoute(hash: string): ResolvedRoute {
  const tableMatch = hash.match(/^#\/t\/(\d+)/);
  const table = tableMatch ? Number(tableMatch[1]) : null;
  return {
    routeGroup: 'guest',
    page: <Customer key={table ?? 'menu'} initialTable={table} />,
  };
}
