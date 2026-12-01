import { TableStatus } from './data';

export type FloorBucket = 'free' | 'busy' | 'waiting';
export type FloorFilterBucket = 'all' | FloorBucket | 'help';
export type FloorZoneId = 'window' | 'hall' | 'patio';

export interface FloorStatusTokenMeta {
  bucket: FloorBucket;
  bucketLabel: string;
  granularStatus: TableStatus;
  statusHeadline: string;
  subLabel: string;
  /** Exact CSS variable from index.css (:root status tokens) */
  tokenVar:
    | 'var(--st-eating)'
    | 'var(--st-cooking)'
    | 'var(--st-ordering)'
    | 'var(--st-bill)'
    | 'var(--st-help)';
  bgTokenVar: string;
  isUrgentHelp: boolean;
  isWaitingAction: boolean;
}

export interface TableSpatialLayout {
  num: number;
  zone: FloorZoneId;
  zoneLabel: string;
  zoneSubtitle: string;
  seats: 2 | 4 | 6;
  shape: 'round' | 'rect' | 'booth';
  spotTag: string;
}

export interface FloorSummaryCounts {
  total: number;
  free: number;
  busy: number;
  waiting: number;
  help: number;
}

/**
 * Maps a table's operational state to both:
 * 1) High-level floor status (`free`, `busy`, `waiting`)
 * 2) Exact CSS status token in index.css (`--st-eating`, `--st-cooking`, `--st-ordering`, `--st-bill`, `--st-help`)
 */
export function classifyTableFloorState(
  status: TableStatus,
  options?: {
    hasPendingPayment?: boolean;
    hasReadyOrder?: boolean;
    openCallKinds?: string[];
  }
): FloorStatusTokenMeta {
  const hasPendingPayment = Boolean(options?.hasPendingPayment);
  const hasReadyOrder = Boolean(options?.hasReadyOrder);
  const openCallKinds = options?.openCallKinds ?? [];

  if (status === 'help' || openCallKinds.length > 0) {
    const callText = openCallKinds.length > 0 ? openCallKinds.join(', ') : 'Waiter Call';
    return {
      bucket: 'waiting',
      bucketLabel: 'WAITING · HELP',
      granularStatus: 'help',
      statusHeadline: 'Waiter Bulaaya!',
      subLabel: `Urgent: ${callText}`,
      tokenVar: 'var(--st-help)',
      bgTokenVar: 'var(--st-help-bg)',
      isUrgentHelp: true,
      isWaitingAction: true,
    };
  }

  if (status === 'bill' || hasPendingPayment) {
    return {
      bucket: 'waiting',
      bucketLabel: 'WAITING · BILL',
      granularStatus: 'bill',
      statusHeadline: hasPendingPayment ? 'Payment Verify' : 'Bill Requested',
      subLabel: hasPendingPayment ? 'Admin/Cashier approval pending' : 'Guest waiting for bill',
      tokenVar: 'var(--st-bill)',
      bgTokenVar: 'rgba(192, 132, 252, 0.16)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'ordering') {
    return {
      bucket: 'waiting',
      bucketLabel: 'WAITING · ORDER',
      granularStatus: 'ordering',
      statusHeadline: 'New Order Placed',
      subLabel: 'Waiting for kitchen accept',
      tokenVar: 'var(--st-ordering)',
      bgTokenVar: 'rgba(96, 165, 250, 0.16)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'cooking' || hasReadyOrder) {
    return {
      bucket: 'waiting',
      bucketLabel: hasReadyOrder ? 'WAITING · PICKUP' : 'WAITING · FOOD',
      granularStatus: 'cooking',
      statusHeadline: hasReadyOrder ? 'Food Ready to Serve!' : 'Kitchen Prepping',
      subLabel: hasReadyOrder ? 'Pickup from pass & serve' : 'Guest waiting for hot food',
      tokenVar: 'var(--st-cooking)',
      bgTokenVar: 'rgba(245, 166, 35, 0.16)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'eating') {
    return {
      bucket: 'busy',
      bucketLabel: 'BUSY · DINING',
      granularStatus: 'eating',
      statusHeadline: 'Occupied · Dining',
      subLabel: 'Food served on table',
      tokenVar: 'var(--st-eating)',
      bgTokenVar: 'rgba(52, 211, 153, 0.16)',
      isUrgentHelp: false,
      isWaitingAction: false,
    };
  }

  // status === 'free'
  return {
    bucket: 'free',
    bucketLabel: 'FREE · KHALI',
    granularStatus: 'free',
    statusHeadline: 'Available Table',
    subLabel: 'Ready for walk-in / QR scan',
    tokenVar: 'var(--st-eating)',
    bgTokenVar: 'rgba(52, 211, 153, 0.08)',
    isUrgentHelp: false,
    isWaitingAction: false,
  };
}

/**
 * Assigns each table number to a spatial café architectural zone,
 * seating capacity, and table shape so the interactive floor map
 * scales gracefully for any table count configured by Admin.
 */
export function assignTableZoneAndLayout(tableNums: number[]): TableSpatialLayout[] {
  const sorted = [...tableNums].sort((a, b) => a - b);
  return sorted.map((num, idx) => {
    const mod = idx % 3;
    if (mod === 0) {
      return {
        num,
        zone: 'window',
        zoneLabel: 'Window Bay',
        zoneSubtitle: 'Street-Facing Glass & Natural Light',
        seats: idx % 6 === 0 ? 2 : 4,
        shape: idx % 6 === 0 ? 'round' : 'rect',
        spotTag: `Bay W${Math.floor(idx / 3) + 1}`,
      };
    }
    if (mod === 1) {
      return {
        num,
        zone: 'hall',
        zoneLabel: 'Main Dining Hall',
        zoneSubtitle: 'Center Momo & Family Booths',
        seats: idx % 2 === 1 ? 4 : 6,
        shape: idx % 4 === 1 ? 'booth' : 'rect',
        spotTag: `Hall H${Math.floor(idx / 3) + 1}`,
      };
    }
    return {
      num,
      zone: 'patio',
      zoneLabel: 'Kulhad Chai Patio',
      zoneSubtitle: 'Breezy Adda & Quick Steamer Deck',
      seats: idx % 5 === 0 ? 6 : 4,
      shape: 'round',
      spotTag: `Patio P${Math.floor(idx / 3) + 1}`,
    };
  });
}

export function computeFloorSummary(
  metas: ReadonlyArray<FloorStatusTokenMeta>
): FloorSummaryCounts {
  let free = 0;
  let busy = 0;
  let waiting = 0;
  let help = 0;

  for (const m of metas) {
    if (m.bucket === 'free') free += 1;
    else if (m.bucket === 'busy') busy += 1;
    else if (m.bucket === 'waiting') waiting += 1;
    if (m.isUrgentHelp) help += 1;
  }

  return {
    total: metas.length,
    free,
    busy,
    waiting,
    help,
  };
}

export function matchesFloorFilter(
  meta: FloorStatusTokenMeta,
  filter: FloorFilterBucket
): boolean {
  if (filter === 'all') return true;
  if (filter === 'help') return meta.isUrgentHelp;
  return meta.bucket === filter;
}
