'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Boxes,
  ChevronDown,
  FileText,
  Gavel,
  LayoutDashboard,
  ListChecks,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useBuildLinkStore } from '@/lib/store';
import { MATERIALS, getLocation, getMaterial } from '@/lib/mock-data';
import { CATEGORY_LABEL } from '@/lib/market';
import { offerFor } from '@/lib/storefront';
import { formatETB } from '@/lib/utils';
import { ROLE_LABEL } from '@/lib/auth';
import { STATUS_LABEL } from '@/lib/escrow-engine';
import { Order, OrderStatus, Role, SupplierListing, UserAccount } from '@/lib/types';
import { OrderLedger } from '@/components/order-ledger';
import { ApplicationReview } from '@/components/admin/application-review';
import { ConfirmButton, SearchBox, Tabs } from '@/components/dashboard-kit';
import { Button, Card, Stat, StatusBadge, VerificationBadge } from '@/components/ui';

type Tab = 'OVERVIEW' | 'VERIFY' | 'DISPUTES' | 'ORDERS' | 'CATALOG' | 'USERS' | 'AUDIT';

const OPEN: OrderStatus[] = ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED', 'DISPUTED'];
const ALL_STATUSES: OrderStatus[] = ['PAID_HELD', 'ACCEPTED', 'IN_TRANSIT', 'ARRIVED', 'RELEASED', 'DISPUTED', 'REFUNDED'];

type PriceFlag = 'OVER_BROKER' | 'SUSPICIOUSLY_LOW' | null;

function priceFlag(l: SupplierListing): PriceFlag {
  const m = getMaterial(l.materialKey);
  if (l.pricePerUnit > m.delalaAvgPrice) return 'OVER_BROKER';
  if (l.pricePerUnit < m.delalaAvgPrice * 0.6) return 'SUSPICIOUSLY_LOW';
  return null;
}

