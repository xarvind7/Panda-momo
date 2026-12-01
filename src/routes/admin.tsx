import { useEffect, useState } from 'react';
import Admin from '../pages/Admin';
import Staff from '../pages/Staff';
import Kitchen from '../pages/Kitchen';
import Owner from '../pages/Owner';
import { checkAdminSession, hasStoredAdminSession } from '../store';
import type { ResolvedRoute } from './types';

/** Floor, Kitchen and Reports open only after the admin password. */
function RequireLogin({ children }: { children: React.ReactNode }) {
  const [allowed] = useState(hasStoredAdminSession);
  useEffect(() => {
    if (!allowed) window.location.replace('#/admin');
    else void checkAdminSession().then((ok) => ok || window.location.replace('#/admin'));
  }, [allowed]);
  return allowed ? <>{children}</> : null;
}

/** Admin APK: staff-side screens only. Anything else opens the admin login. */
export function resolveRoute(hash: string): ResolvedRoute {
  if (hash.startsWith('#/staff')) {
    return { routeGroup: 'staff', page: <RequireLogin><Staff /></RequireLogin> };
  }
  if (hash.startsWith('#/kitchen')) {
    return { routeGroup: 'kitchen', page: <RequireLogin><Kitchen /></RequireLogin> };
  }
  if (hash.startsWith('#/owner')) {
    return { routeGroup: 'owner', page: <RequireLogin><Owner /></RequireLogin> };
  }
  return { routeGroup: 'admin', page: <Admin /> };
}
