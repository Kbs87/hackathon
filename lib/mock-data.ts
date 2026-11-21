import { UserProfile, ProductItem, TruckVehicle, LaborCrewTeam, AddisLocation, ActiveOrder } from './types';

export const MOCK_USERS: Record<string, UserProfile> = {
  BUYER: {
    id: 'user-buyer-1',
    name: 'Abebe Kebede',
    phone: '+251 911 482 910',
    email: 'abebe.k@abyssiniacontractors.et',
    role: 'BUYER',
    companyName: 'Abyssinia Contractors PLC (Site 4)',
    subCity: 'Bole',
    isVerified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    rating: 4.9,
  },
  SUPPLIER: {
    id: 'user-supplier-1',
    name: 'Mulugeta Tadesse',
    phone: '+251 912 839 201',
    email: 'mulugeta@dangotedepot-gotera.et',
    role: 'SUPPLIER',
    companyName: 'National & Dangote Cement Central Depot',
    subCity: 'Gotera',
    isVerified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    rating: 4.95,
  },
  DRIVER: {
    id: 'user-driver-1',
    name: 'Getachew Bekele',
    phone: '+251 913 902 814',
    email: 'getachew.b@isuzulogistics.et',
    role: 'DRIVER',
    companyName: 'Gotera Isuzu Owner-Operator Fleet',
    subCity: 'Gotera',
    isVerified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    rating: 4.88,
  },
  ADMIN: {
    id: 'user-admin-1',
    name: 'Bethelhem Hailu',
    phone: '+251 911 000 777',
    email: 'bethelhem@buildlink.et',
    role: 'ADMIN',
    companyName: 'BuildLink Ethiopia Operations HQ',
    subCity: 'Bole',
    isVerified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
    rating: 5.0,
  }
};

export const ADDIS_LOCATIONS: AddisLocation[] = [
  { id: 'loc-bole', name: 'Bole (Bulbula / Atlas / Rwanda)', amharicName: 'ቦሌ', lat: 9.0054, lng: 38.7836, type: 'SUB_CITY', description: 'Commercial & High-rise Residential Corridor' },
  { id: 'loc-gotera', name: 'Gotera Interchange & Depot Hub', amharicName: 'ጎተራ', lat: 8.9892, lng: 38.7521, type: 'FREIGHT_TARA', description: 'Primary Cement & Steel Wholesale Center' },
  { id: 'loc-kaliti', name: 'Kaliti Freight Port & Customs', amharicName: 'ቃሊቲ', lat: 8.9183, lng: 38.7584, type: 'FREIGHT_TARA', description: 'Heavy Aggregate, Sand & Dry Port Entry' },
  { id: 'loc-megenagna', name: 'Megenagna Station & Tara', amharicName: 'መገናኛ', lat: 9.0215, lng: 38.8021, type: 'FREIGHT_TARA', description: 'East Addis Isuzu & Sino Truck Hub' },
  { id: 'loc-cmc', name: 'CMC & Real Estate Village', amharicName: 'ሲኤምሲ', lat: 9.0221, lng: 38.8354, type: 'CONSTRUCTION_HUB', description: 'Fast Expanding Residential Towers' },
  { id: 'loc-ayat', name: 'Ayat Construction Zone', amharicName: 'አያት', lat: 9.0384, lng: 38.8681, type: 'CONSTRUCTION_HUB', description: 'High-Density G+4 and Villa Developments' },
  { id: 'loc-merkato', name: 'Merkato Industrial & Hardware', amharicName: 'መርካቶ', lat: 9.0321, lng: 38.7354, type: 'DEPOT', description: 'Hardware, Tools & Finishing Warehouse' },
  { id: 'loc-lebu', name: 'Lebu / Jemo Commercial Hub', amharicName: 'ለቡ / ጀምኦ', lat: 8.9642, lng: 38.7185, type: 'CONSTRUCTION_HUB', description: 'Southwest Construction Corridor' },
  { id: 'loc-torhailoch', name: 'Tor Hailoch Tara', amharicName: 'ጦር ኃይሎች', lat: 9.0112, lng: 38.7289, type: 'FREIGHT_TARA', description: 'West Addis Isuzu Logistics Depot' },
  { id: 'loc-akaki', name: 'Akaki Quarry & Industrial Tara', amharicName: 'አቃቂ', lat: 8.8821, lng: 38.7845, type: 'DEPOT', description: 'Stone Crushing, Basalt Aggregate & Sand' },
  { id: 'loc-piassa', name: 'Piassa & Arada Heritage Area', amharicName: 'ፒያሳ', lat: 9.0345, lng: 38.7512, type: 'SUB_CITY', description: 'Inner City Redevelopment & Renovation' }
];