export default function AdminDashboardPage() {
  const { users, orders, listings, systemLogs, approveUser, rejectUser, refundOrder, releaseDisputed } = useBuildLinkStore();
  const [tab, setTab] = useState<Tab>('OVERVIEW');
  const [reviewId, setReviewId] = useState<string | null>(null);

  const pending = users.filter((u) => u.verificationStatus === 'PENDING_VERIFICATION');
  const reviewed = users.filter((u) => (u.role === 'SUPPLIER' || u.role === 'AGENT') && u.verificationStatus !== 'PENDING_VERIFICATION');
  const disputes = orders.filter((o) => o.status === 'DISPUTED' || o.dispute);
  const openDisputes = orders.filter((o) => o.status === 'DISPUTED');
  const heldNow = orders.filter((o) => OPEN.includes(o.status)).reduce((s, o) => s + o.breakdown.totalHeld, 0);
  const allTxns = orders.reduce((acc, o) => acc.concat(o.transactions), [] as Order['transactions']);
  const released = allTxns.filter((t) => t.type === 'TRANSFER_SUPPLIER' || t.type === 'TRANSFER_AGENT').reduce((s, t) => s + t.amount, 0);
  const fees = allTxns.filter((t) => t.type === 'PLATFORM_FEE').reduce((s, t) => s + t.amount, 0);
  const gmv = orders.filter((o) => o.status !== 'REFUNDED').reduce((s, o) => s + o.breakdown.totalHeld, 0);
  const allLogs = useMemo(
    () =>
      orders
        .reduce((acc, o) => acc.concat(o.auditLogs), [] as typeof systemLogs)
        .concat(systemLogs)
        .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)),
    [orders, systemLogs]
  );
  const flagged = listings.filter((l) => priceFlag(l));
  const suspended = users.filter((u) => u.suspended);

  const reviewing = users.find((u) => u.id === reviewId) || pending[0];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-safety-400">Admin console</div>
        <h1 className="text-3xl font-black text-white">BuildLink operations</h1>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'OVERVIEW', label: 'Overview', icon: LayoutDashboard },
          { id: 'VERIFY', label: 'Verification queue', icon: ShieldCheck, count: pending.length, alert: true },
          { id: 'DISPUTES', label: 'Disputes', icon: Gavel, count: openDisputes.length, alert: true },
          { id: 'ORDERS', label: 'Orders', icon: ListChecks, count: orders.length },
          { id: 'CATALOG', label: 'Catalog & prices', icon: Boxes, count: flagged.length, alert: true },
          { id: 'USERS', label: 'Users', icon: Users, count: users.length },
          { id: 'AUDIT', label: 'Audit log', icon: FileText },
        ]}
      />

      {tab === 'OVERVIEW' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Held right now" value={formatETB(heldNow)} tone="text-escrow-300" />
            <Stat label="Released to suppliers and agents" value={formatETB(released)} tone="text-emerald-300" />
            <Stat label="Platform fees" value={formatETB(fees)} tone="text-safety-400" />
            <Stat label="Order value (GMV)" value={formatETB(gmv)} />
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Verified suppliers" value={String(users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended).length)} />
            <Stat label="Verified agents" value={String(users.filter((u) => u.role === 'AGENT' && u.verificationStatus === 'VERIFIED' && !u.suspended).length)} />
            <Stat label="Materials with a live offer" value={`${MATERIALS.filter((m) => offerFor(m.key, listings, users)).length} / ${MATERIALS.length}`} />
            <Stat label="Buyers" value={String(users.filter((u) => u.role === 'BUYER').length)} />
          </div>

          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <ActionCard show={pending.length > 0} tone="amber" text={`${pending.length} account(s) waiting for verification`} cta="Review" onClick={() => setTab('VERIFY')} />
            <ActionCard show={openDisputes.length > 0} tone="red" text={`${openDisputes.length} disputed order(s) with money held`} cta="Resolve" onClick={() => setTab('DISPUTES')} />
            <ActionCard show={flagged.length > 0} tone="amber" text={`${flagged.length} listing(s) with unusual prices`} cta="Check" onClick={() => setTab('CATALOG')} />
            <ActionCard show={suspended.length > 0} tone="slate" text={`${suspended.length} suspended account(s)`} cta="View" onClick={() => setTab('USERS')} />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="space-y-3">
              <div className="text-sm font-bold text-white">Orders by status</div>
              {ALL_STATUSES.map((st) => {
                const n = orders.filter((o) => o.status === st).length;
                const pct = orders.length ? (n / orders.length) * 100 : 0;
                return (
                  <div key={st} className="flex items-center gap-3 text-xs">
                    <span className="w-32 shrink-0 text-slate-300">{STATUS_LABEL[st]}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div className="h-full rounded-full bg-safety-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="w-6 text-right font-bold text-white">{n}</span>
                  </div>
                );
              })}
            </Card>
            <Card className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold text-white">Recent activity</div>
                <button onClick={() => setTab('AUDIT')} className="text-[11px] font-bold text-safety-400 hover:underline">
                  Full audit log
                </button>
              </div>
              {allLogs.slice(0, 6).map((l) => (
                <div key={l.id} className="border-b border-slate-800/60 pb-2 text-xs last:border-0">
                  <span className="font-bold text-safety-400">{l.action}</span> <span className="text-slate-500">by {l.actorName}</span>
                  <div className="truncate text-slate-300">{l.details}</div>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      {tab === 'VERIFY' && (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="h-fit space-y-2">
            <div className="text-sm font-bold text-white">Pending ({pending.length})</div>
            {pending.length === 0 && <div className="text-xs text-slate-500">Queue is empty.</div>}
            {pending.map((u) => (
              <button
                key={u.id}
                onClick={() => setReviewId(u.id)}
                className={`w-full rounded-2xl border p-3 text-left ${reviewing?.id === u.id ? 'border-safety-500 bg-safety-500/10' : 'border-slate-800 bg-charcoal-950'}`}
              >
                <div className="text-sm font-bold text-white">{u.companyName || u.name}</div>
                <div className="text-[11px] text-slate-400">
                  {ROLE_LABEL[u.role]} &bull; {(u.supplier?.riskFlags || u.agent?.riskFlags || []).length} flags
                </div>
              </button>
            ))}
            {reviewed.length > 0 && <div className="pt-3 text-xs font-bold text-slate-400">Reviewed</div>}
            {reviewed.map((u) => (
              <button
                key={u.id}
                onClick={() => setReviewId(u.id)}
                className={`flex w-full items-center justify-between rounded-xl border bg-charcoal-950 p-2.5 text-left ${reviewing?.id === u.id ? 'border-safety-500' : 'border-slate-800'}`}
              >
                <span className="truncate text-xs text-slate-200">{u.companyName || u.name}</span>
                <VerificationBadge status={u.verificationStatus} />
              </button>
            ))}
          </Card>
          <div className="lg:col-span-2">
            {reviewing ? (
              <ApplicationReview
                key={reviewing.id}
                user={reviewing}
                users={users}
                onApprove={() => approveUser(reviewing.id)}
                onReject={(r) => rejectUser(reviewing.id, r)}
              />
            ) : (
              <Card className="text-sm text-slate-400">Select an application.</Card>
            )}
          </div>
        </div>
      )}

      {tab === 'DISPUTES' && (
        <div className="space-y-4">
          {disputes.length === 0 && <Card className="text-sm text-slate-400">No disputes.</Card>}
          {disputes.map((o) => (
            <Card key={o.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-white">
                    {o.orderNumber} &bull; {o.buyerName} vs {o.supplierName}
                  </div>
                  <div className="text-xs text-slate-400">
                    {o.items.map((i) => `${i.quantity} ${i.name}`).join(', ')} &bull; {formatETB(o.breakdown.totalHeld)}
                  </div>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="text-sm text-red-200">Buyer says: {o.dispute?.reason}</div>
              {o.status === 'DISPUTED' ? (
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => window.confirm(`Refund ${formatETB(o.breakdown.totalHeld)} to ${o.buyerName}?`) && refundOrder(o.id)}>
                    Refund buyer {formatETB(o.breakdown.totalHeld)}
                  </Button>
                  <Button variant="success" onClick={() => window.confirm(`Release ${o.orderNumber} funds to ${o.supplierName}?`) && releaseDisputed(o.id)}>
                    Release to supplier
                  </Button>
                </div>
              ) : (
                <div className="text-xs text-slate-400">
                  Resolved: {o.dispute?.resolution} by {o.dispute?.resolvedBy}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {tab === 'ORDERS' && <OrdersPanel />}
      {tab === 'CATALOG' && <CatalogPanel />}
      {tab === 'USERS' && <UsersPanel />}

      {tab === 'AUDIT' && <AuditPanel logs={allLogs} />}
    </div>
  );
}

function ActionCard({ show, tone, text, cta, onClick }: { show: boolean; tone: 'amber' | 'red' | 'slate'; text: string; cta: string; onClick: () => void }) {
  if (!show) return null;
  const cls = { amber: 'border-amber-500/40 bg-amber-500/10', red: 'border-red-500/40 bg-red-500/10', slate: 'border-slate-700 bg-charcoal-900' }[tone];
  return (
    <div className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${cls}`}>
      <div className="text-xs text-slate-100">{text}</div>
      <Button variant="secondary" className="shrink-0 !px-3 !py-1.5 text-xs" onClick={onClick}>
        {cta}
      </Button>
    </div>
  );
}

/* ---------------------------------- Orders --------------------------------- */

function OrdersPanel() {
  const { orders } = useBuildLinkStore();
  const [status, setStatus] = useState<'ALL' | 'OPEN' | OrderStatus>('ALL');
  const [query, setQuery] = useState('');
  const [orderId, setOrderId] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const shown = orders.filter((o) => {
    if (status === 'OPEN' ? !OPEN.includes(o.status) : status !== 'ALL' && o.status !== status) return false;
    return !q || [o.orderNumber, o.buyerName, o.supplierName, o.chapa.txRef, o.labor?.agentName || ''].some((s) => s.toLowerCase().includes(q));
  });
  const selected = shown.find((o) => o.id === orderId) || shown[0];
  const total = shown.reduce((s, o) => s + o.breakdown.totalHeld, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as typeof status)}
          className="rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-sm text-white outline-none focus:border-safety-500"
          aria-label="Filter by status"
        >
          <option value="ALL">All statuses ({orders.length})</option>
          <option value="OPEN">Money held ({orders.filter((o) => OPEN.includes(o.status)).length})</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {STATUS_LABEL[st]} ({orders.filter((o) => o.status === st).length})
            </option>
          ))}
        </select>
        <SearchBox value={query} onChange={setQuery} placeholder="Order, buyer, supplier, agent or Chapa ref" className="min-w-[240px] flex-1" />
        <div className="text-xs text-slate-400">
          {shown.length} orders &bull; <span className="font-bold text-white">{formatETB(total)}</span>
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="h-fit max-h-[70vh] space-y-2 overflow-y-auto lg:col-span-2">
          {shown.length === 0 && <div className="py-4 text-center text-xs text-slate-500">No orders match.</div>}
          {shown.map((o) => (
            <button
              key={o.id}
              onClick={() => setOrderId(o.id)}
              className={`w-full rounded-2xl border p-3 text-left ${selected?.id === o.id ? 'border-safety-500 bg-safety-500/10' : 'border-slate-800 bg-charcoal-950'}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">{o.orderNumber}</span>
                <StatusBadge status={o.status} />
              </div>
              <div className="text-[11px] text-slate-400">
                {o.buyerName} &bull; {o.supplierName} &bull; {formatETB(o.breakdown.totalHeld)}
              </div>
              <div className="text-[10px] text-slate-500">
                {new Date(o.createdAt).toLocaleString()} &bull; {getLocation(o.siteLocationId).name}
              </div>
            </button>
          ))}
        </Card>
        <Card className="lg:col-span-3">{selected ? <OrderLedger order={selected} /> : <div className="text-sm text-slate-400">No orders.</div>}</Card>
      </div>
    </div>
  );
}

/* --------------------------------- Catalog --------------------------------- */

function CatalogPanel() {
  const { listings, users, adminRemoveListing } = useBuildLinkStore();
  const [cat, setCat] = useState('ALL');
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [reason, setReason] = useState('Price is far outside the market range');

  const supplierName = (id: string) => users.find((u) => u.id === id)?.companyName || 'Unknown supplier';
  const supplierState = (id: string) => {
    const u = users.find((x) => x.id === id);
    if (!u) return 'missing';
    if (u.suspended) return 'suspended';
    return u.verificationStatus === 'VERIFIED' ? 'live' : 'hidden';
  };

  const q = query.trim().toLowerCase();
  const rows = MATERIALS.filter((m) => (cat === 'ALL' || m.category === cat) && (!q || m.name.toLowerCase().includes(q) || m.amharicName.includes(query.trim())))
    .map((m) => {
      const ls = listings.filter((l) => l.materialKey === m.key);
      const live = ls.filter((l) => supplierState(l.supplierId) === 'live' && l.inStockQty > 0);
      const prices = live.map((l) => l.pricePerUnit);
      return {
        m,
        ls,
        live,
        min: prices.length ? Math.min(...prices) : null,
        max: prices.length ? Math.max(...prices) : null,
        stock: live.reduce((s, l) => s + l.inStockQty, 0),
        flags: ls.filter((l) => priceFlag(l)).length,
      };
    })
    .filter((r) => !onlyFlagged || r.flags > 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs<string>
          size="sm"
          value={cat}
          onChange={setCat}
          tabs={[{ id: 'ALL', label: 'All' }, ...Object.keys(CATEGORY_LABEL).map((c) => ({ id: c, label: CATEGORY_LABEL[c].label }))]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SearchBox value={query} onChange={setQuery} placeholder="Search materials" className="min-w-[220px] flex-1" />
        <label className="flex items-center gap-2 text-xs text-slate-300">
          <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="accent-orange-500" />
          Only unusual prices
        </label>
      </div>
      <Card className="divide-y divide-slate-800 !p-0">
        <div className="hidden grid-cols-12 gap-3 px-5 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-500 md:grid">
          <div className="col-span-4">Material</div>
          <div className="col-span-2 text-right">Live range</div>
          <div className="col-span-2 text-right">Broker avg</div>
          <div className="col-span-2 text-right">Stock</div>
          <div className="col-span-2 text-right">Sellers</div>
        </div>
        {rows.length === 0 && <div className="p-6 text-center text-xs text-slate-500">No materials match.</div>}
        {rows.map((r) => {
          const expanded = open === r.m.key;
          return (
            <div key={r.m.key}>
              <button onClick={() => setOpen(expanded ? null : r.m.key)} className="grid w-full grid-cols-2 gap-3 px-5 py-3 text-left text-xs hover:bg-charcoal-950 md:grid-cols-12">
                <div className="col-span-2 md:col-span-4">
                  <div className="flex items-center gap-1.5 font-semibold text-white">
                    <ChevronDown className={`h-3.5 w-3.5 text-slate-500 transition-transform ${expanded ? 'rotate-180' : ''}`} />
                    {r.m.name}
                    {r.flags > 0 && (
                      <span className="flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 text-[10px] font-bold text-amber-300">
                        <AlertTriangle className="h-3 w-3" /> {r.flags}
                      </span>
                    )}
                  </div>
                  <div className="pl-5 text-[10px] text-slate-500">
                    {CATEGORY_LABEL[r.m.category]?.label} &bull; per {r.m.unit}
                  </div>
                </div>
                <div className="text-slate-200 md:col-span-2 md:text-right">{r.min !== null ? (r.min === r.max ? formatETB(r.min) : `${formatETB(r.min)} - ${formatETB(r.max!)}`) : <span className="text-red-300">No live offer</span>}</div>
                <div className="text-slate-400 md:col-span-2 md:text-right">{formatETB(r.m.delalaAvgPrice)}</div>
                <div className="text-slate-400 md:col-span-2 md:text-right">{r.stock.toLocaleString()}</div>
                <div className="text-slate-400 md:col-span-2 md:text-right">
                  {r.live.length} live / {r.ls.length}
                </div>
              </button>
              {expanded && (
                <div className="space-y-2 bg-charcoal-950/60 px-5 pb-4 pt-1">
                  {r.ls.length === 0 && <div className="text-xs text-slate-500">No supplier lists this material.</div>}
                  {r.ls.length > 0 && (
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-charcoal-900 px-2.5 py-1.5 text-xs text-white outline-none"
                      placeholder="Reason shown to the supplier when you remove a listing"
                      aria-label="Removal reason"
                    />
                  )}
                  {[...r.ls]
                    .sort((a, b) => a.pricePerUnit - b.pricePerUnit)
                    .map((l) => {
                      const flag = priceFlag(l);
                      const state = supplierState(l.supplierId);
                      return (
                        <div key={l.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-charcoal-900 p-2.5 text-xs">
                          <div className="min-w-[160px] flex-1">
                            <div className="font-semibold text-white">{supplierName(l.supplierId)}</div>
                            <div className="text-[10px] text-slate-500">
                              {l.inStockQty.toLocaleString()} in stock &bull; min {l.minOrderQty} &bull;{' '}
                              <span className={state === 'live' ? 'text-escrow-400' : 'text-amber-300'}>{state === 'live' ? 'visible to buyers' : state}</span>
                            </div>
                          </div>
                          <div className="font-black text-white">{formatETB(l.pricePerUnit)}</div>
                          {flag === 'OVER_BROKER' && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-bold text-red-300">Above broker price</span>}
                          {flag === 'SUSPICIOUSLY_LOW' && <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">Suspiciously low</span>}
                          <ConfirmButton title="Remove listing" confirmLabel="Remove?" onConfirm={() => adminRemoveListing(l.id, reason.trim() || 'Removed by admin')}>
                            <Trash2 className="h-4 w-4" />
                          </ConfirmButton>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          );
        })}
      </Card>
      <div className="text-[11px] text-slate-500">Flags: price above the broker (delala) average, or below 60% of it, which often means a typo or a fake listing.</div>
    </div>
  );
}

/* ---------------------------------- Users ---------------------------------- */

function UsersPanel() {
  const { users, orders, listings, setUserSuspended } = useBuildLinkStore();
  const [role, setRole] = useState<'ALL' | Role>('ALL');
  const [state, setState] = useState<'ALL' | 'ACTIVE' | 'PENDING' | 'SUSPENDED' | 'REJECTED'>('ALL');
  const [query, setQuery] = useState('');
  const [suspending, setSuspending] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const q = query.trim().toLowerCase();
  const stateOf = (u: UserAccount) =>
    u.suspended ? 'SUSPENDED' : u.verificationStatus === 'PENDING_VERIFICATION' ? 'PENDING' : u.verificationStatus === 'REJECTED' ? 'REJECTED' : 'ACTIVE';
  const shown = users.filter(
    (u) =>
      (role === 'ALL' || u.role === role) &&
      (state === 'ALL' || stateOf(u) === state) &&
      (!q || [u.name, u.companyName || '', u.phone, u.supplier?.tin || '', u.supplier?.faydaFin || u.agent?.faydaFin || ''].some((s) => s.toLowerCase().includes(q)))
  );
  const activity = (u: UserAccount) => {
    if (u.role === 'BUYER') return `${orders.filter((o) => o.buyerId === u.id).length} orders`;
    if (u.role === 'SUPPLIER') return `${listings.filter((l) => l.supplierId === u.id).length} listings, ${orders.filter((o) => o.supplierId === u.id).length} orders`;
    if (u.role === 'AGENT') return `${u.agent?.workers.length || 0} workers, ${orders.filter((o) => o.labor?.agentId === u.id).length} jobs`;
    return '-';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs<'ALL' | Role>
          size="sm"
          value={role}
          onChange={setRole}
          tabs={[
            { id: 'ALL', label: 'All', count: users.length },
            ...(['BUYER', 'SUPPLIER', 'AGENT', 'ADMIN'] as Role[]).map((r) => ({ id: r, label: ROLE_LABEL[r], count: users.filter((u) => u.role === r).length })),
          ]}
        />
        <select
          value={state}
          onChange={(e) => setState(e.target.value as typeof state)}
          className="rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-1.5 text-xs text-white outline-none"
          aria-label="Filter by account status"
        >
          <option value="ALL">Any status</option>
          <option value="ACTIVE">Active</option>
          <option value="PENDING">Pending verification</option>
          <option value="REJECTED">Rejected</option>
          <option value="SUSPENDED">Suspended</option>
        </select>
        <SearchBox value={query} onChange={setQuery} placeholder="Name, company, phone, TIN or FIN" className="min-w-[220px] flex-1" />
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-left text-slate-400">
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Role</th>
              <th className="py-2 pr-3">Phone</th>
              <th className="py-2 pr-3">TIN / Fayda</th>
              <th className="py-2 pr-3">Activity</th>
              <th className="py-2 pr-3">Status</th>
              <th className="py-2 pr-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-slate-500">
                  No users match.
                </td>
              </tr>
            )}
            {shown.map((u) => (
              <React.Fragment key={u.id}>
                <tr className={`border-b border-slate-800/60 ${u.suspended ? 'opacity-60' : ''}`}>
                  <td className="py-2 pr-3">
                    <div className="text-slate-100">{u.companyName || u.name}</div>
                    {u.companyName && <div className="text-[10px] text-slate-500">{u.name}</div>}
                  </td>
                  <td className="py-2 pr-3 text-slate-300">{ROLE_LABEL[u.role]}</td>
                  <td className="py-2 pr-3 font-mono text-slate-400">{u.phone}</td>
                  <td className="py-2 pr-3 font-mono text-slate-400">{u.supplier ? `${u.supplier.tin} / ${u.supplier.faydaFin}` : u.agent ? `- / ${u.agent.faydaFin}` : '-'}</td>
                  <td className="py-2 pr-3 text-slate-400">{activity(u)}</td>
                  <td className="py-2 pr-3">
                    {u.suspended ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-300" title={u.suspendReason}>
                        <Ban className="h-3 w-3" /> Suspended
                      </span>
                    ) : u.verificationStatus === 'NOT_REQUIRED' ? (
                      <span className="text-slate-500">Active</span>
                    ) : (
                      <VerificationBadge status={u.verificationStatus} />
                    )}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    {u.role === 'ADMIN' ? (
                      <span className="text-slate-600">-</span>
                    ) : u.suspended ? (
                      <button onClick={() => setUserSuspended(u.id, false)} className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-bold text-escrow-300 hover:bg-slate-700">
                        <RotateCcw className="h-3.5 w-3.5" /> Reactivate
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setSuspending(suspending === u.id ? null : u.id);
                          setReason('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-bold text-red-300 hover:bg-slate-700"
                      >
                        <Ban className="h-3.5 w-3.5" /> Suspend
                      </button>
                    )}
                  </td>
                </tr>
                {suspending === u.id && (
                  <tr className="border-b border-slate-800/60 bg-red-500/5">
                    <td colSpan={7} className="p-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          autoFocus
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder={`Reason for suspending ${u.companyName || u.name}`}
                          className="min-w-[240px] flex-1 rounded-lg border border-slate-700 bg-charcoal-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-red-500"
                        />
                        <Button
                          variant="danger"
                          className="!px-3 !py-1.5 text-xs"
                          disabled={reason.trim().length < 5}
                          onClick={() => {
                            setUserSuspended(u.id, true, reason.trim());
                            setSuspending(null);
                          }}
                        >
                          Suspend account
                        </Button>
                        <Button variant="secondary" className="!px-3 !py-1.5 text-xs" onClick={() => setSuspending(null)}>
                          Cancel
                        </Button>
                      </div>
                      <div className="mt-1.5 text-[10px] text-slate-400">
                        They can no longer log in{u.role === 'SUPPLIER' ? ', their listings disappear from the shop' : u.role === 'AGENT' ? ' or receive new labor requests' : ''}. Paid orders stay in escrow.
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ---------------------------------- Audit ---------------------------------- */

function AuditPanel({ logs }: { logs: { id: string; action: string; actorName: string; actorRole: string; details: string; timestamp: string }[] }) {
  const [query, setQuery] = useState('');
  const [actor, setActor] = useState('ALL');
  const q = query.trim().toLowerCase();
  const shown = logs.filter((l) => (actor === 'ALL' || l.actorRole === actor) && (!q || `${l.action} ${l.details} ${l.actorName}`.toLowerCase().includes(q)));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          className="rounded-xl border border-slate-700 bg-charcoal-950 px-3 py-2 text-sm text-white outline-none"
          aria-label="Filter by actor"
        >
          <option value="ALL">Everyone</option>
          {['ADMIN', 'SUPPLIER', 'AGENT', 'BUYER', 'SYSTEM'].map((r) => (
            <option key={r} value={r}>
              {r.charAt(0) + r.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <SearchBox value={query} onChange={setQuery} placeholder="Search actions and details" className="min-w-[220px] flex-1" />
        <span className="text-xs text-slate-400">{shown.length} entries</span>
      </div>
      <Card className="space-y-2">
        {shown.length === 0 && <div className="py-4 text-center text-xs text-slate-500">No entries match.</div>}
        {shown.map((l) => (
          <div key={l.id} className="border-b border-slate-800/60 pb-2 text-xs">
            <span className="font-mono text-[10px] text-slate-500">{new Date(l.timestamp).toLocaleString()}</span> <span className="font-bold text-safety-400">{l.action}</span>{' '}
            <span className="text-slate-400">
              by {l.actorName} ({l.actorRole})
            </span>
            <div className="text-slate-300">{l.details}</div>
          </div>
        ))}
      </Card>
    </div>
  );
}
