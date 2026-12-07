import { TableStatus } from './data';

export type FloorBucket = 'free' | 'busy' | 'waiting';
export type FloorFilterBucket =
  | 'all'
  | 'free'
  | 'ordering'
  | 'cooking'
  | 'eating'
  | 'bill'
  | 'help'
  | 'busy'
  | 'waiting';
export type FloorZoneId = 'window' | 'hall' | 'patio';

export interface FloorStatusTokenMeta {
  bucket: FloorBucket;
  bucketLabel: string;
  granularStatus: TableStatus;
  /** Clear human-readable primary status label: 'Free' | 'Ordering' | 'Cooking' | 'Eating' | 'Bill' | 'Help' */
  displayStatus: 'Free' | 'Ordering' | 'Cooking' | 'Eating' | 'Bill' | 'Help';
  /** 0 = Free, 1 = Ordering, 2 = Cooking, 3 = Eating */
  stageIndex: 0 | 1 | 2 | 3;
  statusHeadline: string;
  subLabel: string;
  /** Exact CSS variable from index.css (:root status tokens) */
  tokenVar:
    | 'var(--st-free)'
    | 'var(--st-eating)'
    | 'var(--st-cooking)'
    | 'var(--st-ordering)'
    | 'var(--st-bill)'
    | 'var(--st-help)';
  /** Distinct indicator token for the 4-state visual floor plan dashboard */
  indicatorVar:
    | 'var(--st-free)'
    | 'var(--st-ordering)'
    | 'var(--st-cooking)'
    | 'var(--st-eating)'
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
  ordering: number;
  cooking: number;
  eating: number;
  bill: number;
  busy: number;
  waiting: number;
  help: number;
  occupied: number;
  occupancyRate: number;
}

/**
 * Maps a table's operational state to:
 * 1) Distinct color-coded status indicator ('Free', 'Ordering', 'Cooking', 'Eating', 'Bill', 'Help')
 * 2) High-level floor bucket ('free', 'busy', 'waiting')
 * 3) Exact CSS status token in index.css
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
      bucketLabel: 'HELP · CALL',
      granularStatus: 'help',
      displayStatus: 'Help',
      stageIndex: 1,
      statusHeadline: 'Waiter Bulaaya!',
      subLabel: `Urgent: ${callText}`,
      tokenVar: 'var(--st-help)',
      indicatorVar: 'var(--st-help)',
      bgTokenVar: 'var(--st-help-bg)',
      isUrgentHelp: true,
      isWaitingAction: true,
    };
  }

  if (status === 'bill' || hasPendingPayment) {
    return {
      bucket: 'waiting',
      bucketLabel: 'BILL · PAY',
      granularStatus: 'bill',
      displayStatus: 'Bill',
      stageIndex: 3,
      statusHeadline: hasPendingPayment ? 'Payment Verify' : 'Bill Requested',
      subLabel: hasPendingPayment ? 'Admin/Cashier approval pending' : 'Guest waiting for bill',
      tokenVar: 'var(--st-bill)',
      indicatorVar: 'var(--st-bill)',
      bgTokenVar: 'rgba(192, 132, 252, 0.16)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'ordering') {
    return {
      bucket: 'waiting',
      bucketLabel: 'ORDERING',
      granularStatus: 'ordering',
      displayStatus: 'Ordering',
      stageIndex: 1,
      statusHeadline: 'Ordering · New KOT',
      subLabel: 'Order placed · start cooking',
      tokenVar: 'var(--st-ordering)',
      indicatorVar: 'var(--st-ordering)',
      bgTokenVar: 'rgba(96, 165, 250, 0.18)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'cooking' || hasReadyOrder) {
    return {
      bucket: 'waiting',
      bucketLabel: hasReadyOrder ? 'COOKING · READY' : 'COOKING',
      granularStatus: 'cooking',
      displayStatus: 'Cooking',
      stageIndex: 2,
      statusHeadline: hasReadyOrder ? 'Food Ready to Serve!' : 'Cooking in Kitchen',
      subLabel: hasReadyOrder ? 'Pickup from pass & serve' : 'Steamer & tawa active',
      tokenVar: 'var(--st-cooking)',
      indicatorVar: 'var(--st-cooking)',
      bgTokenVar: 'rgba(245, 166, 35, 0.18)',
      isUrgentHelp: false,
      isWaitingAction: true,
    };
  }

  if (status === 'eating') {
    return {
      bucket: 'busy',
      bucketLabel: 'BUSY · DINING',
      granularStatus: 'eating',
      displayStatus: 'Eating',
      stageIndex: 3,
      statusHeadline: 'Eating · Served',
      subLabel: 'Guests dining at table',
      tokenVar: 'var(--st-eating)',
      indicatorVar: 'var(--st-eating)',
      bgTokenVar: 'rgba(52, 211, 153, 0.18)',
      isUrgentHelp: false,
      isWaitingAction: false,
    };
  }

  // status === 'free'
  return {
    bucket: 'free',
    bucketLabel: 'FREE · KHALI',
    granularStatus: 'free',
    displayStatus: 'Free',
    stageIndex: 0,
    statusHeadline: 'Free · Available',
    subLabel: 'Ready for walk-in / QR scan',
    tokenVar: 'var(--st-eating)',
    indicatorVar: 'var(--st-free)',
    bgTokenVar: 'rgba(45, 212, 191, 0.10)',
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
  let ordering = 0;
  let cooking = 0;
  let eating = 0;
  let bill = 0;
  let busy = 0;
  let waiting = 0;
  let help = 0;

  for (const m of metas) {
    if (m.bucket === 'free') free += 1;
    else if (m.bucket === 'busy') busy += 1;
    else if (m.bucket === 'waiting') waiting += 1;

    if (m.granularStatus === 'ordering') ordering += 1;
    else if (m.granularStatus === 'cooking') cooking += 1;
    else if (m.granularStatus === 'eating') eating += 1;
    else if (m.granularStatus === 'bill') bill += 1;

    if (m.isUrgentHelp) help += 1;
  }

  const total = metas.length;
  const occupied = Math.max(0, total - free);
  const occupancyRate = total > 0 ? Math.round((occupied / total) * 100) : 0;

  return {
    total,
    free,
    ordering,
    cooking,
    eating,
    bill,
    busy,
    waiting,
    help,
    occupied,
    occupancyRate,
  };
}

export function matchesFloorFilter(
  meta: FloorStatusTokenMeta,
  filter: FloorFilterBucket
): boolean {
  if (filter === 'all') return true;
  if (filter === 'help') return meta.isUrgentHelp;
  if (filter === 'free') return meta.granularStatus === 'free';
  if (filter === 'ordering') return meta.granularStatus === 'ordering';
  if (filter === 'cooking') return meta.granularStatus === 'cooking';
  if (filter === 'eating') return meta.granularStatus === 'eating';
  if (filter === 'bill') return meta.granularStatus === 'bill';
  return meta.bucket === filter;
}
