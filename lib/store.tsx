'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  Role, 
  ProductItem, 
  TruckVehicle, 
  LaborCrewTeam, 
  CartItem, 
  ActiveOrder, 
  AddisLocation, 
  PaymentMethod,
  UserProfile
} from './types';
import { 
  MOCK_USERS, 
  MOCK_PRODUCTS, 
  MOCK_TRUCKS, 
  MOCK_LABOR_CREWS, 
  ADDIS_LOCATIONS, 
  INITIAL_DEMO_ORDER 
} from './mock-data';
import { calculateDistanceKm } from './utils';
import { calculateFreightFee } from './virtual-tara';
import { 
  calculateEscrowBreakdown, 
  generate4DigitOTP, 
  lockOrderDeposit, 
  dispatchOrderToTransit, 
  markTruckArrivedAtSite, 
  verifyDeliveryOTP 
} from './escrow-engine';
import { simulatePaymentGateway } from './payment-gateways';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: 'TELEBIRR' | 'CHAPA' | 'CBE_BIRR' | 'SMS_OTP' | 'DISPATCH' | 'ESCROW_PAYOUT';
  timestamp: string;
}

interface BuildLinkContextType {
  // Current Active Persona
  currentRole: Role;
  currentUser: UserProfile;
  setRole: (role: Role) => void;

