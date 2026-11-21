'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import {
  AgentProfile,
  AppNotification,
  AuditLog,
  CartItem,
  ChapaChannel,
  Order,
  Role,
  SupplierListing,
  SupplierProfile,
  UserAccount,
  Worker,
} from './types';
import { buildSeedState } from './seed';
import { hashPassword, homePathFor } from './auth';
import {
  acceptOrder as engineAccept,
  assignWorkers as engineAssign,
  holdPayment,
  makeId,
  markArrived as engineArrived,
  markCrewOnSite as engineCrewOnSite,
  refundOrder as engineRefund,
  rejectDelivery as engineReject,
  releaseDisputed as engineReleaseDisputed,
  startDelivery as engineStart,
  verifyOtpAndRelease,
} from './escrow-engine';
import { simulateChapaCheckout } from './payment-gateways';
import { SupplierQuote } from './quotes';
import { agentRiskFlags, digitsOnly, normalizePhone, supplierRiskFlags } from './verification';
import { SEED_LISTINGS, SEED_USERS, getMaterial } from './mock-data';

const STORAGE_KEY = 'buildlink-state-v2';
const STATE_VERSION = 3;

/** Materials that existed in version 2 saves; anything else is new catalog stock to merge in */
const V2_MATERIALS = new Set(['CEMENT_OPC_425', 'CEMENT_PPC_325', 'SAND_RIVER', 'AGGREGATE_02', 'REBAR_12', 'REBAR_16', 'BLOCK_15', 'BLOCK_20']);

function migrateV2(s: PersistedState): PersistedState {
  const have = new Set(s.listings.map((l) => l.id));
  const added = SEED_LISTINGS.filter((l) => !V2_MATERIALS.has(l.materialKey) && !have.has(l.id) && s.users.some((u) => u.id === l.supplierId));
  const users = s.users.map((u) => {
    const seed = SEED_USERS.find((x) => x.id === u.id);
    if (!seed?.supplier || !u.supplier) return u;
    return { ...u, supplier: { ...u.supplier, categories: Array.from(new Set([...u.supplier.categories, ...seed.supplier.categories])) } };
  });
  return { ...s, version: STATE_VERSION, users, listings: [...s.listings, ...added.map((l) => ({ ...l }))] };
}

const OPEN_ORDER: Order['status'][] = ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED', 'DISPUTED'];

/** Worker id to the order number they are currently booked on */
export function busyWorkers(orders: Order[], agentId: string): Map<string, string> {
  const map = new Map<string, string>();
  orders.forEach((o) => {
    if (o.labor?.agentId !== agentId || !OPEN_ORDER.includes(o.status)) return;
    o.labor.assignedWorkerIds.forEach((id) => map.set(id, o.orderNumber));
  });
  return map;
}

export interface SupplierSettings {
  baseDeliveryFee: number;
  ratePerKm: number;
  truck: SupplierProfile['truck'];
  yardLocationId: string;
}

export interface RegistrationDraft {
  role: 'BUYER' | 'SUPPLIER' | 'AGENT';
  name: string;
  phone: string;       // normalized
  password: string;
  phoneVerified: boolean;
}

interface PersistedState {
  version: 2 | 3;
  users: UserAccount[];
  listings: SupplierListing[];
  cart: CartItem[];
  orders: Order[];
  systemLogs: AuditLog[];
  notifications: AppNotification[];
  sessionUserId: string | null;
  siteLocationId: string;
  siteAddress: string;
}

export interface PlaceOrderInput {
  quote: SupplierQuote;
  labor?: { agentId: string; workers: number };
  channel: ChapaChannel;
  phone: string;
}

interface BuildLinkContextType {
  ready: boolean;
  users: UserAccount[];
  currentUser: UserAccount | null;
  listings: SupplierListing[];
  cart: CartItem[];
  orders: Order[];
  systemLogs: AuditLog[];
  notifications: AppNotification[];
  siteLocationId: string;
  siteAddress: string;
  setSite: (locationId: string, address?: string) => void;

