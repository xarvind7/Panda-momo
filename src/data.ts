export type Section = 'Chai counter' | 'Tawa' | 'Fry';

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  cat: string;
  emoji: string;
  desc: string;
  allergens: string[];
  spice: 0 | 1 | 2 | 3;
  prep: number;
  section: Section;
  stock: string;
  use: number;
  img?: string;
  available: boolean;
  pos: number;
}

export type Status = 'new' | 'cooking' | 'ready' | 'served';

export interface Line {
  itemId: string;
  qty: number;
  size: 'full' | 'half';
  deal?: boolean;
  note?: string;
}

export interface Order {
  id: number;
  table: number | null;
  channel: 'dine' | 'whatsapp';
  customer?: string;
  customerPhone?: string;
  lines: Line[];
  status: Status;
  createdAt: number;
  cookingAt?: number;
  readyAt?: number;
  servedAt?: number;
  servedBy?: string;
  etaMin?: number;
  paid: boolean;
  paidAt?: number;
  method?: string;
  tip?: number;
  by: 'guest' | 'waiter' | 'whatsapp';
}

export interface Call {
  id: number;
  table: number;
  kind: string;
  at: number;
  done: boolean;
}

export interface StockItem {
  name: string;
  qty: number;
  max: number;
  unit: string;
}

export interface Review {
  table: number;
  stars: number;
  text: string;
  at: number;
}

export interface TableConfig {
  num: number;
  waiter: string;
}

export interface CustomerRecord {
  name: string;
  phone: string;
  table: number | null;
  visits: number;
  firstVisitAt: number;
  lastVisitAt: number;
  tags?: string[];
  notes?: string;
  birthday?: string;
  loyaltyPoints?: number;
}

export interface ReceiptItem {
  name: string;
  qty: number;
  amount: number;
  deal?: boolean;
}

export type PromoPlatform = 'instagram' | 'reel' | 'google' | 'custom';

export interface PromoOffer {
  id: string;
  title: string;
  platform: PromoPlatform;
  handleOrUrl: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minBill: number;
  description: string;
  active: boolean;
}

export interface PaidReceipt {
  total: number;
  discount?: number;
  promoTitle?: string;
  tip?: number;
  grand?: number;
  method?: string;
  txnId?: string;
  customerName?: string;
  customerPhone?: string;
  items?: ReceiptItem[];
  at: number;
}

export interface WifiConfig {
  name: string;
  password: string;
}

export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export interface PaymentRequest {
  id: string;
  table: number;
  orderIds: number[];
  subtotal: number;
  discount: number;
  promoId?: string;
  promoTitle?: string;
  tip: number;
  amount: number;
  parts: number;
  method: string;
  customerName?: string;
  customerPhone?: string;
  status: PaymentRequestStatus;
  createdAt: number;
  resolvedAt?: number;
  resolvedBy?: string;
  note?: string;
}

export interface BrandConfig {
  brandName: string;
  brandLogo: string;
}

export interface State {
  brandName: string;
  brandLogo: string;
  menu: MenuItem[];
  orders: Order[];
  calls: Call[];
  stock: StockItem[];
  reviews: Review[];
  tables: TableConfig[];
  customers: CustomerRecord[];
  wifi: WifiConfig;
  staffAccessCode: string;
  promos: PromoOffer[];
  paymentRequests: PaymentRequest[];
  dayStart: number;
  billReq: Record<number, boolean>;
  part: Record<number, number>;
  lastPaid: Record<number, PaidReceipt>;
}

export type TableStatus = 'help' | 'free' | 'bill' | 'ordering' | 'cooking' | 'eating';

export const TABLES: number[] = [1, 2, 3, 4, 5, 6, 7, 8];

export const WAITERS: Record<number, string> = {
  1: 'Ali',
  2: 'Ali',
  3: 'Ali',
  4: 'Sana',
  5: 'Sana',
  6: 'Sana',
  7: 'Ali',
  8: 'Sana',
};

export const DEFAULT_TABLES: TableConfig[] = TABLES.map((num) => ({
  num,
  waiter: WAITERS[num] || 'Ali',
}));

export const DEAL_ITEM = 'masala';
export const DEAL_PRICE = 20;
export const BRAND = 'Panda Momo';
export const DEFAULT_STAFF_CODE = '2026';
export const DEFAULT_WIFI: WifiConfig = {
  name: 'PandaMomo_Guest',
  password: 'momo2026',
};
export const DEFAULT_PROMOS: PromoOffer[] = [
  {
    id: 'promo-insta-follow',
    title: 'Instagram Follow Offer',
    platform: 'instagram',
    handleOrUrl: '@xarvind07',
    discountType: 'percent',
    discountValue: 10,
    minBill: 0,
    description: 'Hamare Instagram page ko follow karo aur turant 10% OFF pao!',
    active: true,
  },
  {
    id: 'promo-google-review',
    title: 'Google 5★ Review Reward',
    platform: 'google',
    handleOrUrl: 'https://google.com/maps',
    discountType: 'flat',
    discountValue: 25,
    minBill: 100,
    description: 'Google par honest review likho aur ₹25 ka instant discount lo.',
    active: true,
  },
  {
    id: 'promo-insta-reel',
    title: 'Instagram Reel / Story Tag',
    platform: 'reel',
    handleOrUrl: '@xarvind07',
    discountType: 'percent',
    discountValue: 15,
    minBill: 150,
    description: 'Panda Momo ko tag karke Reel ya Story daalo aur 15% OFF pao!',
    active: true,
  },
];
export const SECTIONS: Section[] = ['Chai counter', 'Tawa', 'Fry'];
export const DEFAULT_CATS: string[] = [
  'Momos & Pizza',
  'Chai',
  'Snacks',
  'Maggi & Rolls',
  'Street Chaat & Pav',
  'Noodles & Pasta',
  'Cold',
  'Meetha',
];
export const PAYMENT_METHODS: string[] = ['UPI', 'Cash', 'Card', 'Google Pay', 'Apple Pay'];
export const STAFF_METHODS: string[] = ['Cash', 'Card', 'Bank transfer'];

export interface QuizQuestion {
  q: string;
  options: [string, string, string];
  correct: number;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    q: 'Chai kis paudhe ki patti se banti hai?',
    options: ['Camellia sinensis', 'Coffea arabica', 'Mentha'],
    correct: 0,
  },
  {
    q: 'Elaichi ko English mein kya kehte hain?',
    options: ['Clove', 'Cardamom', 'Cinnamon'],
    correct: 1,
  },
  {
    q: 'Darjeeling chai kis rajya ki hai?',
    options: ['West Bengal', 'Kerala', 'Gujarat'],
    correct: 0,
  },
  {
    q: 'Kulhad kis cheez ka bana hota hai?',
    options: ['Steel', 'Glass', 'Mitti'],
    correct: 2,
  },
  {
    q: 'Malaidar "Irani chai" kis sheher ki pehchaan hai?',
    options: ['Hyderabad', 'Jaipur', 'Lucknow'],
    correct: 0,
  },
];

