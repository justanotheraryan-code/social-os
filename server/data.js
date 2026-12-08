// S(#)CIAL OS v2 Seed Data
// Grounded in Cyber Hub Social (Table T-24, Order 1026-2114-6) + official SOCIAL Club tiers

const OUTLETS = [
  {
    id: 'cyber-hub',
    pincode: '122002',
    devaName: 'गुरुग्राम',
    name: 'Cyber Hub SOCIAL',
    city: 'Gurugram',
    address: 'DLF Tower 10th Rd Shop 04A, Ground Floor, DLF Cyber Hub, Tower 08C, DLF Phase 2, Sector 25',
    gstin: '06AAACI7871E1ZL',
    vibe: 'Industrial Loft · Bar + Co-Work + Terrace',
    crowdLevel: 84,
    liveWaitMin: 18,
    barQueueMin: 6,
    openUntil: '1:00 AM',
    activeTables: 14,
    totalTables: 18
  },
  {
    id: 'hauz-khas',
    pincode: '110016',
    devaName: 'हौज़ ख़ास',
    name: 'Hauz Khas SOCIAL',
    city: 'New Delhi',
    address: '9A & 12, Hauz Khas Village, New Delhi 110016',
    gstin: '07AAACI7871E1ZJ',
    vibe: 'Lakefront Ruins · Rooftop + Anti-Design Hub',
    crowdLevel: 92,
    liveWaitMin: 32,
    barQueueMin: 11,
    openUntil: '1:00 AM',
    activeTables: 22,
    totalTables: 24
  },
  {
    id: 'church-street',
    pincode: '560001',
    devaName: 'चर्च स्ट्रीट',
    name: 'Church Street SOCIAL',
    city: 'Bengaluru',
    address: '46/1, Cobalt Building, Church Street, Bengaluru 560001',
    gstin: '29AAACI7871E1Z4',
    vibe: 'Work-by-Day · High-Energy Bar by Night',
    crowdLevel: 76,
    liveWaitMin: 14,
    barQueueMin: 6,
    openUntil: '1:00 AM',
    activeTables: 16,
    totalTables: 22
  },
  {
    id: 'khar',
    pincode: '400052',
    devaName: 'खार',
    name: 'Khar SOCIAL',
    city: 'Mumbai',
    address: 'Rohan Plaza, 5th Road, Ram Krishna Nagar, Khar West, Mumbai 400052',
    gstin: '27AAACI7871E1Z8',
    vibe: 'Skate-Ramp Courtyard · Late Night Bar',
    crowdLevel: 88,
    liveWaitMin: 24,
    barQueueMin: 9,
    openUntil: '1:30 AM',
    activeTables: 19,
    totalTables: 21
  },
  {
    id: 'indiranagar',
    pincode: '560075',
    devaName: 'इंदिरानगर',
    name: 'Indiranagar SOCIAL',
    city: 'Bengaluru',
    address: 'Plot 37, 80 Feet Road, Hal 3rd Stage, Indiranagar, Bengaluru 560075',
    gstin: '29AAACI7871E1Z4',
    vibe: 'Botanical Concrete · 3-Floor Social Works',
    crowdLevel: 71,
    liveWaitMin: 10,
    barQueueMin: 5,
    openUntil: '1:00 AM',
    activeTables: 15,
    totalTables: 24
  }
];


// HAPPENINGS — the moment-marketing & ritual calendar (R1 voice). Dates are relative to "today" at seed time.
// Stand-in programming modelled on the public pattern: weekly rituals, festivals, culture nights, inclusive markets.
const HAPPENINGS_TEMPLATE = [
  { id: 'hp-lliit-tue', title: 'LLIIT Tuesday', kind: 'ritual', dayOffset: 0, time: '6 PM onwards', outlets: ['all'], hook: 'Do LLIIT. Ek pe ek.', fact: '1+1 on LLIIT jars, 6 PM to close', tag: '#LLIIT', clubOnly: false },
  { id: 'hp-works-day', title: 'SOCIAL Works Day Pass', kind: 'work', dayOffset: 1, time: '10 AM – 5 PM', outlets: ['church-street', 'indiranagar', 'cyber-hub'], hook: 'Laptop khol, scene set.', fact: 'Desk, Wi-Fi, bottomless filter coffee · ₹499 redeemable on food', tag: '#SOCIALWorks', clubOnly: false },
  { id: 'hp-doosra-stadium', title: 'Doosra Stadium', kind: 'culture', dayOffset: 2, time: '7:30 PM · live screening', outlets: ['all'], hook: 'Stadium full hai? Doosra wala khula hai.', fact: 'Big-screen match night · buckets for the table', tag: '#DoosraStadium', clubOnly: false },
  { id: 'hp-open-mic', title: 'Unplugged on the Chhat', kind: 'culture', dayOffset: 3, time: '9 PM', outlets: ['hauz-khas'], hook: 'Mic khula hai. Dil bhi.', fact: 'Open mic on the rooftop · 12 slots · sign up at the bar', tag: '#छत', clubOnly: false },
  { id: 'hp-satrangi', title: 'Satrangi Mela', kind: 'community', dayOffset: 5, time: '1 PM – 8 PM', outlets: ['khar', 'hauz-khas'], hook: 'Sab ka mela.', fact: 'LGBTQIA+ flea market · local makers · free entry', tag: '#SatrangiMela', clubOnly: false },
  { id: 'hp-90s-night', title: 'Rewind: 90s Friendship Night', kind: 'culture', dayOffset: 6, time: '8 PM', outlets: ['all'], hook: 'Band bajao, dost bulao.', fact: '90s Bollywood DJ set · bring your crew of 4+', tag: '#HumMilenge', clubOnly: false },
  { id: 'hp-club-preview', title: 'Club Night: New Drop Preview', kind: 'club', dayOffset: 4, time: '7 PM', outlets: ['cyber-hub'], hook: 'Pehle aap. Literally.', fact: 'VVIP & All Access taste the new drinks menu first', tag: '#SOCIALClub', clubOnly: true }
];

function buildHappenings(now = Date.now()) {
  const day = 86400000;
  return HAPPENINGS_TEMPLATE.map((h) => ({ ...h, date: new Date(now + h.dayOffset * day).toISOString().slice(0, 10), rsvps: 0 }));
}