export const MOCK_PRODUCTS: ProductItem[] = [
  {
    id: 'prod-cement-dangote',
    name: 'Dangote 42.5R Portland High-Grade Cement',
    amharicName: 'ዳንጎቴ 42.5R ሲሚንቶ',
    category: 'CEMENT',
    gradeOrSpec: 'Grade 42.5R High Rapid Hardening',
    unitOfMeasure: 'Quintal (50kg Bag)',
    pricePerUnit: 1180,
    delalaAvgPrice: 1350,
    minOrderQty: 50,
    inStockQty: 2400,
    originLocation: 'Dangote Factory Depot, Gotera',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400'
  },
  {
    id: 'prod-cement-derba',
    name: 'Derba OPC 42.5N Structural Cement',
    amharicName: 'ደርባ OPC 42.5N ሲሚንቶ',
    category: 'CEMENT',
    gradeOrSpec: 'Ordinary Portland Cement (OPC 42.5N)',
    unitOfMeasure: 'Quintal (50kg Bag)',
    pricePerUnit: 1150,
    delalaAvgPrice: 1320,
    minOrderQty: 40,
    inStockQty: 1800,
    originLocation: 'Derba Depot, Kaliti Customs Port',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400'
  },
  {
    id: 'prod-cement-muger',
    name: 'Muger PPC 32.5N Masonry Cement',
    amharicName: 'ሙገር PPC 32.5N ሲሚንቶ',
    category: 'CEMENT',
    gradeOrSpec: 'Pozzolana Portland Cement (PPC 32.5N)',
    unitOfMeasure: 'Quintal (50kg Bag)',
    pricePerUnit: 1020,
    delalaAvgPrice: 1200,
    minOrderQty: 50,
    inStockQty: 3100,
    originLocation: 'Muger Distribution Hub, Tor Hailoch',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400'
  },
  {
    id: 'prod-sand-mojo',
    name: 'Mojo Coarse River Sand (Screened 02)',
    amharicName: 'የሞጆ ወንዝ አሸዋ (የተጣራ)',
    category: 'SAND',
    gradeOrSpec: 'Coarse River Quartz (Silt content < 3%)',
    unitOfMeasure: 'm³ (Cubic Meter)',
    pricePerUnit: 1850,
    delalaAvgPrice: 2300,
    minOrderQty: 7,
    inStockQty: 450,
    originLocation: 'Mojo Sand Depot, Kaliti Customs',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=400'
  },
  {
    id: 'prod-sand-langano',
    name: 'Langano Red Masonry & Plaster Sand',
    amharicName: 'የላንጋኖ ቀይ አሸዋ ለፕላስተር',
    category: 'SAND',
    gradeOrSpec: 'Fine Grain High-Adhesion Finishing',
    unitOfMeasure: 'm³ (Cubic Meter)',
    pricePerUnit: 1650,
    delalaAvgPrice: 2100,
    minOrderQty: 7,
    inStockQty: 320,
    originLocation: 'Akaki Sand Yard',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=400'
  },
  {
    id: 'prod-steel-16mm',
    name: 'Steely RMI 16mm High-Tensile Deformed Rebar',
    amharicName: 'ስቲሊ 16ሚሜ ባለጥርስ ብረት (Grade 60)',
    category: 'STEEL_REBAR',
    gradeOrSpec: 'Grade 60 (ASTM A615) 12m length',
    unitOfMeasure: 'kg (Kilogram)',
    pricePerUnit: 148,
    delalaAvgPrice: 175,
    minOrderQty: 500,
    inStockQty: 45000,
    originLocation: 'Steely RMI Depot, Gotera',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1535813547-99c456a41d4a?w=400'
  },
  {
    id: 'prod-steel-12mm',
    name: 'Steely RMI 12mm Structural Deformed Rebar',
    amharicName: 'ስቲሊ 12ሚሜ ባለጥርስ ብረት',
    category: 'STEEL_REBAR',
    gradeOrSpec: 'Grade 60 (ASTM A615) 12m length',
    unitOfMeasure: 'kg (Kilogram)',
    pricePerUnit: 145,
    delalaAvgPrice: 172,
    minOrderQty: 400,
    inStockQty: 60000,
    originLocation: 'Steely RMI Depot, Gotera',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1535813547-99c456a41d4a?w=400'
  },
  {
    id: 'prod-block-15',
    name: 'Solid Machine-Pressed Concrete Blocket 15cm',
    amharicName: 'ባለ 15 ሳ.ሜ ጠንካራ ብሎኬት (HCB/SCB)',
    category: 'BLOCKS',
    gradeOrSpec: '15x20x40cm (Compressive strength > 5.0 MPa)',
    unitOfMeasure: 'Piece',
    pricePerUnit: 45,
    delalaAvgPrice: 58,
    minOrderQty: 500,
    inStockQty: 12000,
    originLocation: 'Addis Precast Yard, CMC',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400'
  },
  {
    id: 'prod-block-20',
    name: 'Hollow Lightweight Concrete Blocket 20cm',
    amharicName: 'ባለ 20 ሳ.ሜ ፎቅ ክፍት ብሎኬት',
    category: 'BLOCKS',
    gradeOrSpec: '20x20x40cm Standard Hollow Partition',
    unitOfMeasure: 'Piece',
    pricePerUnit: 52,
    delalaAvgPrice: 65,
    minOrderQty: 400,
    inStockQty: 8500,
    originLocation: 'Addis Precast Yard, CMC',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?w=400'
  },
  {
    id: 'prod-aggregate-02',
    name: 'Basalt Crushed Aggregate Stone 02 (19-25mm)',
    amharicName: 'የባዛልት ኮረት ድንጋይ 02 ቁጥር',
    category: 'AGGREGATE',
    gradeOrSpec: 'Size 02 (19-25mm Clean Washed Basalt)',
    unitOfMeasure: 'm³ (Cubic Meter)',
    pricePerUnit: 1450,
    delalaAvgPrice: 1800,
    minOrderQty: 7,
    inStockQty: 600,
    originLocation: 'Akaki Quarry Crushing Plant',
    supplierId: 'user-supplier-1',
    supplierName: 'National & Dangote Central Depot',
    supplierPhone: '+251 912 839 201',
    imageUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400'
  }
];

