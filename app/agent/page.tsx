'use client';

import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardList, HardHat, MapPin, Pencil, Settings2, Trash2, UserPlus, Users, X } from 'lucide-react';
import { busyWorkers, useBuildLinkStore } from '@/lib/store';
import { ADDIS_LOCATIONS, getLocation } from '@/lib/mock-data';
import { formatETB } from '@/lib/utils';
import { normalizePhone } from '@/lib/verification';
import { Order, Worker } from '@/lib/types';
import { AccountSettings, ConfirmButton, SavedFlash, SearchBox, Tabs, useFlash } from '@/components/dashboard-kit';
import { Button, Card, Field, Select, Stat, StatusBadge, VerificationBadge } from '@/components/ui';

type Section = 'JOBS' | 'CREW' | 'SETTINGS';
type JobFilter = 'STAFF' | 'PROGRESS' | 'DONE' | 'ALL';

const SKILLS = ['Offloading', 'Mason helper', 'Rebar fixer', 'Carpenter', 'Tiler', 'Painter', 'General labor'];
const CLOSED: Order['status'][] = ['RELEASED', 'REFUNDED'];

function jobBucket(o: Order): JobFilter {
  if (CLOSED.includes(o.status)) return 'DONE';
  if (o.labor?.status === 'REQUESTED' && o.status !== 'DISPUTED') return 'STAFF';
  return 'PROGRESS';
}

export default function AgentDashboardPage() {
  const { currentUser, orders } = useBuildLinkStore();
  const [section, setSection] = useState<Section>('JOBS');
  const [filterChoice, setFilter] = useState<JobFilter | null>(null);

  if (!currentUser?.agent) return null;
  const a = currentUser.agent;
  const jobs = orders.filter((o) => o.labor?.agentId === currentUser.id);
  const open = jobs.filter((o) => !CLOSED.includes(o.status));
  const toStaff = jobs.filter((o) => jobBucket(o) === 'STAFF');
  const held = open.reduce((s, o) => s + o.breakdown.agentPayout, 0);
  const released = jobs.reduce((s, o) => s + o.transactions.filter((t) => t.type === 'TRANSFER_AGENT').reduce((x, t) => x + t.amount, 0), 0);
  const busy = busyWorkers(orders, currentUser.id);
  const filter: JobFilter = filterChoice ?? (toStaff.length ? 'STAFF' : 'ALL');
  const shown = jobs.filter((o) => filter === 'ALL' || jobBucket(o) === filter);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8">
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-safety-400">Agent dashboard &bull; ሰራተኛ እና አሰሪ አገናኝ</div>
        <h1 className="flex items-center gap-2 text-3xl font-black text-white">
          {currentUser.name} <VerificationBadge status={currentUser.verificationStatus} />
        </h1>
        <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" /> Area: {getLocation(a.areaLocationId).name}
          </span>
          <span>Rate: {formatETB(a.dailyRatePerWorker)} per worker per day</span>
          <span>
            {a.workers.length} workers, {a.workers.length - busy.size} free now
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for a crew" value={String(toStaff.length)} tone={toStaff.length ? 'text-safety-400' : 'text-white'} />
        <Stat label="Held for you" value={formatETB(held)} tone="text-escrow-300" />
        <Stat label="Released" value={formatETB(released)} tone="text-emerald-300" />
        <Stat label="Jobs done" value={String(jobs.length - open.length)} />
      </div>

      <Tabs<Section>
        value={section}
        onChange={setSection}
        tabs={[
          { id: 'JOBS', label: 'Labor requests', icon: ClipboardList, count: toStaff.length, alert: true },
          { id: 'CREW', label: 'My crew', icon: Users, count: a.workers.length },
          { id: 'SETTINGS', label: 'Rate & account', icon: Settings2 },
        ]}
      />

      {section === 'JOBS' && (
        <div className="space-y-4">
          <Tabs<JobFilter>
            size="sm"
            value={filter}
            onChange={setFilter}
            tabs={[
              { id: 'STAFF', label: 'Needs workers', count: toStaff.length, alert: true },
              { id: 'PROGRESS', label: 'In progress', count: jobs.filter((o) => jobBucket(o) === 'PROGRESS').length },
              { id: 'DONE', label: 'Completed', count: jobs.filter((o) => jobBucket(o) === 'DONE').length },
              { id: 'ALL', label: 'All', count: jobs.length },
            ]}
          />
          {shown.length === 0 && <Card className="text-sm text-slate-400">{jobs.length ? 'Nothing in this list.' : 'No requests yet. Buyers add workers at checkout.'}</Card>}
          {shown.map((o) => (
            <JobCard key={o.id} order={o} workers={a.workers} busy={busy} onOpenCrew={() => setSection('CREW')} />
          ))}
        </div>
      )}

      {section === 'CREW' && <CrewManager workers={a.workers} busy={busy} />}

      {section === 'SETTINGS' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <RateSettings />
          <AccountSettings showCompany={false} />
        </div>
      )}
    </div>
  );
}