const MENU_CATEGORIES = [
  { id: 'food', label: 'Food', bracketLabel: '[FOOD]', style: 'bracket', image: '/assets/momos.svg' },
  { id: 'alcohol', label: 'Alcoholic Beverages', bracketLabel: '[ALCOHOLIC BEVERAGES]', style: 'bracket', image: '/assets/cocktail.svg' },
  { id: 'non-alcohol', label: 'Non-Alcoholic', bracketLabel: '[NON-ALCOHOLIC]', style: 'bracket', image: '/assets/hero-bar.svg' },
  { id: 'dope-coffee', label: 'Dope Coffee Roasters', bracketLabel: 'DOPE COFFEE', style: 'subbrand', image: '/assets/venue.svg' },
  { id: 'salty-things', label: 'Salty Little Things', bracketLabel: 'SALTY LITTLE THINGS', style: 'subbrand', image: '/assets/snacks.svg' }
];

const MENU_ITEMS = [
  // ALCOHOLIC BEVERAGES
  {
    id: 'banarasi-vodka',
    name: 'Banarasi Patiala with Vodka',
    category: 'alcohol',
    subCategory: 'Banarasi Patiala',
    price: 695,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_cocktail',
    batchKey: 'banarasi_vodka',
    pourSpec: '60ml House Vodka · 20ml Banarasi Paan reduction · 15ml fresh lime · 45ml chilled soda · 6 ice cubes',
    prepMinutes: 5,
    customizable: true,
    defaultVariant: 'House Vodka · Regular Ice',
    customizationGroups: [
      {
        title: 'Choose Spirit',
        type: 'radio',
        options: [
          { label: 'House Vodka', priceDelta: 0 },
          { label: 'Absolut Vodka', priceDelta: 180 },
          { label: 'Grey Goose', priceDelta: 350 }
        ]
      },
      {
        title: 'Ice & Spice Style',
        type: 'radio',
        options: [
          { label: 'Regular Ice', priceDelta: 0 },
          { label: 'Less Ice', priceDelta: 0 },
          { label: 'Extra Paan Kick', priceDelta: 0 }
        ]
      }
    ],
    description: 'Social signature tall patiala glass infused with Banarasi paan leaf, gulkand & citrus kick.',
    image: '/assets/photos/patiala-pauwa.jpg',
    badge: 'HOUSE HIT',
    flavorTag: 'PAAN · CITRUS'
  },
  {
    id: 'banarasi-tequila',
    name: 'Banarasi Patiala with Tequila',
    category: 'alcohol',
    subCategory: 'Banarasi Patiala',
    price: 795,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_cocktail',
    batchKey: 'banarasi_tequila',
    pourSpec: '60ml House Tequila · 20ml Paan reduction · 15ml fresh lime · Tajin rim · chilled soda top',
    prepMinutes: 5,
    customizable: true,
    defaultVariant: 'House Tequila · Tajin Rim',
    customizationGroups: [
      {
        title: 'Choose Tequila',
        type: 'radio',
        options: [
          { label: 'House Tequila', priceDelta: 0 },
          { label: 'Jose Cuervo Gold', priceDelta: 220 }
        ]
      },
      {
        title: 'Rim Style',
        type: 'radio',
        options: [
          { label: 'Tajin Rim', priceDelta: 0 },
          { label: 'Rock Salt Rim', priceDelta: 0 },
          { label: 'No Rim', priceDelta: 0 }
        ]
      }
    ],
    description: 'Agave twist on the iconic Banarasi Patiala — zesty, earthy, and dangerously smooth.',
    image: '/assets/photos/patiala-pauwa.jpg',
    badge: 'CROWD FAV',
    flavorTag: 'AGAVE · PAAN'
  },
  {
    id: 'electric-lliit',
    name: 'Electric LLIIT',
    category: 'alcohol',
    subCategory: 'The Longest Long Island',
    price: 1225,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_cocktail',
    batchKey: 'electric_lliit',
    pourSpec: '5-white-spirit 90ml calibrated jig · 25ml Blue Curacao · 30ml sweet & sour · Sprite top (500ml)',
    prepMinutes: 5,
    customizable: true,
    defaultVariant: '500 ml',
    customizationGroups: [
      {
        title: 'Choose Size',
        type: 'radio',
        options: [
          { label: '500 ml Tall', priceDelta: 0 },
          { label: '1000 ml Table Pitcher', priceDelta: 950 }
        ]
      }
    ],
    description: 'The legendary 500ml Longest Long Island Iced Tea electrified with blue curacao & citrus.',
    image: '/assets/hero-bar.svg',
    badge: '500 ML',
    flavorTag: '5 SPIRITS · CITRUS'
  },
  {
    id: 'social-margarita',
    name: 'The Social Margarita',
    category: 'alcohol',
    subCategory: 'Social Lubes',
    price: 595,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_cocktail',
    batchKey: 'social_margarita',
    pourSpec: '60ml House Tequila · 20ml Triple Sec · 25ml lime juice · salted chili rim · shaken hard',
    prepMinutes: 5,
    customizable: true,
    defaultVariant: 'House Tequila · Classic Salt',
    customizationGroups: [
      {
        title: 'Flavour Profile',
        type: 'radio',
        options: [
          { label: 'Classic Salt', priceDelta: 0 },
          { label: 'Spicy Jalapeño', priceDelta: 0 },
          { label: 'Kokum Salt Rim', priceDelta: 30 }
        ]
      }
    ],
    description: 'Crisp, tart, zero-shortcut margarita shaken hard with fresh lime and black-salt kick.',
    image: '/assets/cocktail.svg',
    badge: 'SHAKEN',
    flavorTag: 'TEQUILA · LIME'
  },
  {
    id: 'aacharoska',
    name: 'Aacharoska',
    category: 'alcohol',
    subCategory: 'Social Lubes',
    price: 575,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_cocktail',
    batchKey: 'aacharoska',
    pourSpec: '60ml Vodka · 15ml house mango-pickle brine · crushed lime · rock salt · muddled',
    prepMinutes: 5,
    customizable: false,
    defaultVariant: 'House Vodka',
    description: 'Cult-classic desi caipiroska muddled with tangy Indian aachar spice and lime.',
    image: '/assets/cocktail.svg',
    badge: 'CULT CLASSIC',
    flavorTag: 'TANGY · DESI'
  },
  // GRENADE CANS — Fast Express Lane
  {
    id: 'grenade-gt',
    name: 'Grenade Gin & Tonic',
    category: 'alcohol',
    subCategory: 'Grenade',
    price: 325,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_express',
    batchKey: 'grenade_gt',
    pourSpec: 'Crack chilled Grenade G&T can · serve over rocks glass with lime wheel (60 sec express pull)',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Single Can · Chilled Glass',
    customizationGroups: [
      {
        title: 'Pack Size',
        type: 'radio',
        options: [
          { label: 'Single Can', priceDelta: 0 },
          { label: 'Ice Bucket of 4', priceDelta: 874 }
        ]
      },
      {
        title: 'Serve Style',
        type: 'radio',
        options: [
          { label: 'Chilled Glass + Lime', priceDelta: 0 },
          { label: 'Straight from Can', priceDelta: 0 }
        ]
      }
    ],
    description: 'Ready-to-pour botanical gin & crisp tonic in Social’s signature grenade can. Served ice-cold fast.',
    image: '/assets/hero-bar.svg',
    badge: 'EXPRESS',
    flavorTag: 'GIN · TONIC',
    accentColor: '#10B981'
  },
  {
    id: 'grenade-whisky-soda',
    name: 'Grenade Whisky Soda',
    category: 'alcohol',
    subCategory: 'Grenade',
    price: 325,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_express',
    batchKey: 'grenade_ws',
    pourSpec: 'Crack chilled Grenade Whisky Soda can · tall ice glass (60 sec express pull)',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Single Can',
    customizationGroups: [
      {
        title: 'Pack Size',
        type: 'radio',
        options: [
          { label: 'Single Can', priceDelta: 0 },
          { label: 'Ice Bucket of 4', priceDelta: 874 }
        ]
      }
    ],
    description: 'Smooth Indian grain whisky topped with crisp soda in a chilled pop-top grenade can.',
    image: '/assets/hero-bar.svg',
    badge: 'EXPRESS',
    flavorTag: 'WHISKY · SODA',
    accentColor: '#F59E0B'
  },
  {
    id: 'grenade-whisky-thumsup',
    name: 'Grenade Whisky Thums Up',
    category: 'alcohol',
    subCategory: 'Grenade',
    price: 325,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_express',
    batchKey: 'grenade_wt',
    pourSpec: 'Crack chilled Grenade Whisky Thums Up can · serve with lemon wedge',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Single Can',
    customizationGroups: [
      {
        title: 'Pack Size',
        type: 'radio',
        options: [
          { label: 'Single Can', priceDelta: 0 },
          { label: 'Ice Bucket of 4', priceDelta: 874 }
        ]
      }
    ],
    description: 'Desi house-party classic: whisky & fizzy Thums Up sealed cold and served fast.',
    image: '/assets/hero-bar.svg',
    badge: 'EXPRESS',
    flavorTag: 'WHISKY · COLA',
    accentColor: '#EF4444'
  },
  {
    id: 'grenade-vodka-cran',
    name: 'Grenade Vodka Cranberry',
    category: 'alcohol',
    subCategory: 'Grenade',
    price: 325,
    veg: true,
    taxType: 'alcohol',
    station: 'bar_express',
    batchKey: 'grenade_vc',
    pourSpec: 'Crack chilled Grenade Vodka Cranberry can · garnish orange peel',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Single Can',
    customizationGroups: [
      {
        title: 'Pack Size',
        type: 'radio',
        options: [
          { label: 'Single Can', priceDelta: 0 },
          { label: 'Ice Bucket of 4', priceDelta: 874 }
        ]
      }
    ],
    description: 'Crisp vodka and tart cranberry fizz — zero wait at the bar express rail.',
    image: '/assets/hero-bar.svg',
    badge: 'EXPRESS',
    flavorTag: 'VODKA · CRAN',
    accentColor: '#EC4899'
  },

  // FOOD — Rich Customizations
  {
    id: 'classic-veg-momos',
    name: 'Classic Veggie Momos',
    category: 'food',
    subCategory: 'Momos',
    price: 335,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 10,
    weight: '327 g · 410 kcal',
    customizable: true,
    defaultVariant: 'Steamed (6 pcs) · Medium Chutney',
    customizationGroups: [
      {
        title: 'Preparation Style',
        type: 'radio',
        options: [
          { label: 'Steamed (6 pcs)', priceDelta: 0 },
          { label: 'Pan-Tossed Chilli Garlic', priceDelta: 35 },
          { label: 'Tandoori Smoked', priceDelta: 45 }
        ]
      },
      {
        title: 'Dipping Sauce & Add-ons',
        type: 'check',
        options: [
          { label: 'Extra Fiery Red Chutney', priceDelta: 25 },
          { label: 'Roasted Garlic Mayo Dip', priceDelta: 30 }
        ]
      }
    ],
    description: 'Au naturale hand-pleated veggie momos served hot with our fiery special red dipping sauce.',
    image: '/assets/momos.svg',
    badge: 'BESTSELLER'
  },
  {
    id: 'classic-chicken-momos',
    name: 'Classic Chicken Momos',
    category: 'food',
    subCategory: 'Momos',
    price: 365,
    veg: false,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 10,
    weight: '300 g · 465 kcal',
    customizable: true,
    defaultVariant: 'Steamed (6 pcs)',
    customizationGroups: [
      {
        title: 'Preparation Style',
        type: 'radio',
        options: [
          { label: 'Steamed (6 pcs)', priceDelta: 0 },
          { label: 'Tandoori Charred', priceDelta: 40 },
          { label: 'Kurkure Crispy', priceDelta: 45 }
        ]
      },
      {
        title: 'Dipping Sauce & Add-ons',
        type: 'check',
        options: [
          { label: 'Extra Fiery Red Chutney', priceDelta: 25 },
          { label: 'Chilli Oil Drizzle', priceDelta: 20 }
        ]
      }
    ],
    description: 'Juicy minced chicken dumplings steamed to order with ginger-scallion broth and fiery chutney.',
    image: '/assets/momos.svg',
    badge: 'MOST REORDERED'
  },
  {
    id: 'naga-chilli-toast',
    name: 'Naga Chilli Cheese Toast',
    category: 'food',
    subCategory: 'Snacks And Chaat',
    price: 345,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 8,
    weight: '260 g · 520 kcal',
    customizable: true,
    defaultVariant: 'Original Bhut Jolokia Heat',
    customizationGroups: [
      {
        title: 'Heat Level',
        type: 'radio',
        options: [
          { label: 'Original Bhut Jolokia Heat', priceDelta: 0 },
          { label: 'Medium Spice', priceDelta: 0 },
          { label: 'Extra Cheese Pull', priceDelta: 55 }
        ]
      }
    ],
    description: 'The legendary dish that put Social on the map — melted cheddar spiked with Bhut Jolokia.',
    image: '/assets/snacks.svg',
    badge: 'ICONIC'
  },
  {
    id: 'reloaded-nachos',
    name: 'Fully Reloaded Nachos',
    category: 'food',
    subCategory: 'Snacks And Chaat',
    price: 510,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 8,
    weight: '420 g · 690 kcal',
    customizable: true,
    defaultVariant: 'Veg Loaded',
    customizationGroups: [
      {
        title: 'Topping Upgrade',
        type: 'radio',
        options: [
          { label: 'Veg Loaded (Rajma + Queso)', priceDelta: 0 },
          { label: 'Add Pulled BBQ Chicken', priceDelta: 95 }
        ]
      },
      {
        title: 'Extra Dips',
        type: 'check',
        options: [
          { label: 'Extra Guacamole Scoop', priceDelta: 75 },
          { label: 'Extra Jalapeños & Sour Cream', priceDelta: 45 }
        ]
      }
    ],
    description: 'Tower of house-fried tortilla chips smothered in queso, rajma chilli, sour cream & salsa.',
    image: '/assets/snacks.svg',
    badge: 'SHAREABLE'
  },
  {
    id: 'chilli-potato',
    name: 'Chilli Potato',
    category: 'food',
    subCategory: 'Snacks And Chaat',
    price: 360,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 10,
    weight: '310 g · 480 kcal',
    customizable: true,
    defaultVariant: 'Classic Wok Garlic',
    customizationGroups: [
      {
        title: 'Glaze Style',
        type: 'radio',
        options: [
          { label: 'Classic Wok Garlic', priceDelta: 0 },
          { label: 'Sriracha Fiery Glaze', priceDelta: 0 },
          { label: 'Honey Sesame Toss', priceDelta: 25 }
        ]
      }
    ],
    description: 'Crispy double-fried potato fingers tossed in wok garlic sauce. Prepared classic or sriracha.',
    image: '/assets/snacks.svg'
  },
  {
    id: 'honey-chilli-fries',
    name: 'Honey Chilli Fries',
    category: 'food',
    subCategory: 'Snacks And Chaat',
    price: 395,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 7,
    weight: '295 g · 540 kcal',
    customizable: false,
    defaultVariant: 'Regular',
    description: 'Golden crisp fries glazed in sticky sweet-heat honey chilli reduction with toasted sesame.',
    image: '/assets/snacks.svg'
  },
  {
    id: 'death-wings',
    name: 'Death Wings',
    category: 'food',
    subCategory: 'Platters & Kebabs',
    price: 475,
    veg: false,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 12,
    weight: '350 g · 580 kcal',
    customizable: true,
    defaultVariant: 'Full Ghost-Pepper Heat',
    customizationGroups: [
      {
        title: 'Sauce Level',
        type: 'radio',
        options: [
          { label: 'Full Ghost-Pepper Heat', priceDelta: 0 },
          { label: 'Silly Mild Honey-BBQ', priceDelta: 0 }
        ]
      }
    ],
    description: 'Crispy chicken wings drowned in Social’s notorious ghost-pepper glaze. Served with cooling ranch.',
    image: '/assets/snacks.svg',
    badge: 'SPICY'
  },
  {
    id: 'killer-kebab-platter',
    name: 'Killer Kebab Platter',
    category: 'food',
    subCategory: 'Platters & Kebabs',
    price: 945,
    veg: false,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 15,
    weight: '640 g · 980 kcal',
    customizable: true,
    defaultVariant: 'Full Platter',
    customizationGroups: [
      {
        title: 'Platter Size',
        type: 'radio',
        options: [
          { label: 'Full Platter (4-6 Guests)', priceDelta: 0 },
          { label: 'Add 2 Roomali Rotis', priceDelta: 90 }
        ]
      }
    ],
    description: 'Loaded tandoor showcase: chicken malai tikka, seekh kebab, tandoori wings, mint chutney & laccha pyaaz.',
    image: '/assets/momos.svg',
    badge: 'TABLE FEAST'
  },
  {
    id: 'china-box-manchurian',
    name: 'The Social China Box Veg Manchurian',
    category: 'food',
    subCategory: 'China Box',
    price: 435,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 10,
    weight: '450 g · 640 kcal',
    customizable: true,
    defaultVariant: 'Fried Rice, Kung Pao Sauce',
    customizationGroups: [
      {
        title: 'Choose Base',
        type: 'radio',
        options: [
          { label: 'Burnt Garlic Fried Rice', priceDelta: 0 },
          { label: 'Street Hakka Noodles', priceDelta: 0 }
        ]
      },
      {
        title: 'Choose Sauce',
        type: 'radio',
        options: [
          { label: 'Kung Pao Sauce', priceDelta: 0 },
          { label: 'Chilli Pepper Garlic', priceDelta: 0 },
          { label: 'Hunan Black Bean', priceDelta: 20 }
        ]
      }
    ],
    description: 'Build-your-own steaming wok meal box packed with veg manchurian balls and smoky street rice.',
    image: '/assets/momos.svg'
  },
  {
    id: 'black-label-butter-chicken',
    name: 'Black Label Butter Chicken',
    category: 'food',
    subCategory: 'Mains',
    price: 595,
    veg: false,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 14,
    weight: '480 g · 760 kcal',
    customizable: true,
    defaultVariant: 'With 2 Ulte Tawe Ka Paratha',
    customizationGroups: [
      {
        title: 'Bread Pairing',
        type: 'radio',
        options: [
          { label: '2 Ulte Tawe Ka Paratha', priceDelta: 0 },
          { label: '2 Butter Garlic Naan', priceDelta: 30 },
          { label: 'Jeera Basmati Rice', priceDelta: 0 }
        ]
      }
    ],
    description: 'Velvety makhani gravy flambéed with smoky whisky notes, charred chicken tikka & flaky parathas.',
    image: '/assets/momos.svg',
    badge: 'CHEF HIT'
  },

  // SALTY LITTLE THINGS
  {
    id: 'crispy-corn-chakhna',
    name: 'Crispy Corn Chakhna',
    category: 'salty-things',
    subCategory: 'Chakhna',
    price: 410,
    veg: true,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 6,
    weight: '240 g · 390 kcal',
    customizable: false,
    defaultVariant: 'Standard',
    description: 'Crackling golden corn kernels tossed in chatpata masala, green chillies, onion & lime.',
    image: '/assets/snacks.svg',
    badge: 'BAR PARTNER'
  },
  {
    id: 'prawn-monaco-bites',
    name: 'Prawn Monaco Bites',
    category: 'salty-things',
    subCategory: 'Chakhna',
    price: 295,
    veg: false,
    taxType: 'food',
    station: 'kitchen',
    prepMinutes: 7,
    weight: '180 g · 310 kcal',
    customizable: false,
    defaultVariant: '6 Pieces',
    description: 'Nostalgic salted Monaco biscuits crowned with spiced coastal butter-garlic prawns.',
    image: '/assets/snacks.svg',
    badge: 'NOSTALGIA'
  },

  // NON-ALCOHOLIC & DOPE COFFEE ROASTERS
  {
    id: 'fresh-lime-soda',
    name: 'Fresh Lime Soda',
    category: 'non-alcohol',
    subCategory: 'Coolers',
    price: 185,
    veg: true,
    taxType: 'food',
    station: 'bar_express',
    batchKey: 'fresh_lime_soda',
    pourSpec: 'Fresh pressed lime · rock salt/sugar syrup per ticket · chilled soda top',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Sweet & Salted',
    customizationGroups: [
      {
        title: 'Mix Style',
        type: 'radio',
        options: [
          { label: 'Sweet & Salted', priceDelta: 0 },
          { label: 'Only Salted', priceDelta: 0 },
          { label: 'Only Sweet', priceDelta: 0 }
        ]
      }
    ],
    description: 'Classic tall cooler pressed fresh — the ultimate palate reset between rounds.',
    image: '/assets/hero-bar.svg'
  },
  {
    id: 'oreo-mud-pot',
    name: 'Oreo Mud Pot Shake',
    category: 'non-alcohol',
    subCategory: 'Shakes',
    price: 315,
    veg: true,
    taxType: 'food',
    station: 'bar_cocktail',
    batchKey: 'oreo_mud_pot',
    pourSpec: 'Blend double Oreo + chocolate gelato · serve in terracotta pot with mint sprig',
    prepMinutes: 4,
    customizable: false,
    defaultVariant: 'Regular',
    description: 'Thick chocolate-cookie shake served in a chilled earthen pot topped with biscuit soil.',
    image: '/assets/cocktail.svg',
    badge: 'ICONIC'
  },
  {
    id: 'dope-cold-brew',
    name: 'Dope Cold Brew Tonic',
    category: 'dope-coffee',
    subCategory: 'Cold Brews',
    price: 265,
    veg: true,
    taxType: 'food',
    station: 'bar_express',
    batchKey: 'dope_cold_brew',
    pourSpec: '90ml 18-hr Chikmagalur cold brew concentrate · Indian tonic · orange twist',
    prepMinutes: 2,
    customizable: true,
    defaultVariant: 'Orange Tonic',
    customizationGroups: [
      {
        title: 'Pour Style',
        type: 'radio',
        options: [
          { label: 'Orange Tonic', priceDelta: 0 },
          { label: 'Black Over Ice', priceDelta: 0 },
          { label: 'Hazelnut Oat Milk', priceDelta: 40 }
        ]
      }
    ],
    description: 'Single-estate Chikmagalur beans steeped 18 hours, poured over crisp tonic for Social Works hours.',
    image: '/assets/venue.svg',
    badge: 'SOCIAL WORKS'
  },
  {
    id: 'dope-vietnamese-iced',
    name: 'Dope Vietnamese Iced Coffee',
    category: 'dope-coffee',
    subCategory: 'Espresso Bar',
    price: 275,
    veg: true,
    taxType: 'food',
    station: 'bar_express',
    batchKey: 'dope_viet',
    pourSpec: 'Double ristretto Dope roast · 30ml condensed milk · poured over cracked ice',
    prepMinutes: 3,
    customizable: false,
    defaultVariant: 'Iced',
    description: 'Bold dark-roast espresso swirled with velvety condensed milk over cracked ice.',
    image: '/assets/venue.svg'
  }
];

