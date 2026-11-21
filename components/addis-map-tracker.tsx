'use client';

import React, { useEffect, useState } from 'react';
import { Navigation, Route as RouteIcon, Truck } from 'lucide-react';
import { ADDIS_LOCATIONS, getLocation } from '@/lib/mock-data';
import { ROAD_EDGES } from '@/lib/routing';
import { OrderStatus, RouteResult } from '@/lib/types';

interface AddisMapTrackerProps {
  route?: RouteResult;
  status?: OrderStatus;
  plateNumber?: string;
  siteLocationId?: string;
  onSelectLocation?: (locationId: string) => void;
  title?: string;
  height?: number;
  pinLabel?: string;
}

const MIN_LAT = 8.87;
const MAX_LAT = 9.055;
const MIN_LNG = 38.705;
const MAX_LNG = 38.885;

function project(lat: number, lng: number) {
  return {
    x: ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * 740 + 30,
    y: ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * 420 + 30,
  };
}

function pointAlong(points: { x: number; y: number }[], t: number) {
  if (points.length === 1) return points[0];
  const seg: number[] = [];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const d = Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
    seg.push(d);
    total += d;
  }
  let target = total * Math.max(0, Math.min(1, t));
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i]) {
      const r = seg[i] === 0 ? 0 : target / seg[i];
      return {
        x: points[i].x + (points[i + 1].x - points[i].x) * r,
        y: points[i].y + (points[i + 1].y - points[i].y) * r,
      };
    }
    target -= seg[i];
  }
  return points[points.length - 1];
}