function JobCard({ order: o, workers, busy, onOpenCrew }: { order: Order; workers: Worker[]; busy: Map<string, string>; onOpenCrew: () => void }) {
  const { assignWorkers, markCrewOnSite } = useBuildLinkStore();
  const [chosen, setChosen] = useState<string[]>([]);
  const labor = o.labor!;
  const need = labor.workersRequested;
  const free = workers.filter((w) => !busy.has(w.id));

  const toggle = (id: string) => setChosen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < need ? [...cur, id] : cur));
  const autoPick = () => setChosen(free.slice(0, need).map((w) => w.id));

  return (
    <Card className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-bold text-white">
            {o.orderNumber} &bull; {need} workers
          </div>
          <div className="text-xs text-slate-400">
            {o.siteAddress} &bull; buyer {o.buyerName} {o.buyerPhone}
          </div>
        </div>
        <div className="text-right">
          <div className="font-black text-white">{formatETB(labor.cost)}</div>
          <StatusBadge status={o.status} />
        </div>
      </div>
      <div className="text-[11px] text-slate-400">
        Delivery by {o.supplierName}, truck status {o.status.replace('_', ' ').toLowerCase()}. Price fixed at checkout ({formatETB(labor.dailyRatePerWorker)} per worker); paid after the buyer&apos;s OTP.
      </div>

      {labor.status === 'REQUESTED' && !['RELEASED', 'REFUNDED', 'DISPUTED'].includes(o.status) && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-300">
              Pick {need} workers ({chosen.length} selected, {free.length} free)
            </div>
            <div className="flex gap-2">
              <button onClick={autoPick} disabled={free.length === 0} className="text-[11px] font-bold text-safety-400 hover:underline disabled:opacity-40">
                Auto-pick free workers
              </button>
              {chosen.length > 0 && (
                <button onClick={() => setChosen([])} className="text-[11px] text-slate-400 hover:text-white">
                  Clear
                </button>
              )}
            </div>
          </div>
          {free.length < need && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" /> Only {free.length} of your workers are free. Add more to your crew to staff this job.
              </span>
              <button onClick={onOpenCrew} className="font-bold underline">
                Add workers
              </button>
            </div>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {workers.map((w) => {
              const on = chosen.includes(w.id);
              const job = busy.get(w.id);
              return (
                <button
                  key={w.id}
                  disabled={!!job}
                  onClick={() => toggle(w.id)}
                  className={`rounded-xl border p-2.5 text-left text-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                    on ? 'border-safety-500 bg-safety-500/10 text-white' : 'border-slate-800 bg-charcoal-950 text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    {w.name}
                    {job && <span className="rounded-full bg-slate-800 px-1.5 text-[9px] font-bold text-slate-400">On {job}</span>}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {w.skill} &bull; {w.phone}
                  </div>
                </button>
              );
            })}
          </div>
          <Button disabled={chosen.length !== need} onClick={() => assignWorkers(o.id, chosen)}>
            <span className="flex items-center gap-1.5">
              <Users className="h-4 w-4" /> Assign workers
            </span>
          </Button>
        </div>
      )}
      {labor.status === 'ASSIGNED' && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-300">
            Assigned:{' '}
            {labor.assignedWorkerIds
              .map((id) => workers.find((w) => w.id === id)?.name || 'Former worker')
              .join(', ')}
          </div>
          {!CLOSED.includes(o.status) && (
            <Button onClick={() => markCrewOnSite(o.id)}>
              <span className="flex items-center gap-1.5">
                <HardHat className="h-4 w-4" /> Crew is on site
              </span>
            </Button>
          )}
        </div>
      )}
      {labor.status === 'ON_SITE' && (
        <div className="flex items-center gap-1.5 text-xs text-escrow-300">
          <CheckCircle2 className="h-4 w-4" /> Crew on site. {o.status === 'RELEASED' ? 'Payment released.' : 'Payment releases when the buyer enters the OTP.'}
        </div>
      )}
    </Card>
  );
}

function CrewManager({ workers, busy }: { workers: Worker[]; busy: Map<string, string> }) {
  const { addWorker, updateWorker, removeWorker } = useBuildLinkStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wSkill, setWSkill] = useState(SKILLS[0]);
  const [wError, setWError] = useState('');
  const [added, flashAdded] = useFlash();

  const q = query.trim().toLowerCase();
  const shown = workers.filter((w) => !q || w.name.toLowerCase().includes(q) || w.skill.toLowerCase().includes(q) || w.phone.includes(q));

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="space-y-3 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-bold text-white">
            Crew ({workers.length}) &bull; <span className="text-escrow-400">{workers.length - busy.size} free</span>
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Name, skill or phone" className="w-full sm:w-60" />
        </div>
        {error && (
          <div className="flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-200">
            {error}
            <button onClick={() => setError('')} aria-label="Dismiss">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {shown.length === 0 && <div className="py-4 text-center text-xs text-slate-500">No workers match.</div>}
        {shown.map((w) =>
          editing === w.id ? (
            <WorkerEditor
              key={w.id}
              worker={w}
              onCancel={() => setEditing(null)}
              onSave={(patch) => {
                updateWorker(w.id, patch);
                setEditing(null);
              }}
            />
          ) : (
            <div key={w.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
              <div className="min-w-[160px] flex-1">
                <div className="text-sm font-semibold text-white">{w.name}</div>
                <div className="text-[11px] text-slate-500">
                  {w.skill} &bull; {w.phone}
                </div>
              </div>
              {busy.has(w.id) ? (
                <span className="rounded-full border border-safety-500/30 bg-safety-500/10 px-2 py-0.5 text-[10px] font-bold text-safety-300">On {busy.get(w.id)}</span>
              ) : (
                <span className="rounded-full border border-escrow-500/30 bg-escrow-500/10 px-2 py-0.5 text-[10px] font-bold text-escrow-300">Free</span>
              )}
              <button onClick={() => setEditing(w.id)} className="rounded-lg bg-slate-800 p-2 text-slate-300 hover:text-white" title={`Edit ${w.name}`} aria-label={`Edit ${w.name}`}>
                <Pencil className="h-4 w-4" />
              </button>
              <ConfirmButton
                title={`Remove ${w.name}`}
                confirmLabel="Remove?"
                onConfirm={() => {
                  const r = removeWorker(w.id);
                  setError(r.ok ? '' : r.error || 'Could not remove.');
                }}
              >
                <Trash2 className="h-4 w-4" />
              </ConfirmButton>
            </div>
          )
        )}
      </Card>

      <Card className="h-fit space-y-2">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <UserPlus className="h-4 w-4 text-safety-400" /> Add worker
        </div>
        <Field label="Name" value={wName} onChange={(e) => setWName(e.target.value)} />
        <Field label="Phone" value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="09..." />
        <Select label="Skill" value={wSkill} onChange={(e) => setWSkill(e.target.value)} options={SKILLS.map((s) => ({ value: s, label: s }))} />
        {wError && <div className="text-[11px] text-red-400">{wError}</div>}
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onClick={() => {
              const p = normalizePhone(wPhone);
              if (wName.trim().length < 3 || !p) return setWError('Enter a name and a valid phone.');
              if (workers.some((w) => w.phone === p)) return setWError('A worker with this phone is already in your crew.');
              addWorker({ name: wName.trim(), phone: p, skill: wSkill });
              setWName('');
              setWPhone('');
              setWError('');
              flashAdded();
            }}
          >
            <span className="flex items-center justify-center gap-1.5">
              <UserPlus className="h-4 w-4" /> Add worker
            </span>
          </Button>
          <SavedFlash show={added} />
        </div>
      </Card>
    </div>
  );
}

function WorkerEditor({ worker, onSave, onCancel }: { worker: Worker; onSave: (p: Omit<Worker, 'id'>) => void; onCancel: () => void }) {
  const [name, setName] = useState(worker.name);
  const [phone, setPhone] = useState(worker.phone);
  const [skill, setSkill] = useState(worker.skill);
  const p = normalizePhone(phone);
  const ok = name.trim().length >= 3 && !!p;
  return (
    <div className="space-y-2 rounded-2xl border border-safety-500/50 bg-charcoal-950 p-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} error={p ? undefined : 'Invalid phone'} />
        <Select label="Skill" value={skill} onChange={(e) => setSkill(e.target.value)} options={Array.from(new Set([skill, ...SKILLS])).map((s) => ({ value: s, label: s }))} />
      </div>
      <div className="flex gap-2">
        <Button disabled={!ok} onClick={() => onSave({ name: name.trim(), phone: p!, skill })}>
          Save
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function RateSettings() {
  const { currentUser, updateAgentSettings } = useBuildLinkStore();
  const a = currentUser!.agent!;
  const [rate, setRate] = useState(a.dailyRatePerWorker);
  const [area, setArea] = useState(a.areaLocationId);
  const [saved, flash] = useFlash();
  const dirty = rate !== a.dailyRatePerWorker || area !== a.areaLocationId;
  const valid = rate >= 200 && rate <= 5000;
  return (
    <Card className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-bold text-white">
        <HardHat className="h-4 w-4 text-safety-400" /> Rate and service area
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Daily rate per worker (ETB)"
          type="number"
          min={200}
          value={rate}
          onChange={(e) => setRate(Number(e.target.value))}
          error={valid ? undefined : 'Between 200 and 5,000 ETB'}
        />
        <Select label="Service area" value={area} onChange={(e) => setArea(e.target.value)} options={ADDIS_LOCATIONS.map((l) => ({ value: l.id, label: l.name }))} />
      </div>
      <div className="rounded-2xl border border-slate-800 bg-charcoal-950 p-3">
        <div className="mb-2 text-[11px] font-bold text-slate-400">What a buyer pays for one day</div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[2, 4, 6].map((n) => (
            <div key={n}>
              <div className="text-[10px] text-slate-500">{n} workers</div>
              <div className="text-sm font-black text-white">{formatETB(n * (valid ? rate : a.dailyRatePerWorker))}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Button
          disabled={!dirty || !valid}
          onClick={() => {
            updateAgentSettings({ dailyRatePerWorker: rate, areaLocationId: area });
            flash();
          }}
        >
          Save rate
        </Button>
        <SavedFlash show={saved} />
      </div>
      <div className="text-[11px] text-slate-500">Jobs already paid keep the rate shown at checkout.</div>
    </Card>
  );
}