export const MOCK_TRUCKS: TruckVehicle[] = [
  {
    id: 'truck-isuzu-fsr-1',
    plateNumber: '3-AA-84920',
    model: 'Isuzu FSR Tipper (7.0 Tons / 7m³)',
    capacityTons: 7.0,
    capacityVolumeM3: 7.0,
    baseTaraLocation: 'Gotera Tara',
    currentLat: 8.9892,
    currentLng: 38.7521,
    status: 'IDLE',
    ratePerKm: 140,
    baseLoadingFee: 1800,
    driverId: 'user-driver-1',
    driverName: 'Getachew Bekele',
    driverPhone: '+251 913 902 814',
    driverRating: 4.9
  },
  {
    id: 'truck-isuzu-npr-1',
    plateNumber: '3-AA-48921',
    model: 'Isuzu NPR Medium Flatbed (3.5 Tons)',
    capacityTons: 3.5,
    capacityVolumeM3: 4.0,
    baseTaraLocation: 'Gotera Tara',
    currentLat: 8.9910,
    currentLng: 38.7540,
    status: 'IDLE',
    ratePerKm: 110,
    baseLoadingFee: 1400,
    driverId: 'user-driver-2',
    driverName: 'Tewodros Kassaye',
    driverPhone: '+251 911 772 109',
    driverRating: 4.85
  },
  {
    id: 'truck-isuzu-fvr-1',
    plateNumber: '3-AA-19284',
    model: 'Isuzu FVR Heavy Cargo (15.0 Tons)',
    capacityTons: 15.0,
    capacityVolumeM3: 14.0,
    baseTaraLocation: 'Kaliti Customs Port',
    currentLat: 8.9183,
    currentLng: 38.7584,
    status: 'IDLE',
    ratePerKm: 220,
    baseLoadingFee: 2600,
    driverId: 'user-driver-3',
    driverName: 'Mekonnen Wolde',
    driverPhone: '+251 912 663 881',
    driverRating: 4.95
  },
  {
    id: 'truck-isuzu-npr-2',
    plateNumber: '3-AA-38472',
    model: 'Isuzu NPR Dropside (4.0 Tons)',
    capacityTons: 4.0,
    capacityVolumeM3: 4.5,
    baseTaraLocation: 'Megenagna Station',
    currentLat: 9.0215,
    currentLng: 38.8021,
    status: 'IDLE',
    ratePerKm: 115,
    baseLoadingFee: 1450,
    driverId: 'user-driver-4',
    driverName: 'Yohannes Girma',
    driverPhone: '+251 911 334 559',
    driverRating: 4.8
  },
  {
    id: 'truck-sino-1',
    plateNumber: '3-AA-99120',
    model: 'Sino Tipper Dump Truck (20m³ Heavy Bulk)',
    capacityTons: 25.0,
    capacityVolumeM3: 20.0,
    baseTaraLocation: 'Akaki Quarry Tara',
    currentLat: 8.8821,
    currentLng: 38.7845,
    status: 'IDLE',
    ratePerKm: 310,
    baseLoadingFee: 3500,
    driverId: 'user-driver-5',
    driverName: 'Solomon Demissie',
    driverPhone: '+251 914 551 229',
    driverRating: 4.92
  }
];