export const SEED_MENU: MenuItem[] = [
  // ── 1. MOMOS & PIZZA (16 items) ──
  {
    id: 'momo',
    name: 'Veg Steamed Momo (8 pc)',
    price: 80,
    cat: 'Momos & Pizza',
    emoji: '🥟',
    img: '/images/dishes/dish_steamed_momo_1796116596401.jpg',
    desc: 'Garma-garam bamboo steamed momo, teekhi laal chutney aur creamy mayo ke saath',
    allergens: ['Gluten'],
    spice: 2,
    prep: 7,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 0,
  },
  {
    id: 'kurkuremomo',
    name: 'Kurkure Momo (8 pc)',
    price: 120,
    cat: 'Momos & Pizza',
    emoji: '🔥',
    img: '/images/dishes/dish_kurkure_momo_1796116597968.jpg',
    desc: 'Extra crunchy spiced cornflake coated kurkure momo, laal chutney aur mint mayo',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 9,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 1,
  },
  {
    id: 'frymomo',
    name: 'Fry Momo (8 pc)',
    price: 100,
    cat: 'Momos & Pizza',
    emoji: '🍤',
    img: '/images/dishes/dish_fried_momo_1796116598659.jpg',
    desc: 'Golden crispy deep-fried momo, chaat masala sprinkle aur spicy garlic dip ke saath',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 2,
  },
  {
    id: 'pizza',
    name: 'Cheese Veggie Pizza (7")',
    price: 160,
    cat: 'Momos & Pizza',
    emoji: '🍕',
    img: '/images/dishes/dish_cafe_pizza_1796116599497.jpg',
    desc: 'Freshly baked cheesy pizza — sweet corn, capsicum, onion, olives, oregano & chili flakes',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 12,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.08,
    available: true,
    pos: 3,
  },
  {
    id: 'paneermomo',
    name: 'Paneer Tandoori Momo (8 pc)',
    price: 140,
    cat: 'Momos & Pizza',
    emoji: '🥟',
    img: '/images/dishes/dish_tandoori_momo_1796989141767.jpg',
    desc: 'Smoky tandoori marinated malai paneer momo charred with butter, cream & mint chutney',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.1,
    available: true,
    pos: 4,
  },
  {
    id: 'cheesemomo',
    name: 'Cheese Corn Steamed Momo (8 pc)',
    price: 130,
    cat: 'Momos & Pizza',
    emoji: '🧀',
    img: '/images/dishes/dish_cheese_corn_momo.jpg',
    desc: 'Soft steamed momos stuffed with melting mozzarella, sweet golden corn & black pepper',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 8,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 5,
  },
  {
    id: 'paneerpizza',
    name: 'Tandoori Paneer Pizza (7")',
    price: 190,
    cat: 'Momos & Pizza',
    emoji: '🍕',
    img: '/images/dishes/dish_tandoori_paneer_pizza.jpg',
    desc: 'Smoky tandoori paneer cubes, red paprika, jalapeno & double mozzarella cheese burst',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 12,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.12,
    available: true,
    pos: 6,
  },
  {
    id: 'paneersteam',
    name: 'Malai Paneer Steamed Momo (8 pc)',
    price: 110,
    cat: 'Momos & Pizza',
    emoji: '🥟',
    img: '/images/dishes/dish_paneer_steamed_momo.jpg',
    desc: 'Juicy grated fresh paneer, ginger, coriander & soft bamboo-steamed dumpling wraps',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 8,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.1,
    available: true,
    pos: 7,
  },
  {
    id: 'afghanimomo',
    name: 'Afghani Creamy Malai Momo (8 pc)',
    price: 150,
    cat: 'Momos & Pizza',
    emoji: '🔥',
    img: '/images/dishes/dish_afghani_malai_momo.jpg',
    desc: 'Rich cashew-cream, butter & white pepper marinated charred Afghani momos',
    allergens: ['Gluten', 'Dairy', 'Nuts'],
    spice: 1,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 8,
  },
  {
    id: 'schezwanmomo',
    name: 'Schezwan Tossed Momo (8 pc)',
    price: 130,
    cat: 'Momos & Pizza',
    emoji: '🌶️',
    img: '/images/dishes/dish_schezwan_tossed_momo.jpg',
    desc: 'Crispy momos wok-tossed in fiery red Sichuan chilli-garlic glaze & spring onions',
    allergens: ['Gluten'],
    spice: 3,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 9,
  },
  {
    id: 'gravymomo',
    name: 'Butter Masala Gravy Momo (8 pc)',
    price: 145,
    cat: 'Momos & Pizza',
    emoji: '🍛',
    img: '/images/dishes/dish_gravy_momo.jpg',
    desc: 'Soft momos simmered in velvety makhani tomato-butter masala topped with cream',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 10,
  },
  {
    id: 'jholmomo',
    name: 'Darjeeling Jhol Momo (8 pc)',
    price: 135,
    cat: 'Momos & Pizza',
    emoji: '🍲',
    img: '/images/dishes/dish_jhol_momo.jpg',
    desc: 'Steamed Himalayan momos swimming in tangy roasted sesame-tomato spiced jhol broth',
    allergens: ['Gluten', 'Nuts'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 11,
  },
  {
    id: 'kotheymomo',
    name: 'Pan-Seared Kothey Momo (8 pc)',
    price: 125,
    cat: 'Momos & Pizza',
    emoji: '🥟',
    img: '/images/dishes/dish_kothey_momo.jpg',
    desc: 'Half-crispy golden pan-seared bottom and pillowy steamed top with fiery chilli oil',
    allergens: ['Gluten'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 12,
  },
  {
    id: 'chillimomo',
    name: 'Chilli Garlic Dry Momo (8 pc)',
    price: 135,
    cat: 'Momos & Pizza',
    emoji: '🌶️',
    img: '/images/dishes/dish_chilli_garlic_momo.jpg',
    desc: 'Crunchy fried momos tossed with diced capsicum, onion, burnt garlic & soy chilli',
    allergens: ['Gluten'],
    spice: 3,
    prep: 9,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 13,
  },
  {
    id: 'margherita',
    name: 'Classic Cheese Margherita Pizza (7")',
    price: 145,
    cat: 'Momos & Pizza',
    emoji: '🍕',
    img: '/images/dishes/dish_margherita_pizza.jpg',
    desc: 'San Marzano style herb tomato base loaded with stretchy golden mozzarella & basil',
    allergens: ['Gluten', 'Dairy'],
    spice: 0,
    prep: 11,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 14,
  },
  {
    id: 'cornpizza',
    name: 'Golden Corn & Jalapeno Pizza (7")',
    price: 175,
    cat: 'Momos & Pizza',
    emoji: '🍕',
    img: '/images/dishes/dish_corn_jalapeno_pizza.jpg',
    desc: 'Sweet buttered corn, tangy pickled jalapenos, cheddar drizzle & Italian herbs',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 12,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 15,
  },

  // ── 2. CHAI (14 items) ──
  {
    id: 'masala',
    name: 'Masala Chai',
    price: 30,
    cat: 'Chai',
    emoji: '🍵',
    img: '/images/dishes/dish_masala_chai_1795103490050.jpg',
    desc: 'Adrak, elaichi aur kadak patti, ubalti hui',
    allergens: ['Dairy'],
    spice: 1,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.1,
    available: true,
    pos: 16,
  },
  {
    id: 'kulhad',
    name: 'Kulhad Chai',
    price: 40,
    cat: 'Chai',
    emoji: '🏺',
    img: '/images/dishes/dish_kulhad_chai_1795103489812.jpg',
    desc: 'Mitti ke kulhad mein, thodi smoky',
    allergens: ['Dairy'],
    spice: 1,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.12,
    available: true,
    pos: 17,
  },
  {
    id: 'irani',
    name: 'Irani Chai',
    price: 60,
    cat: 'Chai',
    emoji: '☕',
    img: '/images/dishes/dish_elaichi_chai.jpg',
    desc: 'Gadhi malai-wali, mawa-inspired Hyderabadi style',
    allergens: ['Dairy'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.15,
    available: true,
    pos: 18,
  },
  {
    id: 'tulsi',
    name: 'Tulsi Adrak Chai',
    price: 35,
    cat: 'Chai',
    emoji: '🌿',
    img: '/images/dishes/dish_tulsi_kadha_chai.jpg',
    desc: 'Gale ke liye badhiya — fresh tulsi aur adrak',
    allergens: ['Dairy'],
    spice: 1,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.1,
    available: true,
    pos: 19,
  },
  {
    id: 'kesarchai',
    name: 'Kesar Elaichi Kulhad Chai',
    price: 55,
    cat: 'Chai',
    emoji: '✨',
    img: '/images/dishes/dish_kesar_badam_chai.jpg',
    desc: 'Kashmiri kesar strands, crushed green elaichi aur creamy slow-brewed kulhad doodh',
    allergens: ['Dairy'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.12,
    available: true,
    pos: 20,
  },
  {
    id: 'gudchai',
    name: 'Gud Adrak Chai',
    price: 40,
    cat: 'Chai',
    emoji: '🍯',
    img: '/images/dishes/dish_adrak_chai.jpg',
    desc: 'Desi organic jaggery (gud) aur taaze kute adrak wali garma-garam immunity chai',
    allergens: ['Dairy'],
    spice: 1,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.1,
    available: true,
    pos: 21,
  },
  {
    id: 'tandoorichai',
    name: 'Smoky Tandoori Kulhad Chai',
    price: 60,
    cat: 'Chai',
    emoji: '🔥',
    img: '/images/dishes/dish_tandoori_chai_sample.jpg',
    desc: 'Lal-garam tandoori matke me sizzle karke froth ki gayi smoky karak chai',
    allergens: ['Dairy'],
    spice: 1,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.14,
    available: true,
    pos: 22,
  },
  {
    id: 'cuttingchai',
    name: 'Mumbai Cutting Kadak Chai',
    price: 25,
    cat: 'Chai',
    emoji: '🍵',
    img: '/images/dishes/dish_cutting_chai.jpg',
    desc: 'Double-strong Assam patti aur crushed ginger classic tapri glass cutting',
    allergens: ['Dairy'],
    spice: 1,
    prep: 3,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.08,
    available: true,
    pos: 23,
  },
  {
    id: 'chocochai',
    name: 'Belgian Chocolate Chai',
    price: 55,
    cat: 'Chai',
    emoji: '🍫',
    img: '/images/dishes/dish_chocolate_chai.jpg',
    desc: 'Silky cocoa infused masala chai topped with dark chocolate shavings in kulhad',
    allergens: ['Dairy'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.12,
    available: true,
    pos: 24,
  },
  {
    id: 'rosechai',
    name: 'Jaipur Rose Gulkand Chai',
    price: 55,
    cat: 'Chai',
    emoji: '🌹',
    img: '/images/dishes/dish_rose_gulkand_chai.jpg',
    desc: 'Fragrant Pushkar rose petals, sweet gulkand & cardamom blended into creamy tea',
    allergens: ['Dairy'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.12,
    available: true,
    pos: 25,
  },
  {
    id: 'paanchai',
    name: 'Banarasi Paan Flavour Chai',
    price: 50,
    cat: 'Chai',
    emoji: '🍃',
    img: '/images/dishes/dish_paan_chai.jpg',
    desc: 'Refreshing betel leaf, fennel seeds & sweet gulkand infused signature kulhad tea',
    allergens: ['Dairy'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.12,
    available: true,
    pos: 26,
  },
  {
    id: 'lemontea',
    name: 'Honey Ginger Lemon Tea',
    price: 45,
    cat: 'Chai',
    emoji: '🍋',
    img: '/images/dishes/dish_lemon_honey_tea.jpg',
    desc: 'Zesty fresh nimbu, forest honey & soothing ginger brewed light without milk',
    allergens: [],
    spice: 1,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 27,
  },
  {
    id: 'greentea',
    name: 'Himalayan Mint Green Tea',
    price: 50,
    cat: 'Chai',
    emoji: '🌿',
    img: '/images/dishes/dish_mint_green_tea.jpg',
    desc: 'Antioxidant-rich whole leaf Kangra green tea steeped with fresh garden pudina',
    allergens: [],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 28,
  },
  {
    id: 'blackcoffee',
    name: 'Filter Hot Black Coffee',
    price: 55,
    cat: 'Chai',
    emoji: '☕',
    img: '/images/dishes/dish_filter_hot_coffee.jpg',
    desc: 'Bold Chikmagalur roasted Arabica hot brew for instant focus & warmth',
    allergens: [],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 29,
  },

  // ── 3. SNACKS (14 items) ──
  {
    id: 'samosa',
    name: 'Samosa (2 pc)',
    price: 40,
    cat: 'Snacks',
    emoji: '🥟',
    img: '/images/dishes/dish_samosa_pakoda_1795103489354.jpg',
    desc: 'Aloo-matar filling, hari aur meethi chutney',
    allergens: ['Gluten'],
    spice: 2,
    prep: 5,
    section: 'Fry',
    stock: 'Aloo',
    use: 0.15,
    available: true,
    pos: 30,
  },
  {
    id: 'pakoda',
    name: 'Onion Pakoda',
    price: 80,
    cat: 'Snacks',
    emoji: '🧅',
    img: '/images/dishes/dish_onion_bhajiya.jpg',
    desc: 'Kurkura pyaz bhajiya, chaat masala upar se',
    allergens: [],
    spice: 2,
    prep: 8,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 31,
  },
  {
    id: 'bun',
    name: 'Bun Maska',
    price: 50,
    cat: 'Snacks',
    emoji: '🥐',
    img: '/images/dishes/dish_bun_maska_1796989144011.jpg',
    desc: 'Naram bun, khoob sa makhan — chai mein dubo kar',
    allergens: ['Gluten', 'Dairy'],
    spice: 0,
    prep: 4,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.1,
    available: true,
    pos: 32,
  },
  {
    id: 'sandwich',
    name: 'Veg Grilled Sandwich',
    price: 90,
    cat: 'Snacks',
    emoji: '🥪',
    img: '/images/dishes/dish_grilled_sandwich_1796989143619.jpg',
    desc: 'Aaloo, kheera, tamatar, cheese, hari chutney',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 8,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.2,
    available: true,
    pos: 33,
  },
  {
    id: 'chillipotato',
    name: 'Honey Chilli Potato',
    price: 120,
    cat: 'Snacks',
    emoji: '🍟',
    img: '/images/dishes/dish_honey_chilli_potato_1796989350927.jpg',
    desc: 'Crispy golden potato fingers glazed in sweet-spicy honey chilli sauce & roasted sesame',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Fry',
    stock: 'Aloo',
    use: 0.2,
    available: true,
    pos: 34,
  },
  {
    id: 'paneerpakoda',
    name: 'Paneer Pakoda (6 pc)',
    price: 110,
    cat: 'Snacks',
    emoji: '🧀',
    img: '/images/dishes/dish_paneer_pakoda.jpg',
    desc: 'Soft malai paneer sandwiched with mint chutney in crisp ajwain besan batter',
    allergens: ['Dairy'],
    spice: 2,
    prep: 7,
    section: 'Fry',
    stock: 'Paneer',
    use: 0.12,
    available: true,
    pos: 35,
  },
  {
    id: 'perifries',
    name: 'Peri-Peri Masala Fries',
    price: 95,
    cat: 'Snacks',
    emoji: '🍟',
    img: '/images/dishes/dish_peri_peri_fries_sample.jpg',
    desc: 'Extra-crisp golden potato fries tossed in zesty African peri-peri spice & cheese dip',
    allergens: [],
    spice: 2,
    prep: 6,
    section: 'Fry',
    stock: 'Aloo',
    use: 0.2,
    available: true,
    pos: 36,
  },
  {
    id: 'cheesecornballs',
    name: 'Crispy Cheese Corn Balls (6 pc)',
    price: 125,
    cat: 'Snacks',
    emoji: '🧀',
    img: '/images/dishes/dish_cheese_corn_balls_sample.jpg',
    desc: 'Golden panko-crusted bites oozing with molten cheddar, sweet corn & Italian herbs',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 7,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 37,
  },
  {
    id: 'breadpakoda',
    name: 'Stuffed Paneer Bread Pakoda',
    price: 55,
    cat: 'Snacks',
    emoji: '🥪',
    img: '/images/dishes/dish_bread_pakoda.jpg',
    desc: 'Spiced mashed potato & paneer slab dipped in golden gram-flour batter, served piping hot',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 6,
    section: 'Fry',
    stock: 'Bread',
    use: 0.15,
    available: true,
    pos: 38,
  },
  {
    id: 'cheesefries',
    name: 'Loaded Cheese Fries',
    price: 125,
    cat: 'Snacks',
    emoji: '🧀',
    img: '/images/dishes/dish_loaded_cheese_fries.jpg',
    desc: 'Crispy french fries drenched in warm jalapeno cheddar sauce, mayo & oregano',
    allergens: ['Dairy'],
    spice: 1,
    prep: 7,
    section: 'Fry',
    stock: 'Aloo',
    use: 0.2,
    available: true,
    pos: 39,
  },
  {
    id: 'garlicbread',
    name: 'Cheesy Pull-Apart Garlic Bread',
    price: 115,
    cat: 'Snacks',
    emoji: '🥖',
    img: '/images/dishes/dish_garlic_bread.jpg',
    desc: 'Oven-toasted herbed garlic butter baguette topped with bubbling mozzarella cheese',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 7,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.2,
    available: true,
    pos: 40,
  },
  {
    id: 'cheesenachos',
    name: 'Salsa Cheese Loaded Nachos',
    price: 120,
    cat: 'Snacks',
    emoji: '🌮',
    img: '/images/dishes/dish_cheese_nachos.jpg',
    desc: 'Crunchy tortilla chips topped with warm cheese fondue, tangy tomato salsa & olives',
    allergens: ['Dairy'],
    spice: 2,
    prep: 5,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 41,
  },
  {
    id: 'springrolls',
    name: 'Crispy Veg Spring Rolls (6 pc)',
    price: 110,
    cat: 'Snacks',
    emoji: '🥢',
    img: '/images/dishes/dish_spring_rolls.jpg',
    desc: 'Paper-thin flaky rolls filled with wok-tossed julienne veggies & glass noodles',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 42,
  },
  {
    id: 'chillipaneer',
    name: 'Dry Chilli Paneer Starter',
    price: 165,
    cat: 'Snacks',
    emoji: '🌶️',
    img: '/images/dishes/dish_chilli_paneer_dry.jpg',
    desc: 'Crisp cottage cheese cubes wok-tossed with bell peppers, green chilli & soy garlic',
    allergens: ['Dairy', 'Gluten'],
    spice: 3,
    prep: 9,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.16,
    available: true,
    pos: 43,
  },

  // ── 4. MAGGI & ROLLS (12 items) ──
  {
    id: 'maggi',
    name: 'Masala Maggi',
    price: 70,
    cat: 'Maggi & Rolls',
    emoji: '🍜',
    img: '/images/dishes/dish_maggi_noodles_1795103491472.jpg',
    desc: 'Classic, pyaz-tamatar aur thoda makhan',
    allergens: ['Gluten'],
    spice: 2,
    prep: 7,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 44,
  },
  {
    id: 'cheesemaggi',
    name: 'Cheese Maggi',
    price: 95,
    cat: 'Maggi & Rolls',
    emoji: '🧀',
    img: '/images/dishes/dish_cheese_maggi.jpg',
    desc: 'Upar se pighli hui double cheese slice',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 8,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 45,
  },
  {
    id: 'tandoorimaggi',
    name: 'Tandoori Tadka Maggi',
    price: 90,
    cat: 'Maggi & Rolls',
    emoji: '🔥',
    img: '/images/dishes/dish_butter_tadka_maggi.jpg',
    desc: 'Smoky tandoori mayo, butter-tossed veggies & double masala tapri Maggi',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 46,
  },
  {
    id: 'schezwanmaggi',
    name: 'Fiery Schezwan Maggi',
    price: 85,
    cat: 'Maggi & Rolls',
    emoji: '🌶️',
    img: '/images/dishes/dish_schezwan_maggi.jpg',
    desc: 'Spicy burnt-garlic Schezwan chutney wok-tossed with sizzling hot masala Maggi',
    allergens: ['Gluten'],
    spice: 3,
    prep: 7,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 47,
  },
  {
    id: 'paneermaggi',
    name: 'Paneer Bhurji Masala Maggi',
    price: 110,
    cat: 'Maggi & Rolls',
    emoji: '🍜',
    img: '/images/dishes/dish_paneer_masala_maggi.jpg',
    desc: 'Protein-packed spiced malai paneer bhurji folded into buttery mountain-style Maggi',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 48,
  },
  {
    id: 'cornmaggi',
    name: 'Sweet Corn Butter Maggi',
    price: 90,
    cat: 'Maggi & Rolls',
    emoji: '🌽',
    img: '/images/dishes/dish_corn_butter_maggi.jpg',
    desc: 'Golden American sweet corn, Amul butter cube, black pepper & creamy masala Maggi',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 7,
    section: 'Tawa',
    stock: 'Maggi',
    use: 1,
    available: true,
    pos: 49,
  },
  {
    id: 'paneerroll',
    name: 'Paneer Roll',
    price: 110,
    cat: 'Maggi & Rolls',
    emoji: '🌯',
    img: '/images/dishes/dish_paneer_roll_1795103490434.jpg',
    desc: 'Tawa-seka paratha, tandoori paneer aur mint sauce',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: 'Paneer',
    use: 0.15,
    available: true,
    pos: 50,
  },
  {
    id: 'vegroll',
    name: 'Crispy Veg Frankie Roll',
    price: 90,
    cat: 'Maggi & Rolls',
    emoji: '🌯',
    img: '/images/dishes/dish_veg_kathi_roll.jpg',
    desc: 'Flaky lachha paratha rolled with crunchy veggies, pickled onions & mint mayo',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 51,
  },
  {
    id: 'cheeseroll',
    name: 'Double Cheese Burst Kathi Roll',
    price: 125,
    cat: 'Maggi & Rolls',
    emoji: '🧀',
    img: '/images/dishes/dish_double_cheese_roll.jpg',
    desc: 'Melted cheddar & mozzarella generously rolled inside crisp spiced veggie paratha',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 52,
  },
  {
    id: 'soyaroll',
    name: 'Smoky Soya Chaap Roll',
    price: 120,
    cat: 'Maggi & Rolls',
    emoji: '🌯',
    img: '/images/dishes/dish_soya_chaap_roll.jpg',
    desc: 'Char-grilled tandoori soya chaap strips, laccha pyaz, chaat masala & green chutney',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 53,
  },
  {
    id: 'manchurianroll',
    name: 'Desi Manchurian Kathi Roll',
    price: 115,
    cat: 'Maggi & Rolls',
    emoji: '🌯',
    img: '/images/dishes/dish_manchurian_roll.jpg',
    desc: 'Crispy veg manchurian balls smashed with spicy garlic sauce inside warm roti wrap',
    allergens: ['Gluten'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 54,
  },
  {
    id: 'alooroll',
    name: 'Chatpata Aloo Tikki Roll',
    price: 85,
    cat: 'Maggi & Rolls',
    emoji: '🌯',
    img: '/images/dishes/dish_aloo_masala_roll.jpg',
    desc: 'Golden spiced potato patty, crunchy cabbage slaw, tamarind & pudina chutney wrap',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: 'Aloo',
    use: 0.15,
    available: true,
    pos: 55,
  },

  // ── 5. STREET CHAAT & PAV (12 items) ──
  {
    id: 'vadapav',
    name: 'Vada Pav',
    price: 45,
    cat: 'Street Chaat & Pav',
    emoji: '🍔',
    img: '/images/dishes/dish_vadapav_sandwich_1795103490000.jpg',
    desc: 'Mumbai-style, teekha lasun chutney aur mirchi',
    allergens: ['Gluten'],
    spice: 3,
    prep: 6,
    section: 'Fry',
    stock: 'Bread',
    use: 0.1,
    available: true,
    pos: 56,
  },
  {
    id: 'cheesevadapav',
    name: 'Cheese Butter Vada Pav',
    price: 65,
    cat: 'Street Chaat & Pav',
    emoji: '🧀',
    img: '/images/dishes/dish_cheese_vada_pav.jpg',
    desc: 'Amul butter-toasted pav stuffed with hot batata vada, melted cheese & dry garlic chutney',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 6,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.1,
    available: true,
    pos: 57,
  },
  {
    id: 'pavbhaji',
    name: 'Mumbai Butter Pav Bhaji',
    price: 110,
    cat: 'Street Chaat & Pav',
    emoji: '🍛',
    img: '/images/dishes/dish_pav_bhaji_sample.jpg',
    desc: 'Slow-mashed spiced tomato-veggie bhaji topped with melting butter & 2 toasted pav',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.15,
    available: true,
    pos: 58,
  },
  {
    id: 'cheesepavbhaji',
    name: 'Cheese Overload Pav Bhaji',
    price: 135,
    cat: 'Street Chaat & Pav',
    emoji: '🧀',
    img: '/images/dishes/dish_cheese_pav_bhaji.jpg',
    desc: 'Rich butter pav bhaji crowned with a mountain of grated processed cheese & lemon',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.15,
    available: true,
    pos: 59,
  },
  {
    id: 'dabeli',
    name: 'Kutchi Butter Masala Dabeli',
    price: 55,
    cat: 'Street Chaat & Pav',
    emoji: '🍔',
    img: '/images/dishes/dish_kutchi_dabeli.jpg',
    desc: 'Sweet-spicy potato filling, roasted masala peanuts, pomegranate & crunchy nylon sev',
    allergens: ['Gluten', 'Nuts'],
    spice: 2,
    prep: 5,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.1,
    available: true,
    pos: 60,
  },
  {
    id: 'samosachaat',
    name: 'Dahi Chole Samosa Chaat',
    price: 75,
    cat: 'Street Chaat & Pav',
    emoji: '🥣',
    img: '/images/dishes/dish_samosa_chaat.jpg',
    desc: 'Crushed crisp samosa topped with spiced chole, sweet dahi, chutneys & golden sev',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 5,
    section: 'Tawa',
    stock: 'Aloo',
    use: 0.15,
    available: true,
    pos: 61,
  },
  {
    id: 'alootikkichaat',
    name: 'Banarasi Aloo Tikki Chaat',
    price: 80,
    cat: 'Street Chaat & Pav',
    emoji: '🥘',
    img: '/images/dishes/dish_aloo_tikki_chaat.jpg',
    desc: 'Desi ghee crispy aloo tikki, matar gravy, saunth, pudina & fresh pomegranate seeds',
    allergens: ['Dairy'],
    spice: 2,
    prep: 6,
    section: 'Tawa',
    stock: 'Aloo',
    use: 0.18,
    available: true,
    pos: 62,
  },
  {
    id: 'papdichaat',
    name: 'Dahi Bhalla Papdi Chaat',
    price: 85,
    cat: 'Street Chaat & Pav',
    emoji: '🥣',
    img: '/images/dishes/dish_dahi_papdi_chaat.jpg',
    desc: 'Soft lentil bhalla, crisp papdi, chilled sweet curd & roasted jeera masala',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 5,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 63,
  },
  {
    id: 'panipuri',
    name: 'Crispy Golgappe (6 pc)',
    price: 50,
    cat: 'Street Chaat & Pav',
    emoji: '🟢',
    img: '/images/dishes/dish_golgappe_chaat_sample.jpg',
    desc: 'Crunchy suji-atta puris with chilled pudina teekha & khatta-meetha imli pani',
    allergens: ['Gluten'],
    spice: 3,
    prep: 4,
    section: 'Chai counter',
    stock: 'Aloo',
    use: 0.08,
    available: true,
    pos: 64,
  },
  {
    id: 'bhelpuri',
    name: 'Juhu Beach Bhel Puri',
    price: 60,
    cat: 'Street Chaat & Pav',
    emoji: '🥗',
    img: '/images/dishes/dish_bhel_puri.jpg',
    desc: 'Puffed rice, raw mango, onions, peanuts, tangy chutneys & crunchy sev tossed fresh',
    allergens: ['Gluten', 'Nuts'],
    spice: 2,
    prep: 4,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 65,
  },
  {
    id: 'sevpuri',
    name: 'Mumbai Khatti-Meethi Sev Puri',
    price: 65,
    cat: 'Street Chaat & Pav',
    emoji: '🍘',
    img: '/images/dishes/dish_sev_puri.jpg',
    desc: '6 flat crispy puris loaded with spiced potato, trio of chutneys & fine golden sev',
    allergens: ['Gluten'],
    spice: 2,
    prep: 4,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 66,
  },
  {
    id: 'cholekulche',
    name: 'Delhi Butter Chole Kulche',
    price: 95,
    cat: 'Street Chaat & Pav',
    emoji: '🫓',
    img: '/images/dishes/dish_chole_kulche.jpg',
    desc: 'Tangy matar chole garnished with ginger juliennes & 2 soft Amul-buttered kulchas',
    allergens: ['Gluten', 'Dairy'],
    spice: 2,
    prep: 7,
    section: 'Tawa',
    stock: 'Bread',
    use: 0.15,
    available: true,
    pos: 67,
  },

  // ── 6. NOODLES & PASTA (10 items) ──
  {
    id: 'hakkanoodles',
    name: 'Street Style Veg Hakka Noodles',
    price: 120,
    cat: 'Noodles & Pasta',
    emoji: '🍝',
    img: '/images/dishes/dish_hakka_noodles_sample.jpg',
    desc: 'Smoky high-flame wok-tossed noodles with crisp cabbage, bell peppers & spring onions',
    allergens: ['Gluten'],
    spice: 2,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 68,
  },
  {
    id: 'vegchowmein',
    name: 'Desi Thela Veg Chowmein',
    price: 105,
    cat: 'Noodles & Pasta',
    emoji: '🍜',
    img: '/images/dishes/dish_veg_chowmein.jpg',
    desc: 'Nostalgic street-style dark soy, vinegar & green chilli wok-fried veg chowmein',
    allergens: ['Gluten'],
    spice: 2,
    prep: 8,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 69,
  },
  {
    id: 'schezwannoodles',
    name: 'Triple Schezwan Noodles',
    price: 135,
    cat: 'Noodles & Pasta',
    emoji: '🌶️',
    img: '/images/dishes/dish_schezwan_noodles.jpg',
    desc: 'Spicy red Sichuan pepper noodles topped with crunchy fried noodles & garlic glaze',
    allergens: ['Gluten'],
    spice: 3,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 70,
  },
  {
    id: 'chilligarlicnoodles',
    name: 'Burnt Chilli Garlic Noodles',
    price: 130,
    cat: 'Noodles & Pasta',
    emoji: '🧄',
    img: '/images/dishes/dish_chilli_garlic_noodles.jpg',
    desc: 'Aromatic roasted garlic chips, crushed red chillies & crisp veggies tossed with noodles',
    allergens: ['Gluten'],
    spice: 3,
    prep: 9,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 71,
  },
  {
    id: 'whitesaucepasta',
    name: 'Creamy Alfredo White Sauce Pasta',
    price: 155,
    cat: 'Noodles & Pasta',
    emoji: '🍝',
    img: '/images/dishes/dish_white_sauce_pasta_sample.jpg',
    desc: 'Al dente penne coated in rich garlic parmesan cream sauce with broccoli, corn & olives',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 72,
  },
  {
    id: 'redsaucepasta',
    name: 'Arrabbiata Red Sauce Pasta',
    price: 145,
    cat: 'Noodles & Pasta',
    emoji: '🍅',
    img: '/images/dishes/dish_red_sauce_pasta.jpg',
    desc: 'Zesty slow-simmered basil tomato sauce, roasted garlic, chilli flakes & herbs',
    allergens: ['Gluten'],
    spice: 2,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 73,
  },
  {
    id: 'pinksaucepasta',
    name: 'Rose Pink Sauce Mix Pasta',
    price: 160,
    cat: 'Noodles & Pasta',
    emoji: '🍝',
    img: '/images/dishes/dish_pink_sauce_pasta.jpg',
    desc: 'Best of both worlds — tangy Italian tomato blended with silky cream & melted cheese',
    allergens: ['Gluten', 'Dairy'],
    spice: 1,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 74,
  },
  {
    id: 'macncheese',
    name: 'Baked Truffle Mac & Cheese',
    price: 170,
    cat: 'Noodles & Pasta',
    emoji: '🧀',
    img: '/images/dishes/dish_mac_and_cheese.jpg',
    desc: 'Ultra-gooey three-cheese elbow macaroni baked with golden herb breadcrumb crust',
    allergens: ['Gluten', 'Dairy'],
    spice: 0,
    prep: 11,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 75,
  },
  {
    id: 'vegmanchurian',
    name: 'Crispy Veg Manchurian Bowl',
    price: 135,
    cat: 'Noodles & Pasta',
    emoji: '🥢',
    img: '/images/dishes/dish_veg_manchurian_sample.jpg',
    desc: 'Golden veggie dumplings tossed in glossy ginger-garlic soy gravy with bell peppers',
    allergens: ['Gluten'],
    spice: 2,
    prep: 9,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 76,
  },
  {
    id: 'friedricemanchurian',
    name: 'Wok Fried Rice & Manchurian Bowl',
    price: 165,
    cat: 'Noodles & Pasta',
    emoji: '🍚',
    img: '/images/dishes/dish_fried_rice_manchurian.jpg',
    desc: 'Aromatic street-style veg fried rice paired with saucy hot veg manchurian gravy',
    allergens: ['Gluten'],
    spice: 2,
    prep: 10,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 77,
  },

  // ── 7. COLD (12 items) ──
  {
    id: 'coldcoffee',
    name: 'Cold Coffee',
    price: 110,
    cat: 'Cold',
    emoji: '🧋',
    img: '/images/dishes/dish_cold_beverages_1795103491107.jpg',
    desc: 'Gadhi, upar se thoda cocoa powder',
    allergens: ['Dairy'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.2,
    available: true,
    pos: 78,
  },
  {
    id: 'nimbu',
    name: 'Nimbu Soda',
    price: 50,
    cat: 'Cold',
    emoji: '🍋',
    img: '/images/dishes/dish_nimbu_icetea_1796989149117.jpg',
    desc: 'Sweet, salted ya mix — barf ke saath',
    allergens: [],
    spice: 0,
    prep: 2,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 79,
  },
  {
    id: 'oreoshake',
    name: 'Belgian Chocolate Oreo Shake',
    price: 130,
    cat: 'Cold',
    emoji: '🥤',
    img: '/images/dishes/dish_oreo_shake_1796989144766.jpg',
    desc: 'Crunchy Oreo crumble, dark chocolate ganache aur whipped cream shake',
    allergens: ['Dairy', 'Gluten'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.2,
    available: true,
    pos: 80,
  },
  {
    id: 'icetea',
    name: 'Peach Lemon Iced Tea',
    price: 80,
    cat: 'Cold',
    emoji: '🍹',
    img: '/images/dishes/dish_peach_iced_tea.jpg',
    desc: 'Thandi brewed Darjeeling tea, peach twist aur fresh pudina leaves',
    allergens: [],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 81,
  },
  {
    id: 'mangolassi',
    name: 'Alphonso Mango Kesar Lassi',
    price: 95,
    cat: 'Cold',
    emoji: '🥭',
    img: '/images/dishes/dish_mango_lassi_sample.jpg',
    desc: 'Thick churned sweet curd blended with Ratnagiri Alphonso mango & pistachio',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.15,
    available: true,
    pos: 82,
  },
  {
    id: 'virginmojito',
    name: 'Fresh Mint Virgin Mojito',
    price: 90,
    cat: 'Cold',
    emoji: '🍹',
    img: '/images/dishes/dish_virgin_mojito_sample.jpg',
    desc: 'Muddled garden mint, zesty lime wedges, crushed ice & sparkling chilled fizz',
    allergens: [],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 83,
  },
  {
    id: 'hazelnutcoffee',
    name: 'Roasted Hazelnut Cold Coffee',
    price: 135,
    cat: 'Cold',
    emoji: '🧋',
    img: '/images/dishes/dish_hazelnut_cold_coffee.jpg',
    desc: 'Velvety espresso blended with toasted Italian hazelnut syrup & creamy ice cream',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.2,
    available: true,
    pos: 84,
  },
  {
    id: 'kitkatshake',
    name: 'Crunchy KitKat Thick Shake',
    price: 135,
    cat: 'Cold',
    emoji: '🥤',
    img: '/images/dishes/dish_kitkat_shake.jpg',
    desc: 'Crispy wafer KitKat bars blitzed into thick chocolate ice-cream shake',
    allergens: ['Dairy', 'Gluten'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.2,
    available: true,
    pos: 85,
  },
  {
    id: 'chocoshake',
    name: 'Dark Belgian Choco Brownie Shake',
    price: 145,
    cat: 'Cold',
    emoji: '🍫',
    img: '/images/dishes/dish_belgian_choco_shake.jpg',
    desc: 'Indulgent fudgy brownie chunks blended with 70% dark chocolate & cold milk',
    allergens: ['Dairy', 'Gluten'],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.2,
    available: true,
    pos: 86,
  },
  {
    id: 'strawberryshake',
    name: 'Mahabaleshwar Strawberry Shake',
    price: 120,
    cat: 'Cold',
    emoji: '🍓',
    img: '/images/dishes/dish_strawberry_shake.jpg',
    desc: 'Fresh berry compote swirled with chilled vanilla cream & chilled milk',
    allergens: ['Dairy'],
    spice: 0,
    prep: 4,
    section: 'Chai counter',
    stock: 'Doodh',
    use: 0.18,
    available: true,
    pos: 87,
  },
  {
    id: 'watermelonmojito',
    name: 'Chilled Watermelon Mint Cooler',
    price: 95,
    cat: 'Cold',
    emoji: '🍉',
    img: '/images/dishes/dish_watermelon_mojito.jpg',
    desc: 'Juicy crushed watermelon, kala namak, mint leaves & bubbly lemon cooler',
    allergens: [],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 88,
  },
  {
    id: 'masalashikanji',
    name: 'Banarasi Masala Shikanji',
    price: 55,
    cat: 'Cold',
    emoji: '🍋',
    img: '/images/dishes/dish_masala_shikanji.jpg',
    desc: 'Hand-roasted cumin, black salt, fresh lemon juice & crushed ice street refresher',
    allergens: [],
    spice: 1,
    prep: 2,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 89,
  },

  // ── 8. MEETHA (10 items) ──
  {
    id: 'jalebi',
    name: 'Jalebi (100 g)',
    price: 60,
    cat: 'Meetha',
    emoji: '🥨',
    img: '/images/dishes/dish_indian_sweets_1795103491377.jpg',
    desc: 'Garma-garam, kesar chashni mein dubi',
    allergens: ['Gluten'],
    spice: 0,
    prep: 3,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 90,
  },
  {
    id: 'gulab',
    name: 'Gulab Jamun (2 pc)',
    price: 60,
    cat: 'Meetha',
    emoji: '🟤',
    img: '/images/dishes/dish_gulab_jamun_1796989144884.jpg',
    desc: 'Naram khoya ke, elaichi chashni mein',
    allergens: ['Dairy', 'Gluten'],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 91,
  },
  {
    id: 'rabrijalebi',
    name: 'Kesar Rabri Jalebi',
    price: 95,
    cat: 'Meetha',
    emoji: '🍯',
    img: '/images/dishes/dish_rabri_jalebi.jpg',
    desc: 'Kurkuri garma-garam jalebi ke upar thandi malaidar kesar pista rabri',
    allergens: ['Dairy', 'Gluten'],
    spice: 0,
    prep: 4,
    section: 'Fry',
    stock: '',
    use: 0,
    available: true,
    pos: 92,
  },
  {
    id: 'browniesundae',
    name: 'Sizzling Walnut Brownie Sundae',
    price: 135,
    cat: 'Meetha',
    emoji: '🍫',
    img: '/images/dishes/dish_choco_brownie_sample.jpg',
    desc: 'Warm fudgy dark chocolate walnut brownie topped with melting vanilla scoop & fudge',
    allergens: ['Gluten', 'Dairy', 'Nuts'],
    spice: 0,
    prep: 5,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 93,
  },
  {
    id: 'rasmalai',
    name: 'Royal Kesar Pista Rasmalai (2 pc)',
    price: 90,
    cat: 'Meetha',
    emoji: '🍮',
    img: '/images/dishes/dish_rasmalai_sweet_sample.jpg',
    desc: 'Pillow-soft chenna discs soaked in chilled saffron-pistachio milk & rose petals',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 94,
  },
  {
    id: 'malaikulfi',
    name: 'Matka Malai Kulfi',
    price: 70,
    cat: 'Meetha',
    emoji: '🍨',
    img: '/images/dishes/dish_malai_kulfi.jpg',
    desc: 'Slow-reduced creamy khoya kulfi served in chilled terracotta pot with pistachios',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 2,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 95,
  },
  {
    id: 'gajarhalwa',
    name: 'Desi Ghee Gajar Ka Halwa',
    price: 100,
    cat: 'Meetha',
    emoji: '🥕',
    img: '/images/dishes/dish_gajar_halwa.jpg',
    desc: 'Winter-special slow-roasted red carrots cooked in pure ghee, khoya & toasted cashews',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 4,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 96,
  },
  {
    id: 'moonghalwa',
    name: 'Shahi Moong Dal Halwa',
    price: 110,
    cat: 'Meetha',
    emoji: '✨',
    img: '/images/dishes/dish_moong_dal_halwa.jpg',
    desc: 'Golden slow-bhuna moong dal halwa enriched with saffron, desi ghee & almond slivers',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 4,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 97,
  },
  {
    id: 'chocolava',
    name: 'Molten Choco Lava Cake',
    price: 95,
    cat: 'Meetha',
    emoji: '🧁',
    img: '/images/dishes/dish_choco_lava_cake.jpg',
    desc: 'Warm freshly baked chocolate sponge with an irresistible flowing dark ganache center',
    allergens: ['Gluten', 'Dairy'],
    spice: 0,
    prep: 5,
    section: 'Tawa',
    stock: '',
    use: 0,
    available: true,
    pos: 98,
  },
  {
    id: 'kulhadkheer',
    name: 'Thandi Kulhad Badam Kheer',
    price: 80,
    cat: 'Meetha',
    emoji: '🏺',
    img: '/images/dishes/dish_kulhad_kheer.jpg',
    desc: 'Creamy slow-simmered basmati rice kheer with cardamom, saffron & roasted almonds',
    allergens: ['Dairy', 'Nuts'],
    spice: 0,
    prep: 3,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: true,
    pos: 99,
  },
];

export const DEFAULT_MENU_IMAGES: Record<string, string> = Object.fromEntries(
  SEED_MENU.filter((m) => Boolean(m.img)).map((m) => [m.id, m.img as string])
);

const DEFAULT_CAT_IMAGES: Record<string, string> = {
  'Momos & Pizza': '/images/dishes/dish_steamed_momo_1796116596401.jpg',
  Chai: '/images/dishes/dish_masala_chai_1795103490050.jpg',
  Snacks: '/images/dishes/dish_samosa_pakoda_1795103489354.jpg',
  'Maggi & Rolls': '/images/dishes/dish_maggi_noodles_1795103491472.jpg',
  'Street Chaat & Pav': '/images/dishes/dish_pav_bhaji_sample.jpg',
  'Noodles & Pasta': '/images/dishes/dish_hakka_noodles_sample.jpg',
  Cold: '/images/dishes/dish_cold_beverages_1795103491107.jpg',
  Meetha: '/images/dishes/dish_indian_sweets_1795103491377.jpg',
};

const FALLBACK_DISH_IMAGE = '/images/dishes/panda_momo_menu_banner_1795084064699.jpg';

/**
 * Resolves any menu item image URL to a production-safe path under `/images/dishes/`,
 * automatically migrating legacy `/src/assets/images/...`, deleted `.svg`, or duplicated
 * seed paths while preserving custom admin `data:image/...` or `https://...` uploads.
 */
export function resolveDishImageUrl(
  rawImg: string | undefined,
  itemId?: string,
  cat?: string
): string {
  const existing = typeof rawImg === 'string' ? rawImg.trim() : '';
  const canonicalForId = itemId ? DEFAULT_MENU_IMAGES[itemId] : undefined;

  if (existing) {
    if (/^(data:image\/|https?:\/\/|blob:)/i.test(existing)) {
      return existing;
    }
    if (canonicalForId && (existing.startsWith('/src/assets/images/') || existing.startsWith('/images/dishes/'))) {
      return canonicalForId;
    }
    if (existing.startsWith('/src/assets/images/')) {
      const filename = existing.slice('/src/assets/images/'.length);
      return filename ? `/images/dishes/${filename}` : FALLBACK_DISH_IMAGE;
    }
    if (existing.startsWith('/images/dishes/')) {
      if (existing.toLowerCase().endsWith('.svg')) {
        return (
          canonicalForId ??
          (cat ? DEFAULT_CAT_IMAGES[cat] : undefined) ??
          FALLBACK_DISH_IMAGE
        );
      }
      return existing;
    }
    return existing;
  }

  return (
    canonicalForId ??
    (cat ? DEFAULT_CAT_IMAGES[cat] : undefined) ??
    FALLBACK_DISH_IMAGE
  );
}

export function backfillMenuImages(menu: MenuItem[]): MenuItem[] {
  const presentIds = new Set(menu.map((m) => m.id));
  const hasObsoleteSvgDraft = menu.some(
    (m) =>
      typeof m.img === 'string' &&
      m.img.startsWith('/images/dishes/') &&
      m.img.toLowerCase().endsWith('.svg')
  );

  if (hasObsoleteSvgDraft) {
    const seedIds = new Set(SEED_MENU.map((m) => m.id));
    const preservedCustom = menu.filter(
      (m) =>
        !seedIds.has(m.id) &&
        typeof m.img === 'string' &&
        /^(data:image\/|https?:\/\/|blob:)/i.test(m.img.trim())
    );
    return [
      ...SEED_MENU.map((m) => ({ ...m, allergens: [...m.allergens] })),
      ...preservedCustom,
    ];
  }

  const shouldUpgradeLegacySeed =
    menu.length >= 15 &&
    menu.length < SEED_MENU.length &&
    presentIds.has('momo') &&
    presentIds.has('masala');

  const combined = shouldUpgradeLegacySeed
    ? [
        ...menu,
        ...SEED_MENU.filter((m) => !presentIds.has(m.id)).map((m) => ({
          ...m,
          allergens: [...m.allergens],
        })),
      ]
    : menu;

  return combined.map((item) => {
    const resolved = resolveDishImageUrl(item.img, item.id, item.cat);
    if (item.img === resolved) return item;
    return { ...item, img: resolved };
  });
}

export const SEED_STOCK: StockItem[] = [
  { name: 'Doodh', qty: 5, max: 40, unit: 'L' },
  { name: 'Bread', qty: 14, max: 30, unit: 'pkt' },
  { name: 'Aloo', qty: 18, max: 25, unit: 'kg' },
  { name: 'Maggi', qty: 40, max: 80, unit: 'pkt' },
  { name: 'Paneer', qty: 6, max: 10, unit: 'kg' },
];

// Live menu registry so byId() always reflects edits/deletions
let liveMenuMap = new Map<string, MenuItem>(SEED_MENU.map((m) => [m.id, m]));

export function setMenu(menu: MenuItem[]): void {
  liveMenuMap = new Map(menu.map((m) => [m.id, m]));
}

export function byId(id: string, menu?: MenuItem[]): MenuItem {
  if (menu) {
    const found = menu.find((m) => m.id === id);
    if (found) return found;
  } else {
    const found = liveMenuMap.get(id);
    if (found) return found;
  }
  return {
    id,
    name: '(removed item)',
    price: 0,
    cat: '',
    emoji: '🍽️',
    desc: '',
    allergens: [],
    spice: 0,
    prep: 5,
    section: 'Chai counter',
    stock: '',
    use: 0,
    available: false,
    pos: 999,
  };
}

export function nid(): number {
  return Date.now() * 100 + Math.floor(Math.random() * 100);
}

export function shortId(id: number): number {
  return id < 10000 ? id : id % 10000;
}

export function fmt(n: number): string {
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function fmtMMSS(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function agoMin(ts: number, now: number): number {
  return Math.max(0, Math.floor((now - ts) / 60000));
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function catsOf(menu: MenuItem[], onlyAvailable = false): string[] {
  const items = onlyAvailable ? menu.filter((m) => m.available) : menu;
  const present = new Set(items.map((m) => m.cat).filter(Boolean));
  const ordered = DEFAULT_CATS.filter((c) => present.has(c));
  const custom = Array.from(present).filter((c) => !DEFAULT_CATS.includes(c));
  return [...ordered, ...custom];
}

export function halfPrice(fullPrice: number): number {
  return Math.max(10, Math.round(fullPrice * 0.6));
}

export function linePrice(line: Line, menu?: MenuItem[]): number {
  if (line.deal) return DEAL_PRICE * line.qty;
  const item = byId(line.itemId, menu);
  const unit = line.size === 'half' ? halfPrice(item.price) : item.price;
  return unit * line.qty;
}

export function formatLineTitle(line: Line, menu?: MenuItem[]): string {
  const item = byId(line.itemId, menu);
  const sizeBadge = line.size === 'half' ? ' (Half Plate)' : '';
  const dealBadge = line.deal ? ' (Deal)' : '';
  return `${item.name}${sizeBadge}${dealBadge}`;
}

export const BESTSELLER_IDS: ReadonlyArray<string> = [
  'kulhad',
  'momo',
  'kurkuremomo',
  'frymomo',
  'pizza',
  'paneermomo',
  'paneerpizza',
  'masala',
  'kesarchai',
  'samosa',
  'chillipotato',
  'cheesemaggi',
  'paneerroll',
  'coldcoffee',
  'oreoshake',
  'jalebi',
  'rabrijalebi',
];

export function isBestsellerDish(item: MenuItem): boolean {
  if (BESTSELLER_IDS.includes(item.id)) return true;
  if (item.cat.toLowerCase().includes('momo')) return true;
  return item.pos <= 1;
}

export function supportsHalfPortion(item: MenuItem): boolean {
  if (item.price < 45) return false;
  return item.cat !== 'Chai' && item.cat !== 'Cold';
}

export function dishCaloriesEst(item: MenuItem): number {
  const map: Record<string, number> = {
    momo: 280,
    kurkuremomo: 390,
    frymomo: 350,
    pizza: 490,
    paneermomo: 360,
    cheesemomo: 340,
    paneerpizza: 540,
    masala: 110,
    kulhad: 125,
    irani: 165,
    tulsi: 95,
    kesarchai: 145,
    gudchai: 115,
    samosa: 260,
    pakoda: 290,
    vadapav: 280,
    bun: 210,
    sandwich: 320,
    chillipotato: 340,
    paneerpakoda: 330,
    maggi: 310,
    cheesemaggi: 390,
    tandoorimaggi: 360,
    paneerroll: 420,
    vegroll: 340,
    coldcoffee: 230,
    nimbu: 65,
    oreoshake: 380,
    icetea: 110,
    jalebi: 295,
    gulab: 270,
    rabrijalebi: 385,
  };
  return map[item.id] ?? Math.max(90, Math.round(item.price * 3.8));
}

export const MENU_CUSTOM_TAGS: Record<string, string[]> = {
  Chai: ['Kadak Adrak', 'Kam Cheeni', 'Extra Elaichi', 'Ubaal Ke Garam'],
  Snacks: ['Extra Lal Chutney', 'Hari Pudina Chutney', 'Extra Crispy', 'Less Spicy'],
  'Maggi & Rolls': ['Extra Schezwan', 'Garlic Mayo Dip', 'Less Spicy', 'Extra Butter'],
  'Street Chaat & Pav': ['Extra Butter', 'Extra Sev & Dahi', 'Teekha Pani', 'No Onion'],
  'Noodles & Pasta': ['Extra Cheese', 'Extra Schezwan', 'Less Spicy', 'Extra Garlic'],
  Cold: ['Less Ice', 'Extra Strong', 'Kala Namak Masala'],
  Meetha: ['Garma-Garam', 'Kam Chashni', 'Extra Kesar'],
  default: ['Extra Lal Chutney', 'Garlic Mayo Dip', 'Less Spicy', 'Extra Hot'],
};

export function customTagsForDish(item: MenuItem): string[] {
  return MENU_CUSTOM_TAGS[item.cat] ?? MENU_CUSTOM_TAGS.default;
}

export function dishPairingItem(item: MenuItem, menu: MenuItem[]): MenuItem | null {
  const avail = menu.filter((m) => m.available && m.id !== item.id);
  if (avail.length === 0) return null;
  const pick = (id: string) => avail.find((m) => m.id === id) ?? null;

  if (
    item.cat === 'Snacks' ||
    item.cat === 'Maggi & Rolls' ||
    item.cat === 'Street Chaat & Pav'
  ) {
    return pick('kulhad') ?? pick('masala') ?? pick('coldcoffee');
  }
  if (item.cat === 'Noodles & Pasta') {
    return pick('virginmojito') ?? pick('coldcoffee') ?? pick('icetea');
  }
  if (item.cat === 'Chai') {
    return pick('samosa') ?? pick('bun') ?? pick('pakoda');
  }
  if (item.cat === 'Cold') {
    return pick('cheesemaggi') ?? pick('paneerroll') ?? pick('samosa');
  }
  if (item.cat === 'Meetha') {
    return pick('masala') ?? pick('kulhad');
  }
  return pick('kulhad') ?? avail[0] ?? null;
}

export interface MenuComboPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  itemIds: [string, string];
}

export interface ResolvedMenuCombo {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  items: [MenuItem, MenuItem];
  totalPrice: number;
  prepMin: number;
}

export const MENU_COMBOS: ReadonlyArray<MenuComboPreset> = [
  {
    id: 'combo-kulhad-samosa',
    title: 'Kulhad Adda Duo',
    subtitle: 'Smoky Kulhad Chai + 2 Garam Aloo Samosa',
    badge: '🔥 #1 Bestseller',
    itemIds: ['kulhad', 'samosa'],
  },
  {
    id: 'combo-momo-masala',
    title: 'Panda Signature Duo',
    subtitle: 'Veg Steamed Momo (8 pc) + Kadak Masala Chai',
    badge: '🥟 House Special',
    itemIds: ['momo', 'masala'],
  },
  {
    id: 'combo-kurkure-coffee',
    title: 'Crunchy Momo & Brew',
    subtitle: 'Kurkure Momo (8 pc) + Thick Cafe Cold Coffee',
    badge: '⚡ Youth Hit',
    itemIds: ['kurkuremomo', 'coldcoffee'],
  },
  {
    id: 'combo-maggi-coffee',
    title: 'Campus Chill Combo',
    subtitle: 'Cheese Maggi + Thick Frothy Cold Coffee',
    badge: '🧀 Cheesy Pair',
    itemIds: ['cheesemaggi', 'coldcoffee'],
  },
  {
    id: 'combo-roll-nimbu',
    title: 'Tandoori Roll Meal',
    subtitle: 'Loaded Paneer Roll + Fresh Nimbu Shikanji',
    badge: '🌯 Filling Meal',
    itemIds: ['paneerroll', 'nimbu'],
  },
  {
    id: 'combo-chai-bun',
    title: 'Irani Subah Classic',
    subtitle: 'Adrak Masala Chai + Makhan Tawa Bun Maska',
    badge: '☕ Morning Classic',
    itemIds: ['masala', 'bun'],
  },
  {
    id: 'combo-tandoori-mojito',
    title: 'Smoky Momo & Mojito',
    subtitle: 'Paneer Tandoori Momo + Fresh Mint Virgin Mojito',
    badge: '🔥 Smoky Feast',
    itemIds: ['paneermomo', 'virginmojito'],
  },
  {
    id: 'combo-pizza-oreo',
    title: 'Pizza Party Duo',
    subtitle: 'Cheese Veggie Pizza (7") + Belgian Oreo Shake',
    badge: '🍕 Crowd Fave',
    itemIds: ['pizza', 'oreoshake'],
  },
  {
    id: 'combo-paneerpizza-fries',
    title: 'Cheesy Pizza & Fries Box',
    subtitle: 'Tandoori Paneer Pizza + Peri-Peri Masala Fries',
    badge: '🍟 Mega Treat',
    itemIds: ['paneerpizza', 'perifries'],
  },
  {
    id: 'combo-pavbhaji-lassi',
    title: 'Mumbai Chowpatty Feast',
    subtitle: 'Mumbai Butter Pav Bhaji + Alphonso Mango Lassi',
    badge: '🍛 Street King',
    itemIds: ['pavbhaji', 'mangolassi'],
  },
  {
    id: 'combo-vadapav-cutting',
    title: 'Tapri Express Pair',
    subtitle: 'Mumbai Vada Pav + Cutting Kadak Chai',
    badge: '⚡ 5-Min Bite',
    itemIds: ['vadapav', 'cuttingchai'],
  },
  {
    id: 'combo-hakka-manchurian',
    title: 'Desi Chinese Box',
    subtitle: 'Veg Hakka Noodles + Crispy Veg Manchurian',
    badge: '🥢 Wok Special',
    itemIds: ['hakkanoodles', 'vegmanchurian'],
  },
  {
    id: 'combo-pasta-garlicbread',
    title: 'Italian Cafe Date',
    subtitle: 'White Sauce Alfredo Pasta + Cheesy Garlic Bread',
    badge: '🍝 Creamy Combo',
    itemIds: ['whitesaucepasta', 'garlicbread'],
  },
  {
    id: 'combo-cholekulche-shikanji',
    title: 'Delhi Lunch Box',
    subtitle: 'Delhi Butter Chole Kulche + Masala Shikanji',
    badge: '🫓 Desi Comfort',
    itemIds: ['cholekulche', 'masalashikanji'],
  },
  {
    id: 'combo-tandoorichai-pakoda',
    title: 'Barish Special Adda',
    subtitle: 'Smoky Tandoori Chai + Crispy Onion Pakoda',
    badge: '🌧️ Monsoon Hit',
    itemIds: ['tandoorichai', 'pakoda'],
  },
  {
    id: 'combo-kesarchai-jalebi',
    title: 'Shahi Meetha Morning',
    subtitle: 'Kesar Elaichi Kulhad Chai + Garam Jalebi',
    badge: '✨ Royal Pair',
    itemIds: ['kesarchai', 'jalebi'],
  },
  {
    id: 'combo-chillipotato-icetea',
    title: 'Sweet-Spicy Hangout',
    subtitle: 'Honey Chilli Potato + Peach Lemon Iced Tea',
    badge: '🔥 Hangout Hit',
    itemIds: ['chillipotato', 'icetea'],
  },
  {
    id: 'combo-sandwich-hazelnut',
    title: 'Work Cafe Fuel',
    subtitle: 'Veg Grilled Sandwich + Hazelnut Cold Coffee',
    badge: '🥪 Cafe Classic',
    itemIds: ['sandwich', 'hazelnutcoffee'],
  },
  {
    id: 'combo-golgappe-samosachaat',
    title: 'Chatpata Chaat Carnival',
    subtitle: 'Crispy Golgappe (6 pc) + Dahi Samosa Chaat',
    badge: '🥣 Tangy Feast',
    itemIds: ['panipuri', 'samosachaat'],
  },
  {
    id: 'combo-afghani-watermelon',
    title: 'Malai Momo & Cooler',
    subtitle: 'Afghani Creamy Momo + Watermelon Mint Cooler',
    badge: '🍉 Cool & Creamy',
    itemIds: ['afghanimomo', 'watermelonmojito'],
  },
  {
    id: 'combo-schezwanmaggi-kitkat',
    title: 'Late-Night Cravings',
    subtitle: 'Fiery Schezwan Maggi + Crunchy KitKat Shake',
    badge: '🌙 Night Hit',
    itemIds: ['schezwanmaggi', 'kitkatshake'],
  },
  {
    id: 'combo-brownie-chocoshake',
    title: 'Ultimate Choco Dessert',
    subtitle: 'Sizzling Walnut Brownie + Dark Choco Shake',
    badge: '🍫 Sweet Heaven',
    itemIds: ['browniesundae', 'chocoshake'],
  },
];

export function resolveComboCards(menu: MenuItem[]): ResolvedMenuCombo[] {
  const byAvail = new Map(menu.filter((m) => m.available).map((m) => [m.id, m]));
  const out: ResolvedMenuCombo[] = [];
  for (const preset of MENU_COMBOS) {
    const first = byAvail.get(preset.itemIds[0]);
    const second = byAvail.get(preset.itemIds[1]);
    if (first && second) {
      out.push({
        id: preset.id,
        title: preset.title,
        subtitle: preset.subtitle,
        badge: preset.badge,
        items: [first, second],
        totalPrice: first.price + second.price,
        prepMin: Math.max(first.prep, second.prep),
      });
    }
  }
  return out;
}

export type MenuFilterMode = 'all' | 'bestseller' | 'fast' | 'mild' | 'spicy' | 'fav';
export type MenuSortMode = 'popular' | 'price-asc' | 'price-desc' | 'prep-asc';

export function filterAndSortMenu(
  menu: MenuItem[],
  opts: {
    activeCat: string;
    search: string;
    filter: MenuFilterMode;
    sort: MenuSortMode;
    favIds?: ReadonlyArray<string>;
  }
): MenuItem[] {
  const q = opts.search.trim().toLowerCase();
  const favSet = new Set(opts.favIds ?? []);

  const filtered = menu.filter((item) => {
    if (!item.available) return false;
    if (!q && opts.activeCat !== 'ALL' && item.cat !== opts.activeCat) return false;
    if (opts.filter === 'bestseller' && !isBestsellerDish(item)) return false;
    if (opts.filter === 'fast' && item.prep > 4) return false;
    if (opts.filter === 'mild' && item.spice > 1) return false;
    if (opts.filter === 'spicy' && item.spice < 2) return false;
    if (opts.filter === 'fav' && !favSet.has(item.id)) return false;

    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.desc.toLowerCase().includes(q) ||
      item.cat.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  if (opts.sort === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price || a.pos - b.pos);
  } else if (opts.sort === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price || a.pos - b.pos);
  } else if (opts.sort === 'prep-asc') {
    sorted.sort((a, b) => a.prep - b.prep || a.price - b.price);
  } else {
    sorted.sort((a, b) => {
      const aBest = isBestsellerDish(a) ? 0 : 1;
      const bBest = isBestsellerDish(b) ? 0 : 1;
      if (aBest !== bBest) return aBest - bBest;
      return a.pos - b.pos;
    });
  }
  return sorted;
}

export function orderTotal(order: Pick<Order, 'lines'>, menu?: MenuItem[]): number {
  return order.lines.reduce((sum, l) => sum + linePrice(l, menu), 0);
}

export function estimateEta(state: Pick<State, 'orders' | 'menu'>, lines: Line[] = []): number {
  const queue = state.orders.filter(
    (o) => !o.paid && (o.status === 'new' || o.status === 'cooking')
  ).length;
  const maxPrep = lines.length
    ? Math.max(...lines.map((l) => byId(l.itemId, state.menu).prep))
    : 5;
  return Math.round(Math.max(5, maxPrep) + Math.min(queue, 8) * 1.5);
}

export function orderEst(order: Order, menu?: MenuItem[]): number {
  if (typeof order.etaMin === 'number' && order.etaMin > 0) return order.etaMin;
  if (!order.lines.length) return 5;
  return Math.max(5, ...order.lines.map((l) => byId(l.itemId, menu).prep));
}

export function canShowDeal(cart: Line[], menu: MenuItem[]): boolean {
  if (cart.length === 0) return false;
  const dealItem = menu.find((m) => m.id === DEAL_ITEM && m.available);
  if (!dealItem) return false;
  if (cart.some((l) => l.deal)) return false;
  const hasChai = cart.some((l) => byId(l.itemId, menu).cat === 'Chai');
  return !hasChai;
}

export function tableOrders(state: Pick<State, 'orders'>, table: number): Order[] {
  return state.orders.filter((o) => o.table === table && !o.paid);
}

export function tableNumsOf(state: Pick<State, 'tables'>): number[] {
  const list = state.tables && state.tables.length > 0 ? state.tables : DEFAULT_TABLES;
  return [...list].sort((a, b) => a.num - b.num).map((t) => t.num);
}

export function waiterOf(state: Pick<State, 'tables'>, table: number): string {
  const found = (state.tables || DEFAULT_TABLES).find((t) => t.num === table);
  return found?.waiter || WAITERS[table] || 'Staff';
}

export function addTableToList(
  tables: TableConfig[],
  num: number,
  waiter: string
): { ok: boolean; tables: TableConfig[]; error?: string } {
  const cleanNum = Math.floor(num);
  if (!Number.isFinite(cleanNum) || cleanNum < 1 || cleanNum > 999) {
    return { ok: false, tables, error: 'Table number 1 se 999 ke beech daalo.' };
  }
  if (tables.some((t) => t.num === cleanNum)) {
    return { ok: false, tables, error: `Table ${cleanNum} pehle se bana hua hai.` };
  }
  const cleanWaiter = waiter.trim() || 'Ali';
  const next = [...tables, { num: cleanNum, waiter: cleanWaiter }].sort((a, b) => a.num - b.num);
  return { ok: true, tables: next };
}

export function deleteTableFromList(
  state: Pick<State, 'tables' | 'orders'>,
  num: number
): { ok: boolean; tables: TableConfig[]; error?: string } {
  if (state.tables.length <= 1) {
    return { ok: false, tables: state.tables, error: 'Kam se kam 1 table hona zaroori hai.' };
  }
  const hasUnpaid = state.orders.some((o) => o.table === num && !o.paid);
  if (hasUnpaid) {
    return {
      ok: false,
      tables: state.tables,
      error: `Table ${num} par active order chal raha hai, pehle bill clear karo.`,
    };
  }
  return {
    ok: true,
    tables: state.tables.filter((t) => t.num !== num),
  };
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function validateGuestProfile(
  rawName: string,
  rawPhone: string
): { ok: true; name: string; phone: string } | { ok: false; error: string } {
  const name = rawName.trim().replace(/\s+/g, ' ');
  if (name.length < 2) {
    return { ok: false, error: 'Apna naam daalo (kam se kam 2 letters).' };
  }
  const phone = normalizePhone(rawPhone);
  if (!/^[6-9]\d{9}$/.test(phone) && !/^\d{10}$/.test(phone)) {
    return { ok: false, error: '10 digit ka valid mobile number daalo.' };
  }
  return { ok: true, name, phone };
}

export function upsertCustomer(
  customers: CustomerRecord[],
  name: string,
  phone: string,
  table: number | null,
  now = Date.now(),
  incrementVisit = true
): CustomerRecord[] {
  const existingIdx = customers.findIndex((c) => c.phone === phone);
  if (existingIdx === -1) {
    return [
      {
        name,
        phone,
        table,
        visits: 1,
        firstVisitAt: now,
        lastVisitAt: now,
      },
      ...customers,
    ];
  }
  return customers.map((c, idx) =>
    idx === existingIdx
      ? {
          ...c,
          name,
          table: table ?? c.table,
          visits: incrementVisit ? c.visits + 1 : c.visits,
          lastVisitAt: now,
        }
      : c
  );
}

export function findGuestOrdersByPhone(
  orders: ReadonlyArray<Order>,
  rawPhone: string | null | undefined,
  placedOrderIds: ReadonlyArray<number> = []
): { activeOrders: Order[]; pastOrders: Order[] } {
  const norm = normalizePhone(rawPhone || '');
  const hasPhone = norm.length === 10;

  const matchesGuest = (o: Order): boolean => {
    if (placedOrderIds.includes(o.id)) return true;
    if (!hasPhone) return false;
    return normalizePhone(o.customerPhone || '') === norm;
  };

  const activeOrders = orders
    .filter((o) => !o.paid && matchesGuest(o))
    .sort((a, b) => b.createdAt - a.createdAt);

  const pastOrders = orders
    .filter((o) => o.paid && matchesGuest(o))
    .sort((a, b) => (b.paidAt ?? b.createdAt) - (a.paidAt ?? a.createdAt));

  return { activeOrders, pastOrders };
}

export interface ReturningGuestLookup {
  found: boolean;
  name: string;
  phone: string;
  activeOrders: Order[];
  pastOrders: Order[];
  loyaltyPoints: number;
  visits: number;
}

export function lookupReturningGuestByPhone(
  state: Pick<State, 'customers' | 'orders'>,
  rawPhone: string | null | undefined
): ReturningGuestLookup | null {
  const norm = normalizePhone(rawPhone || '');
  if (norm.length !== 10) return null;

  const customer = (state.customers || []).find((c) => normalizePhone(c.phone) === norm);
  const { activeOrders, pastOrders } = findGuestOrdersByPhone(state.orders || [], norm);

  if (!customer && activeOrders.length === 0 && pastOrders.length === 0) {
    return null;
  }

  const resolvedName =
    customer?.name ||
    activeOrders.find((o) => o.customer)?.customer ||
    pastOrders.find((o) => o.customer)?.customer ||
    '';

  return {
    found: true,
    name: resolvedName,
    phone: norm,
    activeOrders,
    pastOrders,
    loyaltyPoints: customer?.loyaltyPoints ?? 0,
    visits: Math.max(customer?.visits ?? 0, activeOrders.length + pastOrders.length),
  };
}

export interface MenuDealProgress {
  hasTriggerFood: boolean;
  hasDealInCart: boolean;
  dealItem: MenuItem;
  dealPrice: number;
  regularPrice: number;
  savings: number;
  headline: string;
  subline: string;
}

export function computeMenuDealProgress(
  cart: ReadonlyArray<Line>,
  menu: ReadonlyArray<MenuItem>
): MenuDealProgress {
  const dealItem = byId(DEAL_ITEM, [...menu]);
  const regularPrice = dealItem.price || 30;
  const savings = Math.max(0, regularPrice - DEAL_PRICE);
  const hasDealInCart = cart.some((l) => Boolean(l.deal));
  const hasTriggerFood = cart.some((l) => {
    if (l.deal) return false;
    const item = byId(l.itemId, [...menu]);
    return item.cat === 'Snacks' || item.cat === 'Maggi & Rolls';
  });

  if (hasDealInCart) {
    return {
      hasTriggerFood,
      hasDealInCart: true,
      dealItem,
      dealPrice: DEAL_PRICE,
      regularPrice,
      savings,
      headline: `₹${DEAL_PRICE} Special ${dealItem.name} Cart Mein Added Hai!`,
      subline: `Aapne is combo deal par seedha ₹${savings} save kiye`,
    };
  }

  if (hasTriggerFood) {
    return {
      hasTriggerFood: true,
      hasDealInCart: false,
      dealItem,
      dealPrice: DEAL_PRICE,
      regularPrice,
      savings,
      headline: `Unlocked! Garma-Garam ${dealItem.name} sirf ₹${DEAL_PRICE} mein`,
      subline: `Regular ₹${regularPrice} · Snack/Maggi ke saath ₹${savings} OFF`,
    };
  }

  return {
    hasTriggerFood: false,
    hasDealInCart: false,
    dealItem,
    dealPrice: DEAL_PRICE,
    regularPrice,
    savings,
    headline: `Koi bhi Snack ya Maggi add karo → ${dealItem.name} ₹${DEAL_PRICE} mein pao!`,
    subline: `Samosa, Roll, Vada Pav ya Maggi ke saath ₹${regularPrice} wali Chai sirf ₹${DEAL_PRICE}`,
  };
}

export function tableBill(state: Pick<State, 'orders' | 'menu'>, table: number): number {
  return tableOrders(state, table).reduce((sum, o) => sum + orderTotal(o, state.menu), 0);
}

export function tableStatus(state: Pick<State, 'orders' | 'calls' | 'billReq'>, table: number): TableStatus {
  const hasHelp = state.calls.some((c) => !c.done && c.table === table && c.kind !== 'Bill');
  if (hasHelp) return 'help';
  const unpaid = tableOrders(state, table);
  if (unpaid.length === 0) return 'free';
  if (state.billReq[table]) return 'bill';
  if (unpaid.some((o) => o.status === 'new')) return 'ordering';
  if (unpaid.some((o) => o.status === 'cooking' || o.status === 'ready')) return 'cooking';
  return 'eating';
}

export function computeBillSplit(total: number, tipPct: number, parts: number): {
  tip: number;
  grand: number;
  share: number;
} {
  const safeParts = Math.max(1, parts);
  const tip = Math.round((total * tipPct) / 100);
  const grand = total + tip;
  const share = Math.round(grand / safeParts);
  return { tip, grand, share };
}

export function isLowStock(item: StockItem): boolean {
  if (item.max <= 0) return false;
  return item.qty / item.max < 0.25;
}

export function deductStockForLines(
  stock: StockItem[],
  lines: Line[],
  menu: MenuItem[]
): StockItem[] {
  const usage = new Map<string, number>();
  for (const line of lines) {
    const item = byId(line.itemId, menu);
    if (item.stock && item.use > 0) {
      usage.set(item.stock, (usage.get(item.stock) ?? 0) + item.use * line.qty);
    }
  }
  if (usage.size === 0) return stock;
  return stock.map((s) => {
    const used = usage.get(s.name);
    if (!used) return s;
    return { ...s, qty: Math.max(0, round2(s.qty - used)) };
  });
}

export function orderFillPct(order: Order, now: number, menu?: MenuItem[]): number {
  if (order.status === 'ready' || order.status === 'served') return 100;
  const estSec = Math.max(60, orderEst(order, menu) * 60);
  const elapsedSec = Math.max(0, (now - order.createdAt) / 1000);
  const raw = 8 + (elapsedSec / estSec) * 84;
  return Math.max(4, Math.min(92, Math.round(raw)));
}

export function sanitizeWifiConfig(
  rawName: string,
  rawPassword: string
): { ok: true; wifi: WifiConfig } | { ok: false; error: string } {
  const name = rawName.trim();
  const password = rawPassword.trim();
  if (!name) {
    return { ok: false, error: 'WiFi ka naam (SSID) khali nahi ho sakta.' };
  }
  if (name.length > 48) {
    return { ok: false, error: 'WiFi ka naam 48 characters se chhota rakho.' };
  }
  if (password.length > 64) {
    return { ok: false, error: 'WiFi password 64 characters se chhota rakho.' };
  }
  return { ok: true, wifi: { name, password } };
}

export function sanitizeStaffAccessCode(
  rawCode: string
): { ok: true; code: string } | { ok: false; error: string } {
  const code = rawCode.trim();
  if (!code) {
    return { ok: false, error: 'Unique code khali nahi ho sakta.' };
  }
  if (/\s/.test(code)) {
    return { ok: false, error: 'Unique code mein space mat daalo.' };
  }
  if (code.length < 3) {
    return { ok: false, error: 'Unique code kam se kam 3 characters/digits ka rakho.' };
  }
  if (code.length > 20) {
    return { ok: false, error: 'Unique code 20 characters se chhota rakho.' };
  }
  return { ok: true, code };
}

export function isValidBrandLogoSrc(raw: string): boolean {
  const s = raw.trim();
  if (!s) return true; // empty string uses default Panda Momo SVG mascot
  if (s.length > 450_000) return false;
  return (
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml|gif);base64,/i.test(s) ||
    /^https?:\/\/\S+$/i.test(s) ||
    /^\/[a-zA-Z0-9_\-./]+$/i.test(s)
  );
}

export function sanitizeBrandConfig(
  rawName: string,
  rawLogo: string
): { ok: true; branding: BrandConfig } | { ok: false; error: string } {
  const brandName = rawName.trim().replace(/\s+/g, ' ');
  const brandLogo = rawLogo.trim();

  if (!brandName) {
    return { ok: false, error: 'Restaurant ka naam khali nahi ho sakta.' };
  }
  if (brandName.length < 2) {
    return { ok: false, error: 'Restaurant ka naam kam se kam 2 akshar ka hona chahiye.' };
  }
  if (brandName.length > 48) {
    return { ok: false, error: 'Restaurant ka naam 48 akshar se chhota rakho.' };
  }
  if (!isValidBrandLogoSrc(brandLogo)) {
    return {
      ok: false,
      error: 'Valid logo image upload karo ya sahi image URL (https://...) daalo.',
    };
  }
  return {
    ok: true,
    branding: {
      brandName,
      brandLogo,
    },
  };
}

export interface PostBillFarewellInfo {
  displayName: string;
  firstName: string;
  honorificName: string;
  headline: string;
  subheadline: string;
  comebackTitle: string;
  comebackMessage: string;
  comebackPromise: string;
  earnedPoints: number;
  totalLoyaltyPoints: number;
  visitCount: number;
  milestoneBadge: string;
  nextVisitPassCode: string;
  nextVisitPerk: string;
  favDishNames: string[];
  totalItemsCount: number;
}

export function buildPostBillFarewell(input: {
  guestName?: string;
  guestPhone?: string;
  receipt: PaidReceipt;
  table: number;
  visits?: number;
  loyaltyPoints?: number;
  reviewSubmitted?: boolean;
  brandName?: string;
}): PostBillFarewellInfo {
  const activeBrand = (input.brandName || BRAND).trim();
  const rawName = (input.guestName || input.receipt.customerName || '').trim().replace(/\s+/g, ' ');
  const displayName = rawName.length >= 2 ? rawName : 'Pyare Mehmaan';
  const firstName = displayName.split(' ')[0] || displayName;
  const honorificName =
    rawName.length >= 2
      ? /\bji$/i.test(displayName)
        ? displayName
        : `${displayName} Ji`
      : 'Pyare Mehmaan Ji';

  const paidAmount = Math.max(0, Math.round(input.receipt.grand ?? input.receipt.total ?? 0));
  const earnedPoints = Math.max(5, Math.round(paidAmount / 10));
  const visitCount = Math.max(1, input.visits ?? 1);
  const totalLoyaltyPoints = Math.max(earnedPoints, (input.loyaltyPoints ?? 0) + earnedPoints);

  const items = input.receipt.items ?? [];
  const totalItemsCount = items.reduce((sum, item) => sum + Math.max(1, item.qty), 0);
  const favDishNames = items
    .slice(0, 2)
    .map((it) => it.name.replace(/\s*\((?:Half Plate|Deal)\)/gi, '').trim())
    .filter(Boolean);

  const dishMention =
    favDishNames.length === 2
      ? `${favDishNames[0]} aur ${favDishNames[1]}`
      : favDishNames.length === 1
        ? favDishNames[0]
        : 'Garma-Garam Kulhad Chai aur Momos';

  const familyName = activeBrand === BRAND ? 'Panda' : activeBrand;
  const milestoneBadge =
    visitCount >= 5
      ? `👑 ${familyName} Family VIP`
      : visitCount >= 2
        ? '🌟 Chai & Momo Regular'
        : `🧡 ${familyName} Family Member`;

  const headline = input.reviewSubmitted
    ? `Dil Se Shukriya, ${honorificName}!`
    : `Bahut-Bahut Shukriya, ${honorificName}!`;

  const subheadline =
    visitCount > 1
      ? `Aapki ${visitCount}th visit ne ${activeBrand} Café ki shaam aur bhi khaas bana di!`
      : `Aapke aane se ${activeBrand} Café ki ronaq badh gayi — umeed hai aaj ka swaad dil ko chhoo gaya!`;

  const comebackTitle = `${firstName} Ji, Agli Baar Phir Zaroor Aana!`;

  const comebackMessage = `Aaj aapne ${dishMention} ka maza liya — agli baar apne dosto aur family ke saath phir zaroor padhariye! Table ${input.table} par aapki garma-garam Kulhad Chai, Steaming Momos aur hamari muskurahat hamesha aapka intezaar karegi.`;

  const comebackPromise = input.reviewSubmitted
    ? 'Aapka pyara feedback hamari kitchen team tak pahunch gaya hai — agli visit par aur bhi lajawab swaad milega!'
    : `Aap jaise mehmaan hi ${activeBrand} ki asli pehchaan hain — jaldi milte hain ek nayi chai adda mehfil mein!`;

  const phoneDigits = normalizePhone(input.guestPhone || input.receipt.customerPhone || '');
  const codeSuffix = phoneDigits.length >= 4 ? phoneDigits.slice(-4) : String(1000 + (input.table % 900));
  const nextVisitPassCode = `PANDA-${firstName.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4) || 'VIP'}-${codeSuffix}`;

  const nextVisitPerk =
    totalLoyaltyPoints >= 100
      ? 'Next Visit Perk: Complimentary Adrak Kulhad Chai ya Extra Dip Upgrade!'
      : 'Next Visit Perk: Priority Table Service + Double Loyalty Points Bonus!';

  return {
    displayName,
    firstName,
    honorificName,
    headline,
    subheadline,
    comebackTitle,
    comebackMessage,
    comebackPromise,
    earnedPoints,
    totalLoyaltyPoints,
    visitCount,
    milestoneBadge,
    nextVisitPassCode,
    nextVisitPerk,
    favDishNames,
    totalItemsCount,
  };
}

export function promoActionHref(promo: Pick<PromoOffer, 'platform' | 'handleOrUrl'>): string {
  const raw = (promo.handleOrUrl || '').trim();
  if (!raw) {
    if (promo.platform === 'instagram' || promo.platform === 'reel') {
      return 'https://instagram.com/xarvind07';
    }
    if (promo.platform === 'google') {
      return 'https://google.com/maps';
    }
    return '';
  }
  if (/^https?:\/\//i.test(raw)) return raw;
  if (promo.platform === 'instagram' || promo.platform === 'reel') {
    const handle = raw.replace(/^@+/, '').replace(/\s+/g, '');
    return handle ? `https://instagram.com/${handle}` : 'https://instagram.com/xarvind07';
  }
  return `https://${raw}`;
}

export function promoTargetShortLabel(promo: Pick<PromoOffer, 'platform' | 'handleOrUrl'>): string {
  const raw = (promo.handleOrUrl || '').trim();
  const handle =
    raw && !/^https?:\/\//i.test(raw)
      ? `@${raw.replace(/^@+/, '').replace(/\s+/g, '')}`
      : '';
  if (promo.platform === 'instagram') {
    return handle ? `Instagram Follow (${handle})` : 'Instagram Follow Karo';
  }
  if (promo.platform === 'reel') {
    return handle ? `Reel / Story Tag (${handle})` : 'Reel / Story Tag Karo';
  }
  if (promo.platform === 'google') {
    return 'Google Review Do';
  }
  return 'Offer Target Complete Karo';
}

export function formatPromoBadge(promo: Pick<PromoOffer, 'discountType' | 'discountValue'>): string {
  return promo.discountType === 'percent'
    ? `${promo.discountValue}% OFF`
    : `₹${promo.discountValue} OFF`;
}

export function sanitizePromoOffer(input: {
  id?: string;
  title: string;
  platform: PromoPlatform;
  handleOrUrl: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minBill: number;
  description: string;
  active: boolean;
}): { ok: true; promo: PromoOffer } | { ok: false; error: string } {
  const title = input.title.trim();
  const handleOrUrl = input.handleOrUrl.trim();
  const description = input.description.trim();
  const discountValue = Math.round(Number(input.discountValue));
  const minBill = Math.max(0, Math.round(Number(input.minBill) || 0));

  if (title.length < 2) {
    return { ok: false, error: 'Offer ka title daalo (kam se kam 2 akshar).' };
  }
  if (!Number.isFinite(discountValue) || discountValue <= 0) {
    return { ok: false, error: 'Discount 0 se zyada hona chahiye.' };
  }
  if (input.discountType === 'percent' && discountValue > 90) {
    return { ok: false, error: 'Percent discount 90% se zyada nahi ho sakta.' };
  }
  if (input.discountType === 'flat' && discountValue > 5000) {
    return { ok: false, error: 'Flat discount ₹5000 se kam rakho.' };
  }

  const id =
    input.id && input.id.trim()
      ? input.id.trim()
      : `promo-${title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '')
          .slice(0, 20)}-${Date.now().toString(36).slice(-4)}`;

  return {
    ok: true,
    promo: {
      id,
      title,
      platform: input.platform,
      handleOrUrl,
      discountType: input.discountType,
      discountValue,
      minBill,
      description:
        description ||
        `Is offer ko follow karke ${formatPromoBadge({
          discountType: input.discountType,
          discountValue,
        })} discount pao!`,
      active: Boolean(input.active),
    },
  };
}

export function computePromoDiscount(
  billSubtotal: number,
  promo: PromoOffer | null | undefined
): { eligible: boolean; discount: number; reason?: string } {
  if (!promo || !promo.active || billSubtotal <= 0) {
    return { eligible: false, discount: 0 };
  }
  if (promo.minBill > 0 && billSubtotal < promo.minBill) {
    return {
      eligible: false,
      discount: 0,
      reason: `Min bill ₹${promo.minBill} chahiye (abhi ₹${billSubtotal})`,
    };
  }
  const raw =
    promo.discountType === 'percent'
      ? Math.round((billSubtotal * promo.discountValue) / 100)
      : Math.round(promo.discountValue);
  const discount = Math.max(0, Math.min(billSubtotal, raw));
  return { eligible: true, discount };
}

export function computeVerifiedPromoDiscount(
  billSubtotal: number,
  promo: PromoOffer | null | undefined,
  completedPromoIds: ReadonlyArray<string>
): {
  eligible: boolean;
  verified: boolean;
  discount: number;
  potentialDiscount: number;
  reason?: string;
} {
  const base = computePromoDiscount(billSubtotal, promo);
  if (!promo || !base.eligible) {
    return {
      eligible: false,
      verified: false,
      discount: 0,
      potentialDiscount: 0,
      reason: base.reason,
    };
  }
  const verified = completedPromoIds.includes(promo.id);
  return {
    eligible: true,
    verified,
    discount: verified ? base.discount : 0,
    potentialDiscount: base.discount,
  };
}

export interface OrderTimelineStep {
  key: Status;
  label: string;
  sub: string;
  state: 'done' | 'current' | 'pending';
  at?: number;
}

export interface OrderProgressInfo {
  estMin: number;
  estSec: number;
  elapsedSec: number;
  remainingSec: number;
  remainingMin: number;
  readyEtaAt: number;
  cookingElapsedSec: number;
  totalDurationSec: number | null;
  badgeText: string;
  headline: string;
  detailMessage: string;
  stations: Section[];
  itemCount: number;
  steps: OrderTimelineStep[];
}

export function getOrderProgressInfo(
  order: Order,
  menu: MenuItem[],
  now: number,
  waiterName: string
): OrderProgressInfo {
  const estMin = Math.max(1, order.etaMin || orderEst(order, menu));
  const estSec = estMin * 60;
  const elapsedSec = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  const remainingSec =
    order.status === 'ready' || order.status === 'served'
      ? 0
      : Math.max(0, estSec - elapsedSec);
  const remainingMin = remainingSec > 0 ? Math.max(1, Math.ceil(remainingSec / 60)) : 0;
  const readyEtaAt = order.createdAt + estMin * 60_000;

  const cookingElapsedSec = order.cookingAt
    ? Math.max(0, Math.floor(((order.readyAt ?? now) - order.cookingAt) / 1000))
    : 0;

  const totalDurationSec =
    order.servedAt && order.servedAt >= order.createdAt
      ? Math.floor((order.servedAt - order.createdAt) / 1000)
      : null;

  const stationSet = new Set<Section>();
  let itemCount = 0;
  for (const l of order.lines) {
    itemCount += l.qty;
    const item = byId(l.itemId, menu);
    if (item.section) stationSet.add(item.section);
  }
  const stations = Array.from(stationSet);

  const stageIdx = (['new', 'cooking', 'ready', 'served'] as Status[]).indexOf(order.status);

  let badgeText = '📥 Kitchen Queue Mein';
  let headline = 'Order kitchen tak pahunch gaya';
  let detailMessage =
    remainingMin > 0
      ? `Approx ${estMin} min lagenge (~${remainingMin} min baaki). Jaldi hi kitchen mein banna shuru hoga.`
      : 'Aapka order queue mein sabse aage hai — bas banna shuru hone wala hai!';

  if (order.status === 'cooking') {
    badgeText = '🔥 Ban Raha Hai!';
    headline = 'Aapka order banna shuru ho gaya!';
    detailMessage =
      remainingMin > 0
        ? `Chef aapka order bana rahe hain — approx ~${remainingMin} min mein ban kar taiyaar ho jayega.`
        : 'Chef final touch de rahe hain — bas kuch hi pal mein ban jayega!';
  } else if (order.status === 'ready') {
    badgeText = '🔔 BAN GAYA! Ready';
    headline = 'Aapka order ban gaya hai!';
    detailMessage = `Garama-garam taiyaar hai! Waiter ${waiterName} abhi aapki Table${
      order.table !== null ? ` ${order.table}` : ''
    } par la raha hai.`;
  } else if (order.status === 'served') {
    badgeText = '🍽️ Serve Ho Gaya';
    headline = 'Order serve ho gaya — Enjoy karo!';
    detailMessage = `Waiter ${order.servedBy || waiterName} ne aapka order serve kar diya hai. Swadisht bhojan ka maza lo!`;
  }

  const rawSteps: Array<{ key: Status; label: string; sub: string; at?: number }> = [
    { key: 'new', label: 'Order Diya', sub: 'Kitchen ko mil gaya', at: order.createdAt },
    { key: 'cooking', label: 'Ban Raha Hai', sub: 'Chef bana rahe hain', at: order.cookingAt },
    { key: 'ready', label: 'Ban Gaya', sub: 'Serve ke liye ready', at: order.readyAt },
    { key: 'served', label: 'Serve Hua', sub: `Table par pahuncha`, at: order.servedAt },
  ];

  const steps: OrderTimelineStep[] = rawSteps.map((s, idx) => ({
    ...s,
    state: idx < stageIdx ? 'done' : idx === stageIdx ? 'current' : 'pending',
  }));

  return {
    estMin,
    estSec,
    elapsedSec,
    remainingSec,
    remainingMin,
    readyEtaAt,
    cookingElapsedSec,
    totalDurationSec,
    badgeText,
    headline,
    detailMessage,
    stations,
    itemCount,
    steps,
  };
}

export function kitchenCardTiming(
  order: Order,
  now: number,
  menu?: MenuItem[]
): {
  elapsedSec: number;
  estSec: number;
  pct: number;
  isLate: boolean;
  isAmber: boolean;
} {
  const estSec = Math.max(60, orderEst(order, menu) * 60);
  const elapsedSec = Math.max(0, Math.floor((now - order.createdAt) / 1000));
  const pct = Math.min(100, (elapsedSec / estSec) * 100);
  const isLate = order.status !== 'ready' && elapsedSec > estSec;
  const isAmber = order.status !== 'ready' && !isLate && elapsedSec > estSec * 0.75;
  return { elapsedSec, estSec, pct, isLate, isAmber };
}

export function computeStaffSpeed(orders: Order[]): Array<{ name: string; avgMin: number; count: number }> {
  const map = new Map<string, { sumMin: number; count: number }>();
  for (const o of orders) {
    if (o.servedBy && o.readyAt && o.servedAt && o.servedAt >= o.readyAt) {
      const mins = (o.servedAt - o.readyAt) / 60000;
      const cur = map.get(o.servedBy) ?? { sumMin: 0, count: 0 };
      cur.sumMin += mins;
      cur.count += 1;
      map.set(o.servedBy, cur);
    }
  }
  return Array.from(map.entries())
    .map(([name, v]) => ({
      name,
      avgMin: Math.round((v.sumMin / v.count) * 10) / 10,
      count: v.count,
    }))
    .sort((a, b) => a.avgMin - b.avgMin);
}

export function computeTopDishes(
  orders: Order[],
  menu: MenuItem[],
  limit = 5
): Array<{ id: string; name: string; emoji: string; img?: string; qty: number }> {
  const counts = new Map<string, number>();
  for (const o of orders) {
    for (const l of o.lines) {
      counts.set(l.itemId, (counts.get(l.itemId) ?? 0) + l.qty);
    }
  }
  return Array.from(counts.entries())
    .map(([id, qty]) => {
      const m = byId(id, menu);
      return { id, name: m.name, emoji: m.emoji, img: m.img, qty };
    })
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export function computeHourlySales(
  paidToday: Order[],
  dayStart: number,
  menu: MenuItem[]
): Array<{ hourIndex: number; label: string; amount: number }> {
  const buckets = Array.from({ length: 10 }, (_, idx) => ({
    hourIndex: idx,
    label: idx === 0 ? '10 ghante pehle' : idx === 9 ? 'abhi' : `${10 - idx}h`,
    amount: 0,
  }));
  for (const o of paidToday) {
    const ts = o.paidAt ?? o.createdAt;
    const idx = Math.floor((ts - dayStart) / 3600000);
    if (idx >= 0 && idx < 10) {
      buckets[idx].amount += orderTotal(o, menu);
    }
  }
  return buckets;
}

export function computePaymentMix(
  paidToday: Order[],
  menu: MenuItem[]
): Array<{ method: string; amount: number }> {
  const map = new Map<string, number>();
  for (const o of paidToday) {
    const m = o.method || 'Cash';
    map.set(m, (map.get(m) ?? 0) + orderTotal(o, menu));
  }
  return Array.from(map.entries())
    .map(([method, amount]) => ({ method, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function makeSeed(demo: boolean, now = Date.now()): State {
  const menu = SEED_MENU.map((m) => ({ ...m, allergens: [...m.allergens] }));
  const stock = SEED_STOCK.map((s) => ({ ...s }));
  const dayStart = now - 10 * 3600 * 1000;

  if (!demo) {
    return {
      brandName: BRAND,
      brandLogo: '',
      menu,
      orders: [],
      calls: [],
      stock,
      reviews: [],
      tables: DEFAULT_TABLES.map((t) => ({ ...t })),
      customers: [],
      wifi: { ...DEFAULT_WIFI },
      staffAccessCode: DEFAULT_STAFF_CODE,
      promos: DEFAULT_PROMOS.map((p) => ({ ...p })),
      paymentRequests: [],
      dayStart,
      billReq: {},
      part: {},
      lastPaid: {},
    };
  }

  const cycleItems = [
    'masala',
    'samosa',
    'maggi',
    'kulhad',
    'vadapav',
    'bun',
    'coldcoffee',
    'sandwich',
    'irani',
    'pakoda',
    'paneerroll',
  ];
  const methods = ['Cash', 'Card', 'Bank transfer', 'Apple Pay'];
  const waCustomers = [
    'Priya (Delivery, Kirti Nagar)',
    'Vikas (Delivery, Patel Nagar)',
    'Neha (Delivery, Rajouri)',
    'Amit (Delivery, Naraina)',
    'Kabir (Delivery, Punjabi Bagh)',
    'Meera (Delivery, Mayapuri)',
  ];

  const orders: Order[] = [];
  const totalHistorical = 38;
  const spanMs = 9 * 3600 * 1000;
  const startHist = now - spanMs - 20 * 60 * 1000;

  const repeatDineCustomers = [
    { name: 'Aarav Verma', phone: '9876543210' },
    { name: 'Priya Singh', phone: '9811223344' },
    { name: 'Rohan Malhotra', phone: '9820456789' },
    { name: 'Sneha Kapoor', phone: '9899112233' },
    { name: 'Kabir Joshi', phone: '9711334455' },
  ];

  for (let i = 0; i < totalHistorical; i++) {
    const isWa = i % 7 === 0;
    const table = isWa ? null : (i % 8) + 1;
    const createdAt = Math.round(startHist + (i / totalHistorical) * spanMs);
    const lineCount = 2 + (i % 3); // 2-4 lines
    const lines: Line[] = [];
    for (let j = 0; j < lineCount; j++) {
      const itemId = cycleItems[(i * 3 + j * 2) % cycleItems.length];
      const existing = lines.find((l) => l.itemId === itemId);
      if (existing) {
        existing.qty += 1;
      } else {
        lines.push({ itemId, qty: j === 0 ? 2 : 1, size: 'full' });
      }
    }
    const servedBy = i % 2 === 0 ? 'Sana' : 'Ali';
    const cookDelayMin = 2;
    const readyDelayMin = 6 + (i % 4);
    const serveDelayMin = servedBy === 'Sana' ? 3 + (i % 2) * 0.8 : 6.4 + (i % 3) * 0.7;
    const cookingAt = createdAt + cookDelayMin * 60000;
    const readyAt = cookingAt + readyDelayMin * 60000;
    const servedAt = readyAt + Math.round(serveDelayMin * 60000);
    const paidAt = servedAt + 8 * 60000;
    const tot = orderTotal({ lines }, menu);
    const linkedCust =
      !isWa && i % 2 === 0
        ? repeatDineCustomers[Math.floor(i / 2) % repeatDineCustomers.length]
        : null;

    orders.push({
      id: 1001 + i,
      table,
      channel: isWa ? 'whatsapp' : 'dine',
      customer: isWa
        ? waCustomers[Math.floor(i / 7) % waCustomers.length]
        : linkedCust?.name,
      customerPhone: linkedCust?.phone,
      lines,
      status: 'served',
      createdAt,
      cookingAt,
      readyAt,
      servedAt,
      servedBy,
      etaMin: 8 + (i % 5),
      paid: true,
      paidAt: Math.min(paidAt, now - 5 * 60000),
      method: methods[i % methods.length],
      tip: i % 3 === 0 ? Math.round(tot * 0.1) : 0,
      by: isWa ? 'whatsapp' : 'guest',
    });
  }

  // Live orders per PRD section 7.3
  const liveOrders: Order[] = [
    {
      id: 2001,
      table: 1,
      channel: 'dine',
      lines: [
        { itemId: 'sandwich', qty: 1, size: 'full' },
        { itemId: 'masala', qty: 2, size: 'full' },
      ],
      status: 'served',
      createdAt: now - 22 * 60000,
      cookingAt: now - 20 * 60000,
      readyAt: now - 14 * 60000,
      servedAt: now - 10 * 60000,
      servedBy: WAITERS[1],
      etaMin: 11,
      paid: false,
      by: 'guest',
    },
    {
      id: 2002,
      table: 2,
      channel: 'dine',
      lines: [
        { itemId: 'maggi', qty: 1, size: 'full' },
        { itemId: 'coldcoffee', qty: 2, size: 'full' },
      ],
      status: 'new',
      createdAt: now - 2 * 60000,
      etaMin: 12,
      paid: false,
      by: 'guest',
    },
    {
      id: 2003,
      table: 3,
      channel: 'dine',
      lines: [
        { itemId: 'vadapav', qty: 2, size: 'full' },
        { itemId: 'kulhad', qty: 2, size: 'full' },
      ],
      status: 'cooking',
      createdAt: now - 6 * 60000,
      cookingAt: now - 5 * 60000,
      etaMin: 11,
      paid: false,
      by: 'guest',
    },
    {
      id: 2004,
      table: 4,
      channel: 'dine',
      lines: [
        { itemId: 'paneerroll', qty: 1, size: 'full' },
        { itemId: 'pakoda', qty: 1, size: 'full' },
      ],
      status: 'cooking',
      createdAt: now - 17 * 60000,
      cookingAt: now - 15 * 60000,
      etaMin: 12,
      paid: false,
      by: 'guest',
    },
    {
      id: 2005,
      table: 6,
      channel: 'dine',
      lines: [{ itemId: 'samosa', qty: 2, size: 'full' }],
      status: 'ready',
      createdAt: now - 9 * 60000,
      cookingAt: now - 7 * 60000,
      readyAt: now - 2 * 60000,
      etaMin: 9,
      paid: false,
      by: 'guest',
    },
  ];

  const calls: Call[] = [
    {
      id: 3001,
      table: 6,
      kind: 'Pani',
      at: now - 2 * 60000,
      done: false,
    },
  ];

  const reviews: Review[] = [
    {
      table: 2,
      stars: 5,
      text: 'Masala Chai aur Bun Maska ekdum kadak tha!',
      at: now - 95 * 60000,
    },
    {
      table: 5,
      stars: 4,
      text: 'Great food, a bit slow during rush hour',
      at: now - 40 * 60000,
    },
  ];

  const customers: CustomerRecord[] = [
    {
      name: 'Aarav Verma',
      phone: '9876543210',
      table: 2,
      visits: 7,
      firstVisitAt: now - 42 * 24 * 3600 * 1000,
      lastVisitAt: now - 12 * 60000,
      tags: ['VIP', 'Chai Fan'],
      notes: 'Kam cheeni wali Masala Chai aur extra hari chutney pasand hai.',
      birthday: '1997-11-24',
      loyaltyPoints: 240,
    },
    {
      name: 'Priya Singh',
      phone: '9811223344',
      table: 4,
      visits: 5,
      firstVisitAt: now - 28 * 24 * 3600 * 1000,
      lastVisitAt: now - 35 * 60000,
      tags: ['VIP', 'Spicy Lover'],
      notes: 'Instagram reel tag karti hain; Paneer Roll & Cheese Maggi regular order.',
      loyaltyPoints: 185,
    },
    {
      name: 'Rohan Malhotra',
      phone: '9820456789',
      table: 3,
      visits: 3,
      firstVisitAt: now - 19 * 24 * 3600 * 1000,
      lastVisitAt: now - 2 * 3600 * 1000,
      tags: ['Regular', 'Corporate'],
      notes: 'Office team ke saath sham ko aate hain (4-6 log).',
      loyaltyPoints: 95,
    },
    {
      name: 'Sneha Kapoor',
      phone: '9899112233',
      table: 1,
      visits: 2,
      firstVisitAt: now - 10 * 24 * 3600 * 1000,
      lastVisitAt: now - 4 * 3600 * 1000,
      tags: ['Family'],
      notes: 'Kids ke liye mild spice rakho.',
      loyaltyPoints: 60,
    },
    {
      name: 'Kabir Joshi',
      phone: '9711334455',
      table: 6,
      visits: 4,
      firstVisitAt: now - 38 * 24 * 3600 * 1000,
      lastVisitAt: now - 18 * 24 * 3600 * 1000,
      tags: ['Regular'],
      notes: '2 hafton se nahi aaye — comeback discount bhej sakte hain.',
      loyaltyPoints: 120,
    },
    {
      name: 'Ananya Sharma',
      phone: '9654889900',
      table: 5,
      visits: 1,
      firstVisitAt: now - 90 * 60000,
      lastVisitAt: now - 90 * 60000,
      tags: [],
      notes: 'First-time QR scan guest.',
      loyaltyPoints: 25,
    },
  ];

  return {
    brandName: BRAND,
    brandLogo: '',
    menu,
    orders: [...orders, ...liveOrders],
    calls,
    stock,
    reviews,
    tables: DEFAULT_TABLES.map((t) => ({ ...t })),
    customers,
    wifi: { ...DEFAULT_WIFI },
    staffAccessCode: DEFAULT_STAFF_CODE,
    promos: DEFAULT_PROMOS.map((p) => ({ ...p })),
    paymentRequests: [],
    dayStart,
    billReq: {},
    part: {},
    lastPaid: {},
  };
}