  // Auth
  login: (phone: string, password: string) => Promise<{ ok: boolean; error?: string; redirect?: string }>;
  loginAs: (userId: string) => string;
  logout: () => void;
  updateProfile: (patch: { name?: string; companyName?: string; subCity?: string }) => void;
  changePassword: (current: string, next: string) => Promise<{ ok: boolean; error?: string }>;
  isPhoneTaken: (phone: string) => boolean;
  isTinTaken: (tin: string, excludeUserId?: string) => boolean;
  isFinTaken: (fin: string, excludeUserId?: string) => boolean;
  registrationDraft: RegistrationDraft | null;
  setRegistrationDraft: (d: RegistrationDraft | null) => void;
  registerBuyer: (d: RegistrationDraft, extra: { companyName?: string; subCity?: string }) => Promise<UserAccount>;
  registerSupplier: (d: RegistrationDraft, profile: SupplierProfile) => Promise<UserAccount>;
  registerAgent: (d: RegistrationDraft, profile: AgentProfile) => Promise<UserAccount>;
  resubmitSupplier: (profile: SupplierProfile) => void;
  resubmitAgent: (profile: AgentProfile) => void;

  // Admin
  approveUser: (userId: string) => void;
  rejectUser: (userId: string, reason: string) => void;
  refundOrder: (orderId: string) => void;
  releaseDisputed: (orderId: string) => void;
  setUserSuspended: (userId: string, suspended: boolean, reason?: string) => void;
  adminRemoveListing: (listingId: string, reason: string) => void;

  // Buyer
  addToCart: (materialKey: string, quantity: number) => void;
  addManyToCart: (lines: CartItem[]) => void;
  setCartQty: (materialKey: string, quantity: number) => void;
  removeFromCart: (materialKey: string) => void;
  clearCart: () => void;
  placeOrder: (input: PlaceOrderInput) => Promise<Order>;
  verifyOtp: (orderId: string, otp: string) => { success: boolean; message: string };
  rejectDelivery: (orderId: string, reason: string) => void;

  // Supplier
  upsertListing: (materialKey: string, pricePerUnit: number, inStockQty: number, minOrderQty: number) => void;
  removeListing: (listingId: string) => void;
  updateSupplierSettings: (s: SupplierSettings) => void;
  acceptOrder: (orderId: string) => void;
  startDelivery: (orderId: string) => void;
  markArrived: (orderId: string) => void;

  // Agent
  assignWorkers: (orderId: string, workerIds: string[]) => void;
  markCrewOnSite: (orderId: string) => void;
  addWorker: (worker: Omit<Worker, 'id'>) => void;
  updateWorker: (workerId: string, patch: Omit<Worker, 'id'>) => void;
  removeWorker: (workerId: string) => { ok: boolean; error?: string };
  updateAgentSettings: (s: { dailyRatePerWorker: number; areaLocationId: string }) => void;

  addNotification: (n: Omit<AppNotification, 'id' | 'timestamp'>) => void;
  dismissNotification: (id: string) => void;
  resetDemoData: () => Promise<void>;
}

const BuildLinkContext = createContext<BuildLinkContextType | undefined>(undefined);

function nowIso() {
  return new Date().toISOString();
}

