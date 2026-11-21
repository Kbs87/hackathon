export type Role = 'BUYER' | 'SUPPLIER' | 'DRIVER' | 'ADMIN';

export type ProductCategory = 
  | 'CEMENT' 
  | 'SAND' 
  | 'STEEL_REBAR' 
  | 'BLOCKS' 
  | 'AGGREGATE' 
  | 'FINISHING';

export type OrderStatus = 
  | 'DEPOSIT_PENDING'       // Step 1: Draft order created, awaiting 20% buyer deposit
  | 'ORDER_LOCKED'           // Step 2: 20% deposit locked in escrow, 50% fuel advance dispatches to driver
  | 'IN_TRANSIT'             // Step 3: Truck loaded, en route to site, live GPS simulation
  | 'ARRIVED_AT_SITE'        // Step 4: Truck at construction gate, awaiting site manager OTP
  | 'DELIVERED_AND_VERIFIED' // Step 5: OTP verified, escrow auto-split released
  | 'COMPLETED'              // Finished & archived
  | 'DISPUTED';              // Site manager or supplier dispute flag

export type PaymentMethod = 'TELEBIRR' | 'CHAPA' | 'CBE_BIRR';

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: Role;
  companyName?: string;
  subCity: string;
  isVerified: boolean;
  avatarUrl?: string;
  rating: number;
}

export interface ProductItem {
  id: string;
  name: string;
  amharicName?: string;
  category: ProductCategory;
  gradeOrSpec: string;
  unitOfMeasure: string;
  pricePerUnit: number;       // Direct BuildLink Supplier Price (ETB)
  delalaAvgPrice: number;     // Traditional Middleman Market Price (ETB)
  minOrderQty: number;
  inStockQty: number;
  originLocation: string;
  supplierId: string;
  supplierName: string;
  supplierPhone: string;
  imageUrl?: string;
}

export interface TruckVehicle {
  id: string;
  plateNumber: string;
  model: string;
  capacityTons: number;
  capacityVolumeM3: number;
  baseTaraLocation: string;
  currentLat: number;
  currentLng: number;
  status: 'IDLE' | 'ASSIGNED' | 'IN_TRANSIT' | 'OFFLINE';
  ratePerKm: number;
  baseLoadingFee: number;
  driverId: string;
  driverName: string;
  driverPhone: string;
  driverRating: number;
}

export interface LaborCrewTeam {
  id: string;
  crewName: string;
  leaderName: string;
  leaderPhone: string;
  baseLocation: string;
  teamSize: number;
  dailyRatePerPerson: number;
  status: 'AVAILABLE' | 'BOOKED';
  rating: number;
}

export interface CartItem {
  product: ProductItem;
  quantity: number;
}

export interface AddisLocation {
  id: string;
  name: string;
  amharicName: string;
  lat: number;
  lng: number;
  type: 'SUB_CITY' | 'FREIGHT_TARA' | 'DEPOT' | 'CONSTRUCTION_HUB';
  description?: string;
}

export interface EscrowSplitBreakdown {
  materialCost: number;
  freightCost: number;
  laborCost: number;
  totalOrderAmount: number;
  
  // Escrow milestone payments
  deposit20Amount: number;
  remaining80Amount: number;
  driverFuelAdvance50Amount: number;
  driverFinalPayoutAmount: number;
  
  // Beneficiary Net Payouts upon OTP verification
  supplierPayout: number;         // 95% of material cost
  supplierFee: number;            // 5% BuildLink fee
  driverTotalEarnings: number;     // 90% of freight cost
  driverCommissionFee: number;    // 10% BuildLink fee
  laborCrewPayout: number;        // 100% of labor cost
  platformTreasuryTotal: number;  // 5% Supplier fee + 10% Driver fee
}

export interface EscrowTransactionRecord {
  id: string;
  orderId: string;
  transactionType: 
    | 'DEPOSIT_20' 
    | 'FUEL_ADVANCE_50' 
    | 'FINAL_PAYOUT_SUPPLIER' 
    | 'FINAL_PAYOUT_DRIVER' 
    | 'FINAL_PAYOUT_LABOR' 
    | 'PLATFORM_FEE_SUPPLIER' 
    | 'PLATFORM_FEE_DRIVER';
  recipientType: 'ESCROW_VAULT' | 'DRIVER' | 'SUPPLIER' | 'LABOR_CREW' | 'PLATFORM_TREASURY';
  recipientName: string;
  paymentGateway: PaymentMethod;
  referenceCode: string;
  amount: number;
  status: 'PENDING' | 'LOCKED_IN_ESCROW' | 'RELEASED_TO_BENEFICIARY';
  notes?: string;
  timestamp: string;
}

export interface AuditLogRecord {
  id: string;
  orderId?: string;
  actorRole: Role | 'SYSTEM_ESCROW';
  actorName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface ActiveOrder {
  id: string;
  orderNumber: string;
  buyer: UserProfile;
  supplier: UserProfile;
  truck?: TruckVehicle;
  driver?: UserProfile;
  laborCrew?: LaborCrewTeam;
  
  deliverySubCity: string;
  deliverySiteAddress: string;
  deliveryLat: number;
  deliveryLng: number;
  distanceKm: number;

  items: {
    product: ProductItem;
    quantity: number;
    subtotal: number;
  }[];

  breakdown: EscrowSplitBreakdown;
  
  otpCode: string; // 4 digits e.g. "8492"
  isOtpVerified: boolean;
  status: OrderStatus;
  currentStep: number;
  paymentMethod: PaymentMethod;
  
  escrowTransactions: EscrowTransactionRecord[];
  auditLogs: AuditLogRecord[];
  
  createdAt: string;
  updatedAt: string;
}