export const MOCK_LABOR_CREWS: LaborCrewTeam[] = [
  {
    id: 'crew-gotera-4',
    crewName: 'Gotera Day-Labor Offloading Crew #4',
    leaderName: 'Alemu Worku (Crew Lead)',
    leaderPhone: '+251 922 110 394',
    baseLocation: 'Gotera',
    teamSize: 4,
    dailyRatePerPerson: 500,
    status: 'AVAILABLE',
    rating: 4.9
  },
  {
    id: 'crew-megenagna-6',
    crewName: 'Megenagna Heavy Site Handlers',
    leaderName: 'Dawit Seyoum (Crew Lead)',
    leaderPhone: '+251 921 448 991',
    baseLocation: 'Megenagna',
    teamSize: 6,
    dailyRatePerPerson: 550,
    status: 'AVAILABLE',
    rating: 4.85
  },
  {
    id: 'crew-kaliti-8',
    crewName: 'Kaliti Port Bulk Offloaders Team',
    leaderName: 'Habtamu Negash (Crew Lead)',
    leaderPhone: '+251 920 882 114',
    baseLocation: 'Kaliti',
    teamSize: 8,
    dailyRatePerPerson: 600,
    status: 'AVAILABLE',
    rating: 4.95
  }
];

// Initial Seed Order showcasing active flow
export const INITIAL_DEMO_ORDER: ActiveOrder = {
  id: 'order-demo-101',
  orderNumber: 'BL-AA-2026-101',
  buyer: MOCK_USERS.BUYER,
  supplier: MOCK_USERS.SUPPLIER,
  truck: MOCK_TRUCKS[0], // Isuzu FSR 7T
  driver: MOCK_USERS.DRIVER,
  laborCrew: MOCK_LABOR_CREWS[0], // 4-man crew
  
  deliverySubCity: 'Bole',
  deliverySiteAddress: 'Bole Bulbula Site 4 Commercial Tower G+7',
  deliveryLat: 9.0054,
  deliveryLng: 38.7836,
  distanceKm: 8.4,

  items: [
    {
      product: MOCK_PRODUCTS[0], // Dangote Cement 42.5R
      quantity: 100, // 100 Quintals (5 Tons)
      subtotal: 118000 // 100 * 1180 ETB
    }
  ],

  breakdown: {
    materialCost: 118000,
    freightCost: 2976, // 1800 base + (8.4km * 140 ETB)
    laborCost: 2000, // 4 persons * 500 ETB
    totalOrderAmount: 122976,

    deposit20Amount: 24595.2, // 20% of 122976
    remaining80Amount: 98380.8,
    driverFuelAdvance50Amount: 1488, // 50% of 2976
    driverFinalPayoutAmount: 1190.4, // Remaining freight - 10% commission

    supplierPayout: 112100, // 95% of 118000
    supplierFee: 5900, // 5% BuildLink fee
    driverTotalEarnings: 2678.4, // 90% of 2976
    driverCommissionFee: 297.6, // 10% BuildLink fee
    laborCrewPayout: 2000, // 100% of labor cost
    platformTreasuryTotal: 6197.6 // 5900 + 297.6
  },

  otpCode: '7492',
  isOtpVerified: false,
  status: 'ORDER_LOCKED',
  currentStep: 2,
  paymentMethod: 'TELEBIRR',

  escrowTransactions: [
    {
      id: 'txn-1',
      orderId: 'order-demo-101',
      transactionType: 'DEPOSIT_20',
      recipientType: 'ESCROW_VAULT',
      recipientName: 'BuildLink Secure Escrow Vault',
      paymentGateway: 'TELEBIRR',
      referenceCode: 'TXN-TLB-892104',
      amount: 24595.2,
      status: 'LOCKED_IN_ESCROW',
      notes: '20% Contractor Down-Payment Locked',
      timestamp: '2026-08-24T09:15:00Z'
    },
    {
      id: 'txn-2',
      orderId: 'order-demo-101',
      transactionType: 'FUEL_ADVANCE_50',
      recipientType: 'DRIVER',
      recipientName: 'Getachew Bekele (Isuzu FSR)',
      paymentGateway: 'TELEBIRR',
      referenceCode: 'TXN-TLB-892105',
      amount: 1488.0,
      status: 'RELEASED_TO_BENEFICIARY',
      notes: '50% Driver Fuel Advance Auto-Disbursed on Order Lock',
      timestamp: '2026-08-24T09:16:00Z'
    }
  ],

  auditLogs: [
    {
      id: 'log-1',
      orderId: 'order-demo-101',
      actorRole: 'BUYER',
      actorName: 'Abebe Kebede',
      action: 'ORDER_CREATED',
      details: 'Created unified order for 100 quintals Dangote Cement + Isuzu FSR + 4-man crew',
      timestamp: '2026-08-24T09:10:00Z'
    },
    {
      id: 'log-2',
      orderId: 'order-demo-101',
      actorRole: 'BUYER',
      actorName: 'Abebe Kebede',
      action: 'DEPOSIT_20_PAID',
      details: 'Paid ETB 24,595.20 (20% deposit) via Telebirr USSD. Escrow locked.',
      timestamp: '2026-08-24T09:15:00Z'
    },
    {
      id: 'log-3',
      orderId: 'order-demo-101',
      actorRole: 'SYSTEM_ESCROW',
      actorName: 'BuildLink Escrow Engine',
      action: 'FUEL_ADVANCE_RELEASED',
      details: 'Disbursed ETB 1,488.00 fuel advance directly to driver Telebirr wallet',
      timestamp: '2026-08-24T09:16:00Z'
    }
  ],

  createdAt: '2026-08-24T09:10:00Z',
  updatedAt: '2026-08-24T09:16:00Z'
};