export function BuildLinkProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [listings, setListings] = useState<SupplierListing[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [systemLogs, setSystemLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);
  const [siteLocationId, setSiteLocationId] = useState('loc-bole');
  const [siteAddress, setSiteAddress] = useState('Bole Bulbula, Site 4 (G+7 tower)');
  const [registrationDraft, setRegistrationDraft] = useState<RegistrationDraft | null>(null);

  const ordersRef = useRef<Order[]>([]);
  ordersRef.current = orders;

  const applySeed = useCallback(async (keepSessionId: string | null) => {
    const seed = await buildSeedState();
    setUsers(seed.users);
    setListings(seed.listings);
    setOrders(seed.orders);
    setSystemLogs(seed.systemLogs);
    setCart([]);
    setNotifications([]);
    setSiteLocationId('loc-bole');
    setSiteAddress('Bole Bulbula, Site 4 (G+7 tower)');
    setSessionUserId(keepSessionId && seed.users.some((u) => u.id === keepSessionId) ? keepSessionId : null);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (raw) {
          let s = JSON.parse(raw) as PersistedState;
          if (s.version === 2 && Array.isArray(s.users) && Array.isArray(s.listings)) s = migrateV2(s);
          if (s.version === STATE_VERSION && Array.isArray(s.users) && s.users.length) {
            setUsers(s.users);
            setListings(s.listings || []);
            setCart(s.cart || []);
            setOrders(s.orders || []);
            setSystemLogs(s.systemLogs || []);
            setNotifications(s.notifications || []);
            setSessionUserId(s.sessionUserId || null);
            setSiteLocationId(s.siteLocationId || 'loc-bole');
            setSiteAddress(s.siteAddress || '');
            setReady(true);
            return;
          }
        }
      } catch {
        // Corrupt storage: fall through to a fresh seed
      }
      await applySeed(null);
      setReady(true);
    })();
  }, [applySeed]);

  useEffect(() => {
    if (!ready) return;
    const state: PersistedState = {
      version: STATE_VERSION,
      users,
      listings,
      cart,
      orders,
      systemLogs,
      notifications,
      sessionUserId,
      siteLocationId,
      siteAddress,
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage full (large document previews); state still lives in memory
    }
  }, [ready, users, listings, cart, orders, systemLogs, notifications, sessionUserId, siteLocationId, siteAddress]);

  const sessionUser = users.find((u) => u.id === sessionUserId) || null;
  const currentUser = sessionUser && !sessionUser.suspended ? sessionUser : null;

  const addNotification = useCallback((n: Omit<AppNotification, 'id' | 'timestamp'>) => {
    setNotifications((prev) => [
      { ...n, id: makeId('notif'), timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const dismissNotification = (id: string) => setNotifications((prev) => prev.filter((n) => n.id !== id));

  const addSystemLog = (entry: Omit<AuditLog, 'id' | 'timestamp'>) => {
    setSystemLogs((prev) => [{ ...entry, id: makeId('log'), timestamp: nowIso() }, ...prev]);
  };

  const updateUser = (id: string, patch: (u: UserAccount) => UserAccount) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? patch(u) : u)));
  };

  const updateOrder = (orderId: string, fn: (o: Order) => Order) => {
    const existing = ordersRef.current.find((o) => o.id === orderId);
    if (!existing) return null;
    try {
      const next = fn(existing);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? next : o)));
      return next;
    } catch (e: any) {
      addNotification({ title: 'Action not allowed', body: e?.message || 'Error', type: 'SYSTEM', audience: 'ALL' });
      return null;
    }
  };

  // ---------- Auth ----------
  const login = async (phoneInput: string, password: string) => {
    const phone = normalizePhone(phoneInput);
    if (!phone) return { ok: false, error: 'Enter a valid Ethiopian phone number.' };
    const user = users.find((u) => u.phone === phone);
    if (!user) return { ok: false, error: 'No account with this phone number. Register first.' };
    const hash = await hashPassword(phone, password);
    if (hash !== user.passwordHash) return { ok: false, error: 'Wrong password.' };
    if (user.suspended) return { ok: false, error: `This account is suspended${user.suspendReason ? `: ${user.suspendReason}` : ''}. Contact BuildLink support.` };
    setSessionUserId(user.id);
    return { ok: true, redirect: homePathFor(user) };
  };

  const loginAs = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    setSessionUserId(user ? user.id : null);
    return homePathFor(user);
  };

  const logout = () => {
    setSessionUserId(null);
    setCart([]);
  };

  const updateProfile = (patch: { name?: string; companyName?: string; subCity?: string }) => {
    if (!currentUser) return;
    const name = patch.name?.trim();
    updateUser(currentUser.id, (u) => ({
      ...u,
      name: name || u.name,
      companyName: patch.companyName !== undefined ? patch.companyName.trim() || undefined : u.companyName,
      subCity: patch.subCity !== undefined ? patch.subCity || undefined : u.subCity,
    }));
    addNotification({ title: 'Profile updated', body: 'Your account details were saved.', type: 'SYSTEM', audience: currentUser.role });
  };

  const changePassword = async (current: string, next: string) => {
    if (!currentUser) return { ok: false, error: 'Log in first.' };
    if ((await hashPassword(currentUser.phone, current)) !== currentUser.passwordHash) return { ok: false, error: 'Current password is wrong.' };
    if (next.length < 6) return { ok: false, error: 'Use at least 6 characters.' };
    const passwordHash = await hashPassword(currentUser.phone, next);
    updateUser(currentUser.id, (u) => ({ ...u, passwordHash }));
    addSystemLog({ userId: currentUser.id, actorRole: currentUser.role, actorName: currentUser.name, action: 'PASSWORD_CHANGED', details: `${currentUser.name} changed their password.` });
    return { ok: true };
  };

  const isPhoneTaken = (phone: string) => {
    const p = normalizePhone(phone);
    return !!p && users.some((u) => u.phone === p);
  };
  const isTinTaken = (tin: string, excludeUserId?: string) =>
    users.some((u) => u.id !== excludeUserId && u.supplier?.tin === digitsOnly(tin));
  const isFinTaken = (fin: string, excludeUserId?: string) =>
    users.some(
      (u) => u.id !== excludeUserId && (u.supplier?.faydaFin === digitsOnly(fin) || u.agent?.faydaFin === digitsOnly(fin))
    );

  const createAccount = async (d: RegistrationDraft, fields: Partial<UserAccount>): Promise<UserAccount> => {
    if (isPhoneTaken(d.phone)) throw new Error('This phone number is already registered.');
    const ts = nowIso();
    const user: UserAccount = {
      id: makeId('user'),
      name: d.name.trim(),
      phone: d.phone,
      passwordHash: await hashPassword(d.phone, d.password),
      role: d.role,
      verificationStatus: d.role === 'BUYER' ? 'NOT_REQUIRED' : 'PENDING_VERIFICATION',
      rating: 0,
      createdAt: ts,
      ...fields,
    };
    setUsers((prev) => [...prev, user]);
    setSessionUserId(user.id);
    setRegistrationDraft(null);
    return user;
  };

  const registerBuyer = async (d: RegistrationDraft, extra: { companyName?: string; subCity?: string }) => {
    const user = await createAccount(d, { companyName: extra.companyName || undefined, subCity: extra.subCity || undefined });
    addSystemLog({ userId: user.id, actorRole: 'BUYER', actorName: user.name, action: 'BUYER_REGISTERED', details: `Buyer ${user.name} registered with a verified phone.` });
    addNotification({ title: 'Welcome to BuildLink', body: `Hi ${user.name}, your buyer account is active.`, type: 'SYSTEM', audience: 'BUYER' });
    return user;
  };

  const registerSupplier = async (d: RegistrationDraft, profile: SupplierProfile) => {
    if (isTinTaken(profile.tin)) throw new Error('This TIN is already registered to another supplier.');
    if (isFinTaken(profile.faydaFin)) throw new Error('This Fayda FIN is already used by another account.');
    const withFlags = { ...profile, riskFlags: supplierRiskFlags(profile, d.name) };
    const user = await createAccount(d, { companyName: profile.businessName, supplier: withFlags, submittedAt: nowIso() });
    addSystemLog({
      userId: user.id,
      actorRole: 'SUPPLIER',
      actorName: user.name,
      action: 'VERIFICATION_SUBMITTED',
      details: `${profile.businessName} submitted TIN ${profile.tin}, license ${profile.tradeLicenseNumber}, Fayda eKYC and bank details.`,
    });
    addNotification({ title: 'New supplier to verify', body: `${profile.businessName} is waiting in the verification queue.`, type: 'VERIFICATION', audience: 'ADMIN' });
    return user;
  };

  const registerAgent = async (d: RegistrationDraft, profile: AgentProfile) => {
    if (isFinTaken(profile.faydaFin)) throw new Error('This Fayda FIN is already used by another account.');
    const withFlags = { ...profile, riskFlags: agentRiskFlags(profile, d.name) };
    const user = await createAccount(d, { agent: withFlags, submittedAt: nowIso() });
    addSystemLog({ userId: user.id, actorRole: 'AGENT', actorName: user.name, action: 'VERIFICATION_SUBMITTED', details: `Agent ${user.name} submitted Fayda eKYC.` });
    addNotification({ title: 'New agent to verify', body: `${user.name} is waiting in the verification queue.`, type: 'VERIFICATION', audience: 'ADMIN' });
    return user;
  };

  const resubmitSupplier = (profile: SupplierProfile) => {
    if (!currentUser) return;
    const flags = supplierRiskFlags(profile, currentUser.name);
    updateUser(currentUser.id, (u) => ({
      ...u,
      companyName: profile.businessName,
      supplier: { ...profile, riskFlags: flags },
      verificationStatus: 'PENDING_VERIFICATION',
      rejectReason: undefined,
      submittedAt: nowIso(),
    }));
    addSystemLog({ userId: currentUser.id, actorRole: 'SUPPLIER', actorName: currentUser.name, action: 'VERIFICATION_RESUBMITTED', details: `${profile.businessName} corrected and resubmitted documents.` });
    addNotification({ title: 'Supplier resubmitted', body: `${profile.businessName} resubmitted for verification.`, type: 'VERIFICATION', audience: 'ADMIN' });
  };

  const resubmitAgent = (profile: AgentProfile) => {
    if (!currentUser) return;
    updateUser(currentUser.id, (u) => ({
      ...u,
      agent: { ...profile, riskFlags: agentRiskFlags(profile, u.name) },
      verificationStatus: 'PENDING_VERIFICATION',
      rejectReason: undefined,
      submittedAt: nowIso(),
    }));
    addSystemLog({ userId: currentUser.id, actorRole: 'AGENT', actorName: currentUser.name, action: 'VERIFICATION_RESUBMITTED', details: 'Agent resubmitted Fayda details.' });
  };

  // ---------- Admin ----------
  const adminName = () => currentUser?.name || 'Admin';

  const approveUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    updateUser(userId, (u) => ({ ...u, verificationStatus: 'VERIFIED', rejectReason: undefined, reviewedBy: adminName(), reviewedAt: nowIso(), rating: u.rating || 5 }));
    addSystemLog({ userId, actorRole: 'ADMIN', actorName: adminName(), action: 'VERIFICATION_APPROVED', details: `Approved ${target.companyName || target.name} (${target.role}).` });
    addNotification({
      title: 'Account verified',
      body: `${target.companyName || target.name} is verified and can now ${target.role === 'SUPPLIER' ? 'list products and receive orders' : 'receive labor requests'}.`,
      type: 'VERIFICATION',
      audience: target.role,
    });
  };

  const rejectUser = (userId: string, reason: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    updateUser(userId, (u) => ({ ...u, verificationStatus: 'REJECTED', rejectReason: reason, reviewedBy: adminName(), reviewedAt: nowIso() }));
    addSystemLog({ userId, actorRole: 'ADMIN', actorName: adminName(), action: 'VERIFICATION_REJECTED', details: `Rejected ${target.companyName || target.name}: ${reason}` });
    addNotification({ title: 'Verification rejected', body: `Reason: ${reason}. Fix the details and resubmit.`, type: 'VERIFICATION', audience: target.role });
  };

  const refundOrder = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineRefund(x, adminName()));
    if (o) addNotification({ title: 'Refund sent', body: `${o.breakdown.totalHeld} ETB refunded to ${o.buyerName} for ${o.orderNumber}.`, type: 'PAYOUT', audience: 'ALL' });
  };

  const releaseDisputed = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineReleaseDisputed(x, adminName()));
    if (o) addNotification({ title: 'Disputed funds released', body: `${o.orderNumber}: funds released to ${o.supplierName}.`, type: 'PAYOUT', audience: 'ALL' });
  };

  const setUserSuspended = (userId: string, suspended: boolean, reason?: string) => {
    const target = users.find((u) => u.id === userId);
    if (!target || target.role === 'ADMIN') return;
    updateUser(userId, (u) => ({ ...u, suspended, suspendReason: suspended ? reason || undefined : undefined }));
    const who = target.companyName || target.name;
    addSystemLog({
      userId,
      actorRole: 'ADMIN',
      actorName: adminName(),
      action: suspended ? 'ACCOUNT_SUSPENDED' : 'ACCOUNT_REACTIVATED',
      details: suspended ? `Suspended ${who} (${target.role})${reason ? `: ${reason}` : ''}.` : `Reactivated ${who} (${target.role}).`,
    });
    addNotification({
      title: suspended ? 'Account suspended' : 'Account reactivated',
      body: suspended
        ? `${who} is suspended${target.role === 'SUPPLIER' ? ' and its listings are hidden from buyers' : ''}.`
        : `${who} can log in again.`,
      type: 'SYSTEM',
      audience: 'ADMIN',
    });
  };

  const adminRemoveListing = (listingId: string, reason: string) => {
    const l = listings.find((x) => x.id === listingId);
    if (!l) return;
    const supplier = users.find((u) => u.id === l.supplierId);
    setListings((prev) => prev.filter((x) => x.id !== listingId));
    addSystemLog({
      userId: l.supplierId,
      actorRole: 'ADMIN',
      actorName: adminName(),
      action: 'LISTING_REMOVED',
      details: `Removed ${getMaterial(l.materialKey).name} from ${supplier?.companyName || 'supplier'}: ${reason}`,
    });
    addNotification({ title: 'Listing removed by admin', body: `${getMaterial(l.materialKey).name}: ${reason}`, type: 'SYSTEM', audience: 'SUPPLIER' });
  };

  // ---------- Buyer ----------
  const addToCart = (materialKey: string, quantity: number) => {
    if (quantity <= 0) return;
    setCart((prev) => {
      const found = prev.find((c) => c.materialKey === materialKey);
      if (found) return prev.map((c) => (c.materialKey === materialKey ? { ...c, quantity: c.quantity + quantity } : c));
      return [...prev, { materialKey, quantity }];
    });
  };
  const addManyToCart = (lines: CartItem[]) => lines.forEach((l) => addToCart(l.materialKey, l.quantity));
  const setCartQty = (materialKey: string, quantity: number) => {
    if (quantity <= 0) return removeFromCart(materialKey);
    setCart((prev) => prev.map((c) => (c.materialKey === materialKey ? { ...c, quantity } : c)));
  };
  const removeFromCart = (materialKey: string) => setCart((prev) => prev.filter((c) => c.materialKey !== materialKey));
  const clearCart = () => setCart([]);

  const setSite = (locationId: string, address?: string) => {
    setSiteLocationId(locationId);
    if (address !== undefined) setSiteAddress(address);
  };

  const placeOrder = async ({ quote, labor, channel, phone }: PlaceOrderInput) => {
    if (!currentUser) throw new Error('Log in first.');
    if (!quote.canFulfill) throw new Error('This supplier cannot supply the whole cart.');
    const agent = labor ? users.find((u) => u.id === labor.agentId && u.verificationStatus === 'VERIFIED') : undefined;
    const laborCost = agent && labor ? agent.agent!.dailyRatePerWorker * labor.workers : 0;
    const amount = quote.total + laborCost;
    const purpose = `BuildLink order from ${quote.supplier.supplier!.businessName}`;

    let txRef = '';
    let paidAt = nowIso();
    try {
      const res = await fetch('/api/escrow/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, phone, channel, purpose }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Payment failed');
      txRef = data.txRef;
      paidAt = data.paidAt;
    } catch (e: any) {
      if (e?.message && e.message !== 'Failed to fetch' && !/network/i.test(e.message)) throw e;
      const local = await simulateChapaCheckout({ amount, phone, channel, purpose });
      txRef = local.txRef;
      paidAt = local.paidAt;
    }

    const order = holdPayment(
      {
        orderNumber: `BL-2026-${101 + ordersRef.current.length}`,
        buyerId: currentUser.id,
        buyerName: currentUser.name,
        buyerPhone: currentUser.phone,
        supplierId: quote.supplier.id,
        supplierName: quote.supplier.supplier!.businessName,
        siteLocationId,
        siteAddress: siteAddress || 'Construction site',
        route: quote.route,
        items: quote.items,
        deliveryFee: quote.deliveryFee,
        labor:
          agent && labor
            ? {
                agentId: agent.id,
                agentName: agent.name,
                agentPhone: agent.phone,
                workersRequested: labor.workers,
                dailyRatePerWorker: agent.agent!.dailyRatePerWorker,
                cost: laborCost,
                assignedWorkerIds: [],
                status: 'REQUESTED',
              }
            : undefined,
      },
      { txRef, channel, payerPhone: phone, paidAt }
    );

    setOrders((prev) => [order, ...prev]);
    setListings((prev) =>
      prev.map((l) => {
        const line = quote.items.find((i) => i.materialKey === l.materialKey);
        return line && l.supplierId === quote.supplier.id ? { ...l, inStockQty: Math.max(0, l.inStockQty - line.quantity) } : l;
      })
    );
    setCart([]);

    addNotification({ title: 'Chapa payment held', body: `${order.breakdown.totalHeld.toLocaleString()} ETB held for ${order.orderNumber}. Ref ${txRef}.`, type: 'CHAPA', audience: 'BUYER' });
    addNotification({ title: 'SMS: your delivery OTP', body: `BuildLink: OTP for ${order.orderNumber} is ${order.otpCode}. Give it only after you inspect the goods.`, type: 'SMS_OTP', audience: 'BUYER' });
    addNotification({ title: 'New paid order', body: `${order.orderNumber}: ${order.items.length} items to ${order.siteAddress}. Payment is held, accept to start.`, type: 'DELIVERY', audience: 'SUPPLIER' });
    if (order.labor) {
      addNotification({ title: 'Labor request', body: `${order.orderNumber}: ${order.labor.workersRequested} workers needed at ${order.siteAddress}.`, type: 'LABOR', audience: 'AGENT' });
    }
    return order;
  };

  const verifyOtp = (orderId: string, otp: string) => {
    const existing = ordersRef.current.find((o) => o.id === orderId);
    if (!existing) return { success: false, message: 'Order not found.' };
    const result = verifyOtpAndRelease(existing, otp);
    if (result.success && result.order) {
      const released = result.order;
      setOrders((prev) => prev.map((o) => (o.id === orderId ? released : o)));
      addNotification({ title: 'Funds released', body: `${released.orderNumber}: ${released.breakdown.supplierPayout.toLocaleString()} ETB sent to ${released.supplierName} via Chapa transfer.`, type: 'PAYOUT', audience: 'SUPPLIER' });
      if (released.labor) {
        addNotification({ title: 'Labor payment released', body: `${released.breakdown.agentPayout.toLocaleString()} ETB sent for ${released.labor.workersRequested} workers.`, type: 'PAYOUT', audience: 'AGENT' });
      }
      addNotification({ title: 'Delivery confirmed', body: `${released.orderNumber} is complete. Thank you.`, type: 'PAYOUT', audience: 'BUYER' });
    }
    return { success: result.success, message: result.message };
  };

  const rejectDelivery = (orderId: string, reason: string) => {
    const o = updateOrder(orderId, (x) => engineReject(x, reason));
    if (o) {
      addNotification({ title: 'Delivery disputed', body: `${o.orderNumber}: ${reason}. Funds stay held.`, type: 'SYSTEM', audience: 'ADMIN' });
      addNotification({ title: 'Buyer rejected the delivery', body: `${o.orderNumber}: ${reason}. Admin will review.`, type: 'SYSTEM', audience: 'SUPPLIER' });
    }
  };

  // ---------- Supplier ----------
  const upsertListing = (materialKey: string, pricePerUnit: number, inStockQty: number, minOrderQty: number) => {
    if (!currentUser || currentUser.role !== 'SUPPLIER' || currentUser.verificationStatus !== 'VERIFIED') return;
    setListings((prev) => {
      const found = prev.find((l) => l.supplierId === currentUser.id && l.materialKey === materialKey);
      if (found) return prev.map((l) => (l.id === found.id ? { ...l, pricePerUnit, inStockQty, minOrderQty } : l));
      return [...prev, { id: makeId('lst'), supplierId: currentUser.id, materialKey, pricePerUnit, inStockQty, minOrderQty }];
    });
    addNotification({ title: 'Listing saved', body: `${getMaterial(materialKey).name} at ${pricePerUnit} ETB is live for buyers.`, type: 'SYSTEM', audience: 'SUPPLIER' });
  };
  const removeListing = (listingId: string) => {
    if (!currentUser) return;
    setListings((prev) => prev.filter((l) => !(l.id === listingId && l.supplierId === currentUser.id)));
  };

  const updateSupplierSettings = (s: SupplierSettings) => {
    if (!currentUser?.supplier) return;
    updateUser(currentUser.id, (u) => ({ ...u, supplier: { ...u.supplier!, ...s } }));
    addSystemLog({
      userId: currentUser.id,
      actorRole: 'SUPPLIER',
      actorName: currentUser.name,
      action: 'DELIVERY_SETTINGS_UPDATED',
      details: `Base fee ${s.baseDeliveryFee} ETB, ${s.ratePerKm} ETB/km, truck ${s.truck.plateNumber} (${s.truck.capacityTons} t).`,
    });
    addNotification({ title: 'Delivery settings saved', body: 'New quotes use your updated fee and truck.', type: 'SYSTEM', audience: 'SUPPLIER' });
  };

  const actor = () => currentUser?.name || 'User';

  const acceptOrder = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineAccept(x, actor()));
    if (o) addNotification({ title: 'Supplier accepted', body: `${o.supplierName} accepted ${o.orderNumber} and is loading.`, type: 'DELIVERY', audience: 'BUYER' });
  };
  const startDelivery = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineStart(x, actor()));
    if (o) addNotification({ title: 'Truck on the way', body: `${o.orderNumber}: ${o.route.distanceKm} km, about ${o.route.etaMinutes} min.`, type: 'DELIVERY', audience: 'BUYER' });
  };
  const markArrived = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineArrived(x, actor()));
    if (o) addNotification({ title: 'Truck at your site', body: `Inspect the goods for ${o.orderNumber}, then enter your OTP.`, type: 'SMS_OTP', audience: 'BUYER' });
  };

  // ---------- Agent ----------
  const assignWorkers = (orderId: string, workerIds: string[]) => {
    if (!currentUser) return;
    const busy = busyWorkers(ordersRef.current.filter((o) => o.id !== orderId), currentUser.id);
    const clash = workerIds.find((id) => busy.has(id));
    if (clash) {
      const w = currentUser.agent?.workers.find((x) => x.id === clash);
      addNotification({ title: 'Worker already booked', body: `${w?.name || 'A worker'} is on ${busy.get(clash)}. Pick someone else.`, type: 'LABOR', audience: 'AGENT' });
      return;
    }
    const o = updateOrder(orderId, (x) => engineAssign(x, workerIds, actor()));
    if (o) addNotification({ title: 'Workers assigned', body: `${workerIds.length} workers assigned for ${o.orderNumber}.`, type: 'LABOR', audience: 'BUYER' });
  };
  const markCrewOnSite = (orderId: string) => {
    const o = updateOrder(orderId, (x) => engineCrewOnSite(x, actor()));
    if (o) addNotification({ title: 'Crew on site', body: `The offloading crew arrived for ${o.orderNumber}.`, type: 'LABOR', audience: 'BUYER' });
  };
  const addWorker = (worker: Omit<Worker, 'id'>) => {
    if (!currentUser?.agent) return;
    updateUser(currentUser.id, (u) => ({
      ...u,
      agent: { ...u.agent!, workers: [...u.agent!.workers, { ...worker, id: makeId('wk') }] },
    }));
  };
  const updateWorker = (workerId: string, patch: Omit<Worker, 'id'>) => {
    if (!currentUser?.agent) return;
    updateUser(currentUser.id, (u) => ({
      ...u,
      agent: { ...u.agent!, workers: u.agent!.workers.map((w) => (w.id === workerId ? { ...w, ...patch } : w)) },
    }));
  };
  const removeWorker = (workerId: string) => {
    if (!currentUser?.agent) return { ok: false, error: 'Not an agent account.' };
    const job = busyWorkers(ordersRef.current, currentUser.id).get(workerId);
    if (job) return { ok: false, error: `This worker is booked on ${job}. Remove them after the job is released.` };
    updateUser(currentUser.id, (u) => ({ ...u, agent: { ...u.agent!, workers: u.agent!.workers.filter((w) => w.id !== workerId) } }));
    return { ok: true };
  };
  const updateAgentSettings = (s: { dailyRatePerWorker: number; areaLocationId: string }) => {
    if (!currentUser?.agent) return;
    updateUser(currentUser.id, (u) => ({ ...u, agent: { ...u.agent!, ...s } }));
    addSystemLog({
      userId: currentUser.id,
      actorRole: 'AGENT',
      actorName: currentUser.name,
      action: 'AGENT_SETTINGS_UPDATED',
      details: `Daily rate set to ${s.dailyRatePerWorker} ETB per worker.`,
    });
    addNotification({ title: 'Rate saved', body: `New bookings use ${s.dailyRatePerWorker} ETB per worker per day. Paid jobs keep their price.`, type: 'LABOR', audience: 'AGENT' });
  };

  const resetDemoData = async () => {
    await applySeed(sessionUserId);
    addNotification({ title: 'Demo reset', body: 'Seed accounts, listings and orders restored.', type: 'SYSTEM', audience: 'ALL' });
  };

  return (
    <BuildLinkContext.Provider
      value={{
        ready,
        users,
        currentUser,
        listings,
        cart,
        orders,
        systemLogs,
        notifications,
        siteLocationId,
        siteAddress,
        setSite,
        login,
        loginAs,
        logout,
        updateProfile,
        changePassword,
        isPhoneTaken,
        isTinTaken,
        isFinTaken,
        registrationDraft,
        setRegistrationDraft,
        registerBuyer,
        registerSupplier,
        registerAgent,
        resubmitSupplier,
        resubmitAgent,
        approveUser,
        rejectUser,
        refundOrder,
        releaseDisputed,
        setUserSuspended,
        adminRemoveListing,
        addToCart,
        addManyToCart,
        setCartQty,
        removeFromCart,
        clearCart,
        placeOrder,
        verifyOtp,
        rejectDelivery,
        upsertListing,
        removeListing,
        updateSupplierSettings,
        acceptOrder,
        startDelivery,
        markArrived,
        assignWorkers,
        markCrewOnSite,
        addWorker,
        updateWorker,
        removeWorker,
        updateAgentSettings,
        addNotification,
        dismissNotification,
        resetDemoData,
      }}
    >
      {children}
    </BuildLinkContext.Provider>
  );
}

export function useBuildLinkStore() {
  const ctx = useContext(BuildLinkContext);
  if (!ctx) throw new Error('useBuildLinkStore must be used within BuildLinkProvider');
  return ctx;
}

export function notificationsFor(list: AppNotification[], role: Role | null): AppNotification[] {
  return list.filter((n) => n.audience === 'ALL' || n.audience === role);
}
