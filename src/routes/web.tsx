import Landing from '../pages/Landing';
import Customer from '../pages/Customer';
import Admin from '../pages/Admin';
import Staff from '../pages/Staff';
import Kitchen from '../pages/Kitchen';
import Owner from '../pages/Owner';
import type { ResolvedRoute } from './types';

/** Website: every screen. */
export function resolveRoute(hash: string): ResolvedRoute {
  const tableMatch = hash.match(/^#\/t\/(\d+)/);
  if (tableMatch) {
    return {
      routeGroup: 'guest',
      page: <Customer key={hash} initialTable={Number(tableMatch[1])} />,
    };
  }
  if (hash.startsWith('#/m')) {
    return { routeGroup: 'guest', page: <Customer key={hash} initialTable={null} /> };
  }
  if (hash.startsWith('#/admin')) return { routeGroup: 'admin', page: <Admin /> };
  if (hash.startsWith('#/staff')) return { routeGroup: 'staff', page: <Staff /> };
  if (hash.startsWith('#/kitchen')) return { routeGroup: 'kitchen', page: <Kitchen /> };
  if (hash.startsWith('#/owner')) return { routeGroup: 'owner', page: <Owner /> };
  return { routeGroup: 'landing', page: <Landing /> };
}