  // Materials Catalog & Marketplace State
  products: ProductItem[];
  cart: CartItem[];
  addToCart: (product: ProductItem, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;

  // Logistics & Construction Site Destination
  selectedLocation: AddisLocation;
  deliverySiteAddress: string;
  setDeliveryDestination: (location: AddisLocation, address?: string) => void;
  
  // Selected Freight & Labor
  selectedTruck: TruckVehicle | null;
  selectedLaborCrew: LaborCrewTeam | null;
  setSelectedTruck: (truck: TruckVehicle | null) => void;
  setSelectedLaborCrew: (crew: LaborCrewTeam | null) => void;

  // All Trucks & Crews
  trucks: TruckVehicle[];
  laborCrews: LaborCrewTeam[];

  // Active Orders & Escrow Pipeline
  activeOrder: ActiveOrder;
  orders: ActiveOrder[];
  setActiveOrder: (order: ActiveOrder) => void;

  // Escrow State Machine Operations
  placeOrderAndPayDeposit: (paymentMethod: PaymentMethod) => Promise<{ success: boolean; orderId: string; txRef: string }>;
  dispatchActiveOrder: () => void;
  markTruckArrived: () => void;
  verifySiteOtp: (otp: string) => { success: boolean; message: string };

  // Supplier & Driver CRUD Actions
  addNewProduct: (product: Omit<ProductItem, 'id' | 'supplierId' | 'supplierName' | 'supplierPhone'>) => void;
  updateProduct: (productId: string, price: number, stock: number) => void;
  updateTruckStatus: (truckId: string, status: 'IDLE' | 'ASSIGNED' | 'IN_TRANSIT' | 'OFFLINE') => void;

  // Notifications Queue
  notifications: AppNotification[];
  dismissNotification: (id: string) => void;
  
  // Quick Reset
  resetDemoData: () => void;
}

const BuildLinkContext = createContext<BuildLinkContextType | undefined>(undefined);

export function BuildLinkProvider({ children }: { children: ReactNode }) {
  const [currentRole, setRoleState] = useState<Role>('BUYER');
  const [products, setProducts] = useState<ProductItem[]>(MOCK_PRODUCTS);
  const [trucks, setTrucks] = useState<TruckVehicle[]>(MOCK_TRUCKS);
  const [laborCrews, setLaborCrews] = useState<LaborCrewTeam[]>(MOCK_LABOR_CREWS);
  
  // Default Cart initialized with realistic materials
  const [cart, setCart] = useState<CartItem[]>([
    { product: MOCK_PRODUCTS[0], quantity: 100 }, // 100 Quintals Dangote Cement
  ]);

  const [selectedLocation, setSelectedLocation] = useState<AddisLocation>(ADDIS_LOCATIONS[0]); // Bole
  const [deliverySiteAddress, setDeliverySiteAddress] = useState<string>('Bole Bulbula Site 4 Commercial Tower G+7');
  
  const [selectedTruck, setSelectedTruck] = useState<TruckVehicle | null>(MOCK_TRUCKS[0]); // Isuzu FSR 7T
  const [selectedLaborCrew, setSelectedLaborCrew] = useState<LaborCrewTeam | null>(MOCK_LABOR_CREWS[0]); // 4-man crew

  const [orders, setOrders] = useState<ActiveOrder[]>([INITIAL_DEMO_ORDER]);
  const [activeOrder, setActiveOrder] = useState<ActiveOrder>(INITIAL_DEMO_ORDER);

  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-init-1',
      title: 'Telebirr Escrow Confirmed',
      body: 'Deposit of 24,595.20 ETB locked in Escrow Vault for Order #BL-AA-2026-101.',
      type: 'TELEBIRR',
      timestamp: 'Just now'
    },
    {
      id: 'notif-init-2',
      title: 'Driver Fuel Advance Disbursed',
      body: 'ETB 1,488.00 sent to Getachew Bekele (Isuzu FSR).',
      type: 'DISPATCH',
      timestamp: 'Just now'
    },
    {
      id: 'notif-init-3',
      title: 'Site Manager OTP Generated',
      body: 'Your 4-Digit Verification OTP is: 7492. Share with driver only upon material inspection at site gate.',
      type: 'SMS_OTP',
      timestamp: 'Just now'
    }
  ]);

  const currentUser = MOCK_USERS[currentRole] || MOCK_USERS.BUYER;

  const setRole = (role: Role) => {
    setRoleState(role);
  };

  const addNotification = (notif: Omit<AppNotification, 'id' | 'timestamp'>) => {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setNotifications((prev) => [newNotif, ...prev.slice(0, 7)]);
  };

  const dismissNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  // Cart operations
  const addToCart = (product: ProductItem, quantity: number = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => setCart([]);

  const setDeliveryDestination = (location: AddisLocation, address?: string) => {
    setSelectedLocation(location);
    if (address) {
      setDeliverySiteAddress(address);
    }
  };

  // Escrow Engine: Order Placement & 20% Deposit Lock
  const placeOrderAndPayDeposit = async (paymentMethod: PaymentMethod) => {
    const materialCost = cart.reduce((acc, item) => acc + item.product.pricePerUnit * item.quantity, 0);
    
    // Distance from Gotera central depot to chosen location
    const distanceKm = calculateDistanceKm(8.9892, 38.7521, selectedLocation.lat, selectedLocation.lng);
    
    // Freight calculation
    const freightResult = selectedTruck 
      ? calculateFreightFee(selectedTruck, distanceKm)
      : { baseLoadingFee: 1500, distanceFee: distanceKm * 120, totalFreightFee: 1500 + distanceKm * 120 };
    const freightCost = freightResult.totalFreightFee;

    // Labor calculation
    const laborCost = selectedLaborCrew
      ? selectedLaborCrew.teamSize * selectedLaborCrew.dailyRatePerPerson
      : 2000;

    const breakdown = calculateEscrowBreakdown(materialCost, freightCost, laborCost);
    const otpCode = generate4DigitOTP();
    const orderNum = `BL-AA-2026-${Math.floor(100 + Math.random() * 900)}`;
    const now = new Date().toISOString();

    // Call mock payment gateway
    const paymentResult = await simulatePaymentGateway(
      paymentMethod,
      breakdown.deposit20Amount,
      currentUser.phone,
      `20% Escrow Down-Payment for ${orderNum}`
    );

    const initialOrder: ActiveOrder = {
      id: `order-${Date.now()}`,
      orderNumber: orderNum,
      buyer: MOCK_USERS.BUYER,
      supplier: MOCK_USERS.SUPPLIER,
      truck: selectedTruck || MOCK_TRUCKS[0],
      driver: selectedTruck?.driverId === MOCK_USERS.DRIVER.id ? MOCK_USERS.DRIVER : {
        ...MOCK_USERS.DRIVER,
        name: selectedTruck?.driverName || 'Getachew Bekele',
        phone: selectedTruck?.driverPhone || '+251 913 902 814'
      },
      laborCrew: selectedLaborCrew || MOCK_LABOR_CREWS[0],
      deliverySubCity: selectedLocation.name.split(' ')[0],
      deliverySiteAddress: deliverySiteAddress || `${selectedLocation.name} Construction Site Gate 1`,
      deliveryLat: selectedLocation.lat,
      deliveryLng: selectedLocation.lng,
      distanceKm,
      items: cart.map((item) => ({
        product: item.product,
        quantity: item.quantity,
        subtotal: item.product.pricePerUnit * item.quantity
      })),
      breakdown,
      otpCode,
      isOtpVerified: false,
      status: 'DEPOSIT_PENDING',
      currentStep: 1,
      paymentMethod,
      escrowTransactions: [],
      auditLogs: [
        {
          id: `log-create-${Date.now()}`,
          actorRole: 'BUYER',
          actorName: currentUser.name,
          action: 'ORDER_INITIATED',
          details: `Initiated order for ${cart.length} materials items + Isuzu ${selectedTruck?.model || 'Truck'} + Labor.`,
          timestamp: now
        }
      ],
      createdAt: now,
      updatedAt: now
    };

    // Lock Deposit and execute fuel advance
    const lockedOrder = lockOrderDeposit(initialOrder, paymentMethod, paymentResult.txRef);

    setOrders((prev) => [lockedOrder, ...prev]);
    setActiveOrder(lockedOrder);

    // Notifications
    addNotification({
      title: `${paymentMethod} Deposit Secured`,
      body: `ETB ${breakdown.deposit20Amount.toLocaleString()} (20% deposit) locked in BuildLink Escrow for ${orderNum}.`,
      type: paymentMethod === 'TELEBIRR' ? 'TELEBIRR' : paymentMethod === 'CHAPA' ? 'CHAPA' : 'CBE_BIRR'
    });

    addNotification({
      title: '50% Driver Fuel Advance Paid',
      body: `ETB ${breakdown.driverFuelAdvance50Amount.toLocaleString()} auto-disbursed to ${lockedOrder.driver?.name}.`,
      type: 'DISPATCH'
    });

    addNotification({
      title: 'Site Delivery OTP Code',
      body: `Site Manager OTP for ${orderNum}: ${otpCode}. Provide this ONLY after material verification at site gate.`,
      type: 'SMS_OTP'
    });

    return {
      success: true,
      orderId: lockedOrder.id,
      txRef: paymentResult.txRef
    };
  };

  // Step 2 -> 3: Driver Dispatches
  const dispatchActiveOrder = () => {
    if (!activeOrder) return;
    const dispatched = dispatchOrderToTransit(activeOrder);
    setActiveOrder(dispatched);
    setOrders((prev) => prev.map((o) => (o.id === dispatched.id ? dispatched : o)));

    addNotification({
      title: 'Isuzu Logistics Dispatched',
      body: `Truck ${activeOrder.truck?.plateNumber} is now IN TRANSIT to ${activeOrder.deliverySiteAddress}.`,
      type: 'DISPATCH'
    });
  };

  // Step 3 -> 4: Truck Arrives at Site
  const markTruckArrived = () => {
    if (!activeOrder) return;
    const arrived = markTruckArrivedAtSite(activeOrder);
    setActiveOrder(arrived);
    setOrders((prev) => prev.map((o) => (o.id === arrived.id ? arrived : o)));

    addNotification({
      title: 'Truck Arrived at Site Gate',
      body: `Driver is waiting at ${activeOrder.deliverySiteAddress}. Please inspect materials and submit 4-digit OTP.`,
      type: 'SMS_OTP'
    });
  };

  // Step 4 -> 5: OTP Verified & Automatic Split Payouts
  const verifySiteOtp = (inputOtp: string) => {
    if (!activeOrder) return { success: false, message: 'No active order found.' };
    const result = verifyDeliveryOTP(activeOrder, inputOtp);
    
    if (result.success && result.updatedOrder) {
      setActiveOrder(result.updatedOrder);
      setOrders((prev) => prev.map((o) => (o.id === result.updatedOrder!.id ? result.updatedOrder! : o)));

      addNotification({
        title: 'Escrow Settlement Executed!',
        body: `Order #${activeOrder.orderNumber} delivered & verified. Supplier (95%), Driver balance, and Labor crew paid in full.`,
        type: 'ESCROW_PAYOUT'
      });
    }

    return {
      success: result.success,
      message: result.message
    };
  };

  // Supplier inventory management
  const addNewProduct = (prodData: Omit<ProductItem, 'id' | 'supplierId' | 'supplierName' | 'supplierPhone'>) => {
    const newProduct: ProductItem = {
      ...prodData,
      id: `prod-custom-${Date.now()}`,
      supplierId: currentUser.id,
      supplierName: currentUser.companyName || currentUser.name,
      supplierPhone: currentUser.phone
    };
    setProducts((prev) => [newProduct, ...prev]);
    addNotification({
      title: 'Product Added to Catalog',
      body: `${newProduct.name} is now live with direct pricing for contractors.`,
      type: 'DISPATCH'
    });
  };

  const updateProduct = (productId: string, price: number, stock: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId ? { ...p, pricePerUnit: price, inStockQty: stock } : p
      )
    );
  };

  const updateTruckStatus = (truckId: string, status: 'IDLE' | 'ASSIGNED' | 'IN_TRANSIT' | 'OFFLINE') => {
    setTrucks((prev) =>
      prev.map((t) => (t.id === truckId ? { ...t, status } : t))
    );
  };

  const resetDemoData = () => {
    setOrders([INITIAL_DEMO_ORDER]);
    setActiveOrder(INITIAL_DEMO_ORDER);
    setCart([{ product: MOCK_PRODUCTS[0], quantity: 100 }]);
    setProducts(MOCK_PRODUCTS);
    setTrucks(MOCK_TRUCKS);
    setLaborCrews(MOCK_LABOR_CREWS);
    addNotification({
      title: 'Demo Environment Reset',
      body: 'Reset to initial Addis Ababa construction scenario with active Order #BL-AA-2026-101.',
      type: 'DISPATCH'
    });
  };

  return (
    <BuildLinkContext.Provider
      value={{
        currentRole,
        currentUser,
        setRole,
        products,
        cart,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        selectedLocation,
        deliverySiteAddress,
        setDeliveryDestination,
        selectedTruck,
        selectedLaborCrew,
        setSelectedTruck,
        setSelectedLaborCrew,
        trucks,
        laborCrews,
        activeOrder,
        orders,
        setActiveOrder,
        placeOrderAndPayDeposit,
        dispatchActiveOrder,
        markTruckArrived,
        verifySiteOtp,
        addNewProduct,
        updateProduct,
        updateTruckStatus,
        notifications,
        dismissNotification,
        resetDemoData
      }}
    >
      {children}
    </BuildLinkContext.Provider>
  );
}

export function useBuildLinkStore() {
  const context = useContext(BuildLinkContext);
  if (!context) {
    throw new Error('useBuildLinkStore must be used within a BuildLinkProvider');
  }
  return context;
}