export function AddisMapTracker({
  route,
  status,
  plateNumber,
  siteLocationId,
  onSelectLocation,
  title = 'Shortest delivery route',
  height = 380,
  pinLabel = 'SITE',
}: AddisMapTrackerProps) {
  const [progress, setProgress] = useState(0.1);

  useEffect(() => {
    if (status !== 'IN_TRANSIT') return;
    setProgress(0.08);
    const timer = setInterval(() => {
      setProgress((p) => (p >= 0.92 ? 0.92 : p + 0.01));
    }, 250);
    return () => clearInterval(timer);
  }, [status]);

  const routePoints = (route?.path || []).map((id) => {
    const l = getLocation(id);
    return project(l.lat, l.lng);
  });
  const originId = route?.path[0];
  const destId = route ? route.path[route.path.length - 1] : siteLocationId;

  let truckT: number | null = null;
  if (status === 'PAID_HELD' || status === 'ACCEPTED') truckT = 0;
  else if (status === 'IN_TRANSIT') truckT = progress;
  else if (status) truckT = 1;
  const truckPos = truckT !== null && routePoints.length ? pointAlong(routePoints, truckT) : null;

  const onRoute = (a: string, b: string) => {
    if (!route) return false;
    for (let i = 0; i < route.path.length - 1; i++) {
      const x = route.path[i];
      const y = route.path[i + 1];
      if ((x === a && y === b) || (x === b && y === a)) return true;
    }
    return false;
  };

  return (
    <div className="bg-charcoal-900 border border-slate-800 rounded-3xl overflow-hidden">
      <div className="px-4 py-3 bg-charcoal-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 font-bold text-slate-200">
          <RouteIcon className="w-4 h-4 text-safety-500" />
          {title}
        </div>
        {route && (
          <div className="font-mono text-[11px] text-slate-400">
            Dijkstra: {route.path.map((id) => getLocation(id).name).join(' > ')}
          </div>
        )}
      </div>

      <div className="relative bg-[#0b1120]" style={{ height }}>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b30_1px,transparent_1px),linear-gradient(to_bottom,#1e293b30_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
        <svg className="w-full h-full" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid meet">
          {ROAD_EDGES.map(([a, b, km]) => {
            const la = getLocation(a);
            const lb = getLocation(b);
            const pa = project(la.lat, la.lng);
            const pb = project(lb.lat, lb.lng);
            const active = onRoute(a, b);
            return (
              <g key={`${a}-${b}`}>
                <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke={active ? '#f97316' : '#334155'} strokeWidth={active ? 6 : 3} strokeLinecap="round" opacity={active ? 0.95 : 0.7} />
                <text x={(pa.x + pb.x) / 2} y={(pa.y + pb.y) / 2 - 5} textAnchor="middle" fontSize="9" fill={active ? '#fdba74' : '#475569'} fontFamily="monospace">
                  {km} km
                </text>
              </g>
            );
          })}

          {routePoints.length > 1 && (
            <polyline
              points={routePoints.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#fdba74"
              strokeWidth="2"
              strokeDasharray="8 6"
              className="animate-pulse"
            />
          )}

          {ADDIS_LOCATIONS.map((loc) => {
            const p = project(loc.lat, loc.lng);
            const isOrigin = loc.id === originId;
            const isDest = loc.id === destId;
            return (
              <g
                key={loc.id}
                transform={`translate(${p.x}, ${p.y})`}
                className={onSelectLocation ? 'cursor-pointer' : ''}
                onClick={() => onSelectLocation?.(loc.id)}
              >
                {(isOrigin || isDest) && <circle r="18" fill={isDest ? '#f97316' : '#3b82f6'} opacity="0.2" />}
                <circle r={isOrigin || isDest ? 10 : 6} fill={isDest ? '#ea580c' : isOrigin ? '#2563eb' : '#475569'} stroke="#0f172a" strokeWidth="2.5" />
                <circle r="2.5" fill="#fff" />
                <text y={isOrigin || isDest ? 24 : 18} textAnchor="middle" fontSize={isOrigin || isDest ? 12 : 10} fontWeight={isOrigin || isDest ? 'bold' : 'normal'} fill={isDest ? '#fb923c' : isOrigin ? '#60a5fa' : '#94a3b8'}>
                  {loc.name} {loc.amharicName}
                </text>
                {isOrigin && (
                  <text y={-16} textAnchor="middle" fontSize="9" fill="#60a5fa" fontFamily="monospace">SUPPLIER YARD</text>
                )}
                {isDest && (
                  <text y={-16} textAnchor="middle" fontSize="9" fill="#fb923c" fontFamily="monospace">{pinLabel}</text>
                )}
              </g>
            );
          })}

          {truckPos && (
            <g transform={`translate(${truckPos.x}, ${truckPos.y})`} style={{ transition: 'transform 0.25s linear' }}>
              <circle r="20" fill="#f97316" opacity="0.25" className="animate-ping" />
              <rect x="-16" y="-16" width="32" height="32" rx="10" fill="#ea580c" stroke="#fff" strokeWidth="2" />
              <foreignObject x="-11" y="-11" width="22" height="22">
                <div className="w-full h-full flex items-center justify-center">
                  <Truck className="w-4 h-4 text-white" />
                </div>
              </foreignObject>
              {plateNumber && (
                <g transform="translate(0, -26)">
                  <rect x="-34" y="-11" width="68" height="15" rx="4" fill="#0f172a" stroke="#f97316" />
                  <text y="0" textAnchor="middle" fontSize="8.5" fontWeight="bold" fill="#f97316" fontFamily="monospace">{plateNumber}</text>
                </g>
              )}
            </g>
          )}
        </svg>

        {route && (
          <div className="absolute bottom-3 left-3 right-3 bg-charcoal-950/90 border border-slate-800 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-slate-200 font-semibold">
              <Navigation className="w-4 h-4 text-safety-400" />
              {getLocation(route.path[0]).name} to {getLocation(route.path[route.path.length - 1]).name}
            </div>
            <div className="font-mono text-slate-300">
              {route.distanceKm} km &bull; about {route.etaMinutes} min
            </div>
          </div>
        )}
        {!route && onSelectLocation && (
          <div className="absolute bottom-3 left-3 bg-charcoal-950/90 border border-slate-800 rounded-xl px-3 py-2 text-[11px] text-slate-400">
            Tap a location to choose it
          </div>
        )}
      </div>
    </div>
  );
}