function createInitialState() {
  const now = Date.now();
  const ago = (m) => new Date(now - m * 60000).toISOString();
  const fromNowSec = (s) => new Date(now + s * 1000).toISOString();

  return {
    outletId: 'cyber-hub',
    outlets: OUTLETS,
    categories: MENU_CATEGORIES,
    menu: MENU_ITEMS.map((m) => ({ ...m, available: true })),
    happenings: buildHappenings(now),
    shiftLedger: { settledRevenue: 48620, settledBills: 31, coversServed: 104, pingsResolved: 0, pingResolveSecTotal: 0 },
    tables: [
      {
        id: 'T-24',
        label: 'Table T-24',
        zone: 'Main Floor',
        capacity: 6,
        status: 'ordering',
        acousticTag: 'Balanced',
        serverName: 'Rohan K.',
        seatedAt: ago(82),
        guestName: 'Aryan Sharma',
        partySize: 5,
        tablemates: ['Aryan Sharma', 'Kabir M.', 'Riya S.'],
        joinCode: 'SOC-T24',
        loyaltyTier: 'Tier 3 · VVIP',
        discountPct: 15,
        currentOrderId: '1026-2114-6',
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'T-11',
        label: 'Table T-11',
        zone: 'Main Floor',
        capacity: 4,
        status: 'ordering',
        acousticTag: 'Lively · Near DJ',
        serverName: 'Meera S.',
        seatedAt: ago(34),
        guestName: 'Kabir Malhotra',
        partySize: 4,
        tablemates: ['Kabir Malhotra', 'Zoya K.'],
        joinCode: 'SOC-T11',
        loyaltyTier: 'Tier 4 · All Access',
        discountPct: 15,
        currentOrderId: '1026-2119-2',
        serviceChargeOptIn: true,
        pings: [
          { id: 'ping-1', type: '#paani', note: 'Need 4 fresh water glasses', createdAt: ago(3), resolved: false }
        ]
      },
      {
        id: 'T-14',
        label: 'Table T-14',
        zone: 'Main Floor',
        capacity: 4,
        status: 'bill_requested',
        acousticTag: 'Balanced',
        serverName: 'Rohan K.',
        seatedAt: ago(96),
        guestName: 'Neha Verma',
        partySize: 3,
        tablemates: ['Neha Verma'],
        joinCode: 'SOC-T14',
        loyaltyTier: 'Tier 2 · VIP',
        discountPct: 10,
        currentOrderId: '1026-2108-9',
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'T-18',
        label: 'Table T-18',
        zone: 'Main Floor',
        capacity: 6,
        status: 'cleaning',
        acousticTag: 'Balanced',
        serverName: 'Vikram D.',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-T18',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'T-21',
        label: 'Table T-21',
        zone: 'Main Floor',
        capacity: 2,
        status: 'available',
        acousticTag: 'Quiet Corner',
        serverName: 'Meera S.',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-T21',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'B-01',
        label: 'Bar B-01',
        zone: 'Bar High-Tops',
        capacity: 2,
        status: 'seated',
        acousticTag: 'High Energy · Bar Rail',
        serverName: 'Arjun (Bar)',
        seatedAt: ago(21),
        guestName: 'Siddharth Rao',
        partySize: 2,
        tablemates: ['Siddharth Rao'],
        joinCode: 'SOC-B01',
        loyaltyTier: 'Tier 2 · VIP',
        discountPct: 10,
        currentOrderId: '1026-2122-1',
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'B-02',
        label: 'Bar B-02',
        zone: 'Bar High-Tops',
        capacity: 3,
        status: 'available',
        acousticTag: 'High Energy · Bar Rail',
        serverName: 'Arjun (Bar)',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-B02',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'B-03',
        label: 'Bar B-03',
        zone: 'Bar High-Tops',
        capacity: 4,
        status: 'reserved',
        acousticTag: 'High Energy · Bar Rail',
        serverName: 'Arjun (Bar)',
        seatedAt: null,
        guestName: 'Ananya (Reserved 9:45 PM)',
        partySize: 4,
        tablemates: ['Ananya'],
        joinCode: 'SOC-B03',
        loyaltyTier: 'Tier 4 · All Access',
        discountPct: 15,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'O-01',
        label: 'Terrace O-01',
        zone: 'Terrace',
        capacity: 4,
        status: 'seated',
        acousticTag: 'Open Air · Breezy',
        serverName: 'Priya N.',
        seatedAt: ago(47),
        guestName: 'Devika Joshi',
        partySize: 4,
        tablemates: ['Devika Joshi', 'Nikhil P.'],
        joinCode: 'SOC-O01',
        loyaltyTier: 'Tier 3 · VVIP',
        discountPct: 15,
        currentOrderId: '1026-2117-5',
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'O-02',
        label: 'Terrace O-02',
        zone: 'Terrace',
        capacity: 6,
        status: 'available',
        acousticTag: 'Open Air · Breezy',
        serverName: 'Priya N.',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-O02',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'R-01',
        label: 'Room R-01 · The Vault',
        zone: 'Private Rooms',
        capacity: 10,
        status: 'seated',
        acousticTag: 'Private · Sound-Buffered',
        serverName: 'Vikram D.',
        seatedAt: ago(55),
        guestName: 'Rhea Kapoor (Team Offsite)',
        partySize: 9,
        tablemates: ['Rhea Kapoor', 'Vikrant M.', 'Aditi R.'],
        joinCode: 'SOC-R01',
        loyaltyTier: 'Tier 4 · All Access',
        discountPct: 15,
        currentOrderId: '1026-2116-8',
        serviceChargeOptIn: true,
        pings: []
      },
      {
        id: 'R-02',
        label: 'Room R-02 · Ruin Booth',
        zone: 'Private Rooms',
        capacity: 8,
        status: 'available',
        acousticTag: 'Semi-Private Booth',
        serverName: 'Vikram D.',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-R02',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      },
      {
        id: 'W-01',
        label: 'Works W-01 · Pod',
        zone: 'SOCIAL Works',
        capacity: 4,
        status: 'available',
        acousticTag: 'Quiet · Power + Wi-Fi',
        serverName: 'Priya N.',
        seatedAt: null,
        guestName: null,
        partySize: 0,
        tablemates: [],
        joinCode: 'SOC-W01',
        loyaltyTier: null,
        discountPct: 0,
        currentOrderId: null,
        serviceChargeOptIn: false,
        pings: []
      }
    ],

    // ENTRY QR GATE PASS QUEUE (Replaces dedicated entry hostess; guests scan 1 Entry QR & flash pass to Guard)
    waitlist: [
      {
        id: 'WL-101',
        token: '#S01',
        guestName: 'Tanvi Khanna',
        phone: '+91 98110 44210',
        partySize: 4,
        zonePreference: 'Main Floor',
        reservationType: 'Entry QR Scan',
        loyaltyTier: 'Tier 4 · All Access',
        joinedAt: ago(14),
        quotedWaitMin: 12,
        status: 'notified',
        notes: 'Celebrating birthday · requested non-speaker table',
        assignedTableId: 'T-21'
      },
      {
        id: 'WL-102',
        token: '#S02',
        guestName: 'Raghav & Crew',
        phone: '+91 98731 89011',
        partySize: 7,
        zonePreference: 'Private Rooms',
        reservationType: 'Entry QR Scan',
        loyaltyTier: 'Tier 3 · VVIP',
        joinedAt: ago(11),
        quotedWaitMin: 15,
        status: 'waiting',
        notes: 'Booth or private room for team drinks',
        assignedTableId: null
      },
      {
        id: 'WL-103',
        token: '#S03',
        guestName: 'Ishaan Gupta',
        phone: '+91 99102 66451',
        partySize: 2,
        zonePreference: 'Bar High-Tops',
        reservationType: 'Entry QR Scan',
        loyaltyTier: 'Tier 1 · Insider',
        joinedAt: ago(6),
        quotedWaitMin: 8,
        status: 'waiting',
        notes: 'Quick drinks before movie',
        assignedTableId: null
      },
      {
        id: 'WL-104',
        token: '#S04',
        guestName: 'Meenakshi Iyer',
        phone: '+91 98201 33490',
        partySize: 5,
        zonePreference: 'Terrace',
        reservationType: 'Entry QR Scan',
        loyaltyTier: 'Tier 2 · VIP',
        joinedAt: ago(4),
        quotedWaitMin: 18,
        status: 'waiting',
        notes: 'Booked 9:30 PM slot · scanned Entry QR',
        assignedTableId: null
      }
    ],

    // ACTIVE ORDERS (Includes Co-Orderer "orderedBy", Synced Timers, Nudge +20%, Auto ₹50 Delay Comp, & Bill Lock State)
    orders: [
      {
        id: '1026-2114-6',
        tableId: 'T-24',
        guestName: 'Aryan Sharma',
        discountPct: 15,
        paid: false,
        billLockState: 'ordering', // 'ordering' | 'locked_once' | 'locked_final'
        reopenUsed: false,
        createdAt: ago(82),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(80),
            items: [
              { id: 'itm-1', menuId: 'banarasi-tequila', name: 'Banarasi Patiala with Tequila', variant: 'House Tequila', qty: 1, rate: 795, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_tequila', orderedBy: 'Aryan Sharma', status: 'served', initialPrepSec: 300, dueAt: ago(75), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(80) }
            ]
          },
          {
            roundNumber: 2,
            placedAt: ago(71),
            items: [
              { id: 'itm-2', menuId: 'reloaded-nachos', name: 'Fully Reloaded Nachos', variant: 'Veg Loaded', qty: 1, rate: 510, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Riya S.', status: 'served', initialPrepSec: 480, dueAt: ago(63), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(71) },
              { id: 'itm-3', menuId: 'crispy-corn-chakhna', name: 'Crispy Corn Chakhna', variant: 'Standard', qty: 1, rate: 410, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Kabir M.', status: 'served', initialPrepSec: 360, dueAt: ago(65), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(71) },
              { id: 'itm-4', menuId: 'prawn-monaco-bites', name: 'Prawn Monaco Bites', variant: '6 Pieces', qty: 1, rate: 295, veg: false, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Aryan Sharma', status: 'served', initialPrepSec: 420, dueAt: ago(64), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(71) }
            ]
          },
          {
            roundNumber: 3,
            placedAt: ago(58),
            items: [
              { id: 'itm-5', menuId: 'electric-lliit', name: 'Electric LLIIT', variant: '500 ml', qty: 1, rate: 1225, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'electric_lliit', orderedBy: 'Kabir M.', status: 'served', initialPrepSec: 300, dueAt: ago(53), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(58) },
              { id: 'itm-6', menuId: 'banarasi-vodka', name: 'Banarasi Patiala with Vodka', variant: 'House Vodka', qty: 2, rate: 695, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_vodka', orderedBy: 'Aryan Sharma', status: 'served', initialPrepSec: 300, dueAt: ago(53), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(58) }
            ]
          },
          {
            roundNumber: 4,
            placedAt: ago(44),
            items: [
              { id: 'itm-7', menuId: 'social-margarita', name: 'The Social Margarita', variant: 'House Tequila', qty: 1, rate: 595, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'social_margarita', orderedBy: 'Riya S.', status: 'served', initialPrepSec: 300, dueAt: ago(39), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(44) }
            ]
          },
          {
            roundNumber: 5,
            placedAt: ago(31),
            items: [
              { id: 'itm-8', menuId: 'grenade-gt', name: 'Grenade Gin & Tonic', variant: 'Single Can', qty: 1, rate: 325, veg: true, taxType: 'alcohol', station: 'bar_express', batchKey: 'grenade_gt', orderedBy: 'Riya S.', status: 'served', initialPrepSec: 120, dueAt: ago(29), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(31) },
              { id: 'itm-9', menuId: 'banarasi-vodka', name: 'Banarasi Patiala with Vodka', variant: 'House Vodka', qty: 3, rate: 695, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_vodka', orderedBy: 'Aryan Sharma', status: 'served', initialPrepSec: 300, dueAt: ago(26), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(31) }
            ]
          },
          {
            roundNumber: 6,
            placedAt: ago(22),
            items: [
              { id: 'itm-10', menuId: 'honey-chilli-fries', name: 'Honey Chilli Fries', variant: 'Regular', qty: 1, rate: 395, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Kabir M.', status: 'served', initialPrepSec: 420, dueAt: ago(15), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(22) }
            ]
          },
          {
            roundNumber: 7,
            placedAt: ago(10),
            items: [
              { id: 'itm-11', menuId: 'killer-kebab-platter', name: 'Killer Kebab Platter', variant: 'Full', qty: 1, rate: 945, veg: false, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Kabir M.', status: 'ready', initialPrepSec: 900, dueAt: fromNowSec(80), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(10) },
              { id: 'itm-12', menuId: 'china-box-manchurian', name: 'The Social China Box Veg Manchurian', variant: 'Fried Rice, Kung Pao Sauce', qty: 1, rate: 435, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Riya S.', status: 'preparing', initialPrepSec: 600, dueAt: fromNowSec(215), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(10) }
            ]
          },
          {
            roundNumber: 8,
            placedAt: ago(6),
            items: [
              { id: 'itm-13', menuId: 'grenade-gt', name: 'Grenade Gin & Tonic', variant: 'Single Can', qty: 1, rate: 325, veg: true, taxType: 'alcohol', station: 'bar_express', batchKey: 'grenade_gt', orderedBy: 'Riya S.', status: 'ready', initialPrepSec: 120, dueAt: fromNowSec(35), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(2) },
              // Intentionally past its initial 5-min timer so you can immediately demo "Nudge (+20% grace)" -> ₹50 Comp!
              { id: 'itm-14', menuId: 'banarasi-vodka', name: 'Banarasi Patiala with Vodka', variant: 'House Vodka', qty: 3, rate: 695, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_vodka', orderedBy: 'Aryan Sharma', status: 'queued', initialPrepSec: 300, dueAt: ago(1), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(6) }
            ]
          }
        ]
      },
      // Peer tables for Smart Bar Batching
      {
        id: '1026-2119-2',
        tableId: 'T-11',
        guestName: 'Kabir Malhotra',
        discountPct: 15,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: ago(34),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(4),
            items: [
              { id: 'itm-20', menuId: 'banarasi-vodka', name: 'Banarasi Patiala with Vodka', variant: 'House Vodka', qty: 2, rate: 695, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_vodka', orderedBy: 'Kabir Malhotra', status: 'queued', initialPrepSec: 300, dueAt: fromNowSec(95), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(4) },
              { id: 'itm-21', menuId: 'classic-chicken-momos', name: 'Classic Chicken Momos', variant: 'Steamed (6 pcs)', qty: 2, rate: 365, veg: false, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Zoya K.', status: 'preparing', initialPrepSec: 600, dueAt: fromNowSec(320), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(4) }
            ]
          }
        ]
      },
      {
        id: '1026-2116-8',
        tableId: 'R-01',
        guestName: 'Rhea Kapoor (Team Offsite)',
        discountPct: 15,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: ago(55),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(50),
            items: [
              { id: 'itm-30', menuId: 'naga-chilli-toast', name: 'Naga Chilli Cheese Toast', variant: 'Original Heat', qty: 2, rate: 345, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Rhea Kapoor', status: 'served', initialPrepSec: 480, dueAt: ago(42), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(50) },
              { id: 'itm-31', menuId: 'death-wings', name: 'Death Wings', variant: 'Full Heat', qty: 2, rate: 475, veg: false, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Vikrant M.', status: 'served', initialPrepSec: 720, dueAt: ago(38), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(50) }
            ]
          },
          {
            roundNumber: 2,
            placedAt: ago(2),
            items: [
              { id: 'itm-32', menuId: 'banarasi-vodka', name: 'Banarasi Patiala with Vodka', variant: 'House Vodka', qty: 2, rate: 695, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'banarasi_vodka', orderedBy: 'Aditi R.', status: 'queued', initialPrepSec: 300, dueAt: fromNowSec(185), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(2) },
              { id: 'itm-33', menuId: 'electric-lliit', name: 'Electric LLIIT', variant: '500 ml', qty: 2, rate: 1225, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'electric_lliit', orderedBy: 'Vikrant M.', status: 'preparing', initialPrepSec: 300, dueAt: fromNowSec(150), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(2) },
              { id: 'itm-34', menuId: 'grenade-whisky-thumsup', name: 'Grenade Whisky Thums Up', variant: 'Single Can', qty: 3, rate: 325, veg: true, taxType: 'alcohol', station: 'bar_express', batchKey: 'grenade_wt', orderedBy: 'Rhea Kapoor', status: 'queued', initialPrepSec: 120, dueAt: fromNowSec(55), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(2) }
            ]
          }
        ]
      },
      {
        id: '1026-2117-5',
        tableId: 'O-01',
        guestName: 'Devika Joshi',
        discountPct: 15,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: ago(47),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(5),
            items: [
              { id: 'itm-40', menuId: 'social-margarita', name: 'The Social Margarita', variant: 'Spicy Jalapeño', qty: 2, rate: 595, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'social_margarita', orderedBy: 'Devika Joshi', status: 'queued', initialPrepSec: 300, dueAt: fromNowSec(45), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(5) },
              { id: 'itm-41', menuId: 'classic-veg-momos', name: 'Classic Veggie Momos', variant: 'Steamed (6 pcs)', qty: 1, rate: 335, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Nikhil P.', status: 'queued', initialPrepSec: 600, dueAt: fromNowSec(310), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(5) }
            ]
          }
        ]
      },
      {
        id: '1026-2122-1',
        tableId: 'B-01',
        guestName: 'Siddharth Rao',
        discountPct: 10,
        paid: false,
        billLockState: 'ordering',
        reopenUsed: false,
        createdAt: ago(21),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(3),
            items: [
              { id: 'itm-50', menuId: 'social-margarita', name: 'The Social Margarita', variant: 'Classic Salt', qty: 1, rate: 595, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'social_margarita', orderedBy: 'Siddharth Rao', status: 'queued', initialPrepSec: 300, dueAt: fromNowSec(120), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(3) },
              { id: 'itm-51', menuId: 'chilli-potato', name: 'Chilli Potato', variant: 'Sriracha Fiery Glaze', qty: 1, rate: 360, veg: true, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Siddharth Rao', status: 'ready', initialPrepSec: 600, dueAt: fromNowSec(25), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(6) }
            ]
          }
        ]
      },
      {
        id: '1026-2108-9',
        tableId: 'T-14',
        guestName: 'Neha Verma',
        discountPct: 10,
        paid: false,
        billLockState: 'locked_once',
        reopenUsed: false,
        createdAt: ago(96),
        rounds: [
          {
            roundNumber: 1,
            placedAt: ago(90),
            items: [
              { id: 'itm-60', menuId: 'black-label-butter-chicken', name: 'Black Label Butter Chicken', variant: 'With 2 Ulte Tawe Ka Paratha', qty: 1, rate: 595, veg: false, taxType: 'food', station: 'kitchen', batchKey: null, orderedBy: 'Neha Verma', status: 'served', initialPrepSec: 840, dueAt: ago(76), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(90) },
              { id: 'itm-61', menuId: 'aacharoska', name: 'Aacharoska', variant: 'House Vodka', qty: 2, rate: 575, veg: true, taxType: 'alcohol', station: 'bar_cocktail', batchKey: 'aacharoska', orderedBy: 'Neha Verma', status: 'served', initialPrepSec: 300, dueAt: ago(85), nudged: false, nudgeAddedSec: 0, nudgeDueAt: null, delayCompApplied: false, placedAt: ago(90) }
            ]
          }
        ]
      }
    ],

    // GAMIFIED SOCIAL CLUB PROFILE (Official Tiers: Insider -> VIP -> VVIP -> All Access)
    loyaltyProfile: {
      name: 'Aryan Sharma',
      tierLevel: 3, // 1=Insider, 2=VIP, 3=VVIP, 4=All Access
      tierName: 'VVIP',
      nextTierName: 'All Access',
      points: 4280,
      pointsToNext: 720,
      visitsThisYear: 11,
      streakWeeks: 3,
      streakMultiplier: '2× PTS',
      mysteryScratchClaimed: false,
      mysteryReward: 'Free Classic Veggie Momos on your next round!',
      frequentMenuIds: ['banarasi-vodka', 'grenade-gt', 'classic-chicken-momos', 'reloaded-nachos'],
      passportStamps: [
        { outlet: 'Cyber Hub', city: 'Gurugram', stamped: true },
        { outlet: 'Hauz Khas', city: 'Delhi', stamped: true },
        { outlet: 'Church Street', city: 'Bengaluru', stamped: true },
        { outlet: 'Khar', city: 'Mumbai', stamped: false },
        { outlet: 'Indiranagar', city: 'Bengaluru', stamped: false }
      ],
      quests: [
        { id: 'q-patiala', title: 'The Patiala Pro', desc: 'Order 3 Banarasi Patialas in a month', progress: 3, target: 3, rewardPts: 250, claimed: false },
        { id: 'q-squad', title: 'Table QR Squad Host', desc: 'Co-order with 2+ friends on one Table QR', progress: 3, target: 2, rewardPts: 300, claimed: false },
        { id: 'q-works', title: 'SOCIAL Works Hustler', desc: '2 weekday Dope Coffee check-ins before 4 PM', progress: 1, target: 2, rewardPts: 200, claimed: false },
        { id: 'q-explorer', title: 'antiSOCIAL Night Owl', desc: 'RSVP & check in to 1 weekend live gig', progress: 0, target: 1, rewardPts: 400, claimed: false }
      ],
      tiers: [
        { level: 1, name: 'Insider', minPts: 0, discount: 'Auto-Enrol · 5% Pts', perks: ['Auto-enrolled on 1st bill', 'Live Entry QR Guard Pass', 'Zero-lag table ordering'] },
        { level: 2, name: 'VIP', minPts: 1500, discount: '10% Off Table Bills', perks: ['"Your Usuals" 1-tap quick menu', '10% lump-sum bill discount', 'Early antiSOCIAL gig RSVPs'] },
        { level: 3, name: 'VVIP', minPts: 3500, discount: '15% Off + Priority Gate', perks: ['15% lump-sum bill discount', 'Priority Entry QR lane (-40% wait)', 'Birthday Bottle + 2 Works Day Passes'] },
        { level: 4, name: 'All Access', minPts: 5000, discount: '20% Off + Physical Card', perks: ['Physical All Access Metal Card', 'Zero Door Wait + VIP Vault Priority', 'Secret Experimental Menu Tastings'] }
      ]
    },

    metrics: {
      batchesCompletedToday: 29,
      avgBarTicketSeconds: 215,
      avgWaitlistAccuracyPct: 96,
      delayCompsIssuedToday: 0,
      doorStaffRedeployed: 2
    }
  };
}

module.exports = {
  OUTLETS,
  MENU_CATEGORIES,
  MENU_ITEMS,
  buildHappenings,
  createInitialState
};
