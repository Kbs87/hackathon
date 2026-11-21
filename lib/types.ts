export type Role = 'BUYER' | 'SUPPLIER' | 'AGENT' | 'ADMIN';

export type VerificationStatus =
  | 'NOT_REQUIRED'          // Buyers and admins
  | 'PENDING_VERIFICATION'  // Supplier or agent waiting for admin review
  | 'VERIFIED'
  | 'REJECTED';

export type ProductCategory =
  | 'CEMENT'
  | 'SAND'
  | 'STEEL_REBAR'
  | 'BLOCKS'
  | 'AGGREGATE'
  | 'ROOFING'
  | 'TIMBER'
  | 'PLUMBING'
  | 'ELECTRICAL'
  | 'FINISHING'
  | 'TILES';

export type OrderStatus =
  | 'PAID_HELD'   // Buyer paid the full amount through Chapa; BuildLink holds it
  | 'ACCEPTED'    // Supplier accepted and is loading their own truck
  | 'IN_TRANSIT'  // Supplier truck on the shortest route to site
  | 'ARRIVED'     // Truck at the site gate, waiting for the buyer's OTP
  | 'RELEASED'    // OTP verified, funds transferred to supplier and agent
  | 'DISPUTED'    // Buyer rejected the delivery; funds stay held for admin
  | 'REFUNDED';   // Admin refunded the buyer

export type PaymentMethod = 'CHAPA';

// Payment channels offered inside the Chapa checkout
export type ChapaChannel = 'TELEBIRR' | 'CBE_BIRR' | 'CARD';

export type BusinessType = 'SOLE_TRADER' | 'PLC';

export interface AddisLocation {
  id: string;
  name: string;
  amharicName: string;
  lat: number;
  lng: number;
  type: 'SUB_CITY' | 'DEPOT' | 'CONSTRUCTION_HUB';
  description?: string;
}

export interface Truck {
  plateNumber: string;   // e.g. "3-AA-12345"
  model: string;         // e.g. "Isuzu FSR"
  capacityTons: number;
}

export interface VerificationDocuments {
  tradeLicense?: string;   // data URL preview
  tinCertificate?: string;
  faydaSelfie?: string;
}

export interface SupplierProfile {
  businessName: string;
  businessType: BusinessType;
  tin: string;                 // 10 digits
  tradeLicenseNumber: string;
  tradeLicenseExpiry: string;  // ISO date (yyyy-mm-dd)
  faydaFin: string;            // 12 digits
  faydaVerified: boolean;
  faydaName: string;           // Name returned by Fayda eKYC
  yardLocationId: string;
  truck: Truck;
  categories: ProductCategory[];
  baseDeliveryFee: number;     // ETB
  ratePerKm: number;           // ETB per km
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  documents: VerificationDocuments;
  consentAccepted: boolean;
  riskFlags: string[];
}

export interface Worker {
  id: string;
  name: string;
  phone: string;
  skill: string;
}

export interface AgentProfile {
  faydaFin: string;
  faydaVerified: boolean;
  faydaName: string;
  areaLocationId: string;
  dailyRatePerWorker: number;  // ETB, fixed before the buyer pays
  workers: Worker[];
  riskFlags: string[];
}

export interface UserAccount {
  id: string;
  name: string;
  phone: string;               // normalized +2519XXXXXXXX
  passwordHash: string;
  role: Role;
  companyName?: string;
  subCity?: string;
  verificationStatus: VerificationStatus;
  /** Set by an admin; suspended accounts cannot log in and their listings are hidden */
  suspended?: boolean;
  suspendReason?: string;
  rejectReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  submittedAt?: string;
  rating: number;
  createdAt: string;
  supplier?: SupplierProfile;
  agent?: AgentProfile;
}

// A material type in the shared catalog (several suppliers can sell it)
export interface Material {
  key: string;
  name: string;
  amharicName: string;
  category: ProductCategory;
  spec: string;
  unit: string;
  delalaAvgPrice: number;      // Typical broker price in ETB
  imageUrl?: string;
}

// One supplier's price and stock for a material
export interface SupplierListing {
  id: string;
  supplierId: string;
  materialKey: string;
  pricePerUnit: number;
  inStockQty: number;
  minOrderQty: number;
}

export interface CartItem {
  materialKey: string;
  quantity: number;
}

export interface RouteResult {
  path: string[];        // Location ids from supplier yard to site
  distanceKm: number;
  etaMinutes: number;
}

export interface OrderItem {
  materialKey: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface LaborBooking {
  agentId: string;
  agentName: string;
  agentPhone: string;
  workersRequested: number;
  dailyRatePerWorker: number;
  cost: number;
  assignedWorkerIds: string[];
  status: 'REQUESTED' | 'ASSIGNED' | 'ON_SITE';
}

export interface EscrowBreakdown {
  materialCost: number;
  deliveryFee: number;
  laborCost: number;
  totalHeld: number;
  supplierFee: number;      // 5% of materials and delivery
  supplierPayout: number;   // 95% of materials and delivery
  agentPayout: number;      // 100% of labor
  platformFee: number;
}

export type EscrowTransactionType =
  | 'CHAPA_COLLECTION_HELD'
  | 'TRANSFER_SUPPLIER'
  | 'TRANSFER_AGENT'
  | 'PLATFORM_FEE'
  | 'REFUND_BUYER';

export interface EscrowTransaction {
  id: string;
  orderId: string;
  type: EscrowTransactionType;
  recipientName: string;
  reference: string;
  amount: number;
  status: 'HELD' | 'RELEASED' | 'REFUNDED';
  note: string;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  orderId?: string;
  userId?: string;
  actorRole: Role | 'SYSTEM';
  actorName: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface ChapaPayment {
  txRef: string;
  channel: ChapaChannel;
  payerPhone: string;
  paidAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  supplierId: string;
  supplierName: string;
  siteLocationId: string;
  siteAddress: string;
  route: RouteResult;
  items: OrderItem[];
  labor?: LaborBooking;
  breakdown: EscrowBreakdown;
  otpCode: string;
  status: OrderStatus;
  chapa: ChapaPayment;
  transactions: EscrowTransaction[];
  auditLogs: AuditLog[];
  dispute?: {
    reason: string;
    raisedAt: string;
    resolution?: 'REFUNDED' | 'RELEASED';
    resolvedBy?: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: 'CHAPA' | 'SMS_OTP' | 'DELIVERY' | 'PAYOUT' | 'VERIFICATION' | 'LABOR' | 'SYSTEM';
  audience: Role | 'ALL';
  timestamp: string;
}
