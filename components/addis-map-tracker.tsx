'use client';

import React, { useState } from 'react';
import { 
  MapPin, 
  Navigation, 
  Truck, 
  Building2, 
  Warehouse, 
  ShieldCheck, 
  Maximize2, 
  Layers, 
  Compass,
  Radio,
  Clock,
  Gauge
} from 'lucide-react';
import { ADDIS_LOCATIONS, MOCK_TRUCKS } from '@/lib/mock-data';
import { ActiveOrder, AddisLocation } from '@/lib/types';
import { formatETB } from '@/lib/utils';

interface AddisMapTrackerProps {
  order?: ActiveOrder;
  selectedLocation?: AddisLocation;
  onSelectLocation?: (loc: AddisLocation) => void;
  interactive?: boolean;
}

export function AddisMapTracker({
  order,
  selectedLocation,
  onSelectLocation,
  interactive = true,
}: AddisMapTrackerProps) {
  const [selectedHub, setSelectedHub] = useState<AddisLocation | null>(null);
  const [mapMode, setMapMode] = useState<'RADAR' | 'SATELLITE' | 'ROUTE'>('ROUTE');

  // SVG coordinate transformation for Addis Ababa bounding box
  // Lat: ~8.85 (South Akaki) to ~9.06 (North Piassa)
  // Lng: ~38.70 (West Tor Hailoch) to ~38.88 (East Ayat)
  const minLat = 8.87;
  const maxLat = 9.06;
  const minLng = 38.70;
  const maxLng = 38.89;

  const projectToSvg = (lat: number, lng: number) => {
    const x = ((lng - minLng) / (maxLng - minLng)) * 760 + 20;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 460 + 20;
    return { x: Math.max(20, Math.min(780, x)), y: Math.max(20, Math.min(480, y)) };
  };

  // Gotera Depot Coordinates (Default Supplier/Depot Origin)
  const originCoord = projectToSvg(8.9892, 38.7521); // Gotera
  
  // Destination Coordinates
  const destLat = order?.deliveryLat || selectedLocation?.lat || 9.0054;
  const destLng = order?.deliveryLng || selectedLocation?.lng || 38.7836;
  const destCoord = projectToSvg(destLat, destLng);

  // Calculate animated midpoint truck position based on status
  const getTruckPosition = () => {
    if (!order || order.status === 'DEPOSIT_PENDING' || order.status === 'ORDER_LOCKED') {
      return originCoord;
    }
    if (order.status === 'IN_TRANSIT') {
      return {
        x: originCoord.x + (destCoord.x - originCoord.x) * 0.62,
        y: originCoord.y + (destCoord.y - originCoord.y) * 0.62,
      };
    }
    return destCoord;
  };

  const truckPos = getTruckPosition();

  return (
    <div className="bg-charcoal-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl relative flex flex-col">
      
      {/* Top Map Toolbar */}
      <div className="p-4 bg-charcoal-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 font-bold text-slate-200">
            <Radio className="w-4 h-4 text-safety-500 animate-pulse" />
            <span>Addis Ababa Logistics Telemetry</span>
          </div>
          <span className="text-slate-600 hidden sm:inline">|</span>
          <span className="text-slate-400 font-mono text-[11px] hidden sm:inline">
            Virtual Tara Radar &bull; High-Precision Fleet Track
          </span>
        </div>

        <div className="flex items-center gap-2">
          {order?.status === 'IN_TRANSIT' && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 font-mono text-[11px]">
              <Gauge className="w-3.5 h-3.5" />
              <span>Speed: 28 km/h &bull; ETA: ~14 mins</span>
            </div>
          )}

          <div className="flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
            <button
              onClick={() => setMapMode('ROUTE')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                mapMode === 'ROUTE' ? 'bg-safety-500 text-charcoal-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Route View
            </button>
            <button
              onClick={() => setMapMode('RADAR')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                mapMode === 'RADAR' ? 'bg-safety-500 text-charcoal-950 font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              Virtual Tara Hubs
            </button>
          </div>
        </div>
      </div>

      {/* SVG Canvas Map Area */}
      <div className="relative w-full h-[360px] sm:h-[420px] bg-[#0b1120] overflow-hidden select-none">
        
        {/* Subtle Grid & Compass Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none"></div>

        {/* Ring Radars around Addis Ababa center */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full border border-slate-800/40 pointer-events-none"></div>
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full border border-slate-800/60 pointer-events-none"></div>

        <svg className="w-full h-full" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid meet">
          
          {/* Major Addis Arterial Road Network */}
          <g stroke="#1e293b" strokeWidth="3" fill="none" opacity="0.8">
            {/* Ring Road */}
            <path d="M 220 180 Q 400 90 620 160 T 680 340 Q 520 440 280 400 Z" strokeDasharray="6 4" stroke="#334155" />
            {/* Debre Zeit Road (Gotera to Kaliti) */}
            <line x1="330" y1="280" x2="350" y2="430" stroke="#334155" strokeWidth="4" />
            {/* Bole Road / Airport Corridor */}
            <line x1="330" y1="280" x2="480" y2="240" stroke="#334155" strokeWidth="3.5" />
            {/* Megenagna to CMC / Ayat Expressway */}
            <line x1="520" y1="200" x2="720" y2="150" stroke="#334155" strokeWidth="3.5" />
          </g>

          {/* Active Order Route Path */}
          {(order || selectedLocation) && (
            <g>
              {/* Pulsing route line */}
              <line
                x1={originCoord.x}
                y1={originCoord.y}
                x2={destCoord.x}
                y2={destCoord.y}
                stroke="#f97316"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
                opacity="0.85"
                className="animate-pulse"
              />
              <line
                x1={originCoord.x}
                y1={originCoord.y}
                x2={destCoord.x}
                y2={destCoord.y}
                stroke="#fdba74"
                strokeWidth="1.5"
                opacity="0.9"
              />
            </g>
          )}

          {/* Addis Ababa Sub-Cities & Freight Tara Hub Pins */}
          {ADDIS_LOCATIONS.map((loc) => {
            const coord = projectToSvg(loc.lat, loc.lng);
            const isSelected = selectedLocation?.id === loc.id;
            const isOrigin = loc.id === 'loc-gotera';
            const isDest = (order && order.deliverySubCity.toLowerCase().includes(loc.name.toLowerCase().split(' ')[0])) || isSelected;

            return (
              <g
                key={loc.id}
                transform={`translate(${coord.x}, ${coord.y})`}
                className="cursor-pointer group"
                onClick={() => {
                  if (interactive && onSelectLocation) {
                    onSelectLocation(loc);
                  }
                  setSelectedHub(loc);
                }}
              >
                {/* Ping pulse for active sites or origin */}
                {(isOrigin || isDest) && (
                  <circle
                    r="18"
                    fill={isDest ? '#f97316' : '#3b82f6'}
                    opacity="0.2"
                    className="animate-ping"
                  />
                )}

                {/* Outer Marker */}
                <circle
                  r={isDest ? "12" : isOrigin ? "10" : "7"}
                  fill={isDest ? "#ea580c" : isOrigin ? "#2563eb" : loc.type === 'FREIGHT_TARA' ? '#f59e0b' : '#334155'}
                  stroke="#0f172a"
                  strokeWidth="2.5"
                  className="group-hover:scale-125 transition-transform"
                />

                {/* Center dot */}
                <circle
                  r="3"
                  fill="#ffffff"
                />

                {/* Subcity Label */}
                <text
                  x="0"
                  y={isDest || isOrigin ? "22" : "18"}
                  textAnchor="middle"
                  fill={isDest ? "#fb923c" : isOrigin ? "#60a5fa" : "#94a3b8"}
                  fontSize={isDest || isOrigin ? "11" : "9.5"}
                  fontWeight={isDest || isOrigin ? "bold" : "normal"}
                  fontFamily="sans-serif"
                  className="pointer-events-none drop-shadow"
                >
                  {loc.name.split(' ')[0]} ({loc.amharicName})
                </text>

                {loc.type === 'FREIGHT_TARA' && (
                  <text
                    x="0"
                    y="31"
                    textAnchor="middle"
                    fill="#eab308"
                    fontSize="7.5"
                    fontFamily="monospace"
                    className="pointer-events-none opacity-80"
                  >
                    [ታራ TARA]
                  </text>
                )}
              </g>
            );
          })}

          {/* Animated Isuzu Truck Marker on Route */}
          {order && (
            <g
              transform={`translate(${truckPos.x}, ${truckPos.y})`}
              className="transition-all duration-1000 ease-in-out"
            >
              {/* Radar pulse around truck */}
              <circle r="22" fill="#f97316" opacity="0.25" className="animate-ping" />
              
              {/* Truck Badge Container */}
              <rect
                x="-20"
                y="-20"
                width="40"
                height="40"
                rx="12"
                fill="#ea580c"
                stroke="#ffffff"
                strokeWidth="2"
                className="shadow-xl"
              />
              
              {/* Truck Icon in SVG */}
              <foreignObject x="-14" y="-14" width="28" height="28">
                <div className="w-full h-full flex items-center justify-center text-charcoal-950 font-black">
                  <Truck className="w-5 h-5 text-white" />
                </div>
              </foreignObject>

              {/* Truck Plate Tag */}
              <g transform="translate(0, -26)">
                <rect
                  x="-35"
                  y="-12"
                  width="70"
                  height="16"
                  rx="4"
                  fill="#0f172a"
                  stroke="#f97316"
                  strokeWidth="1"
                />
                <text
                  x="0"
                  y="0"
                  textAnchor="middle"
                  fill="#f97316"
                  fontSize="8"
                  fontWeight="bold"
                  fontFamily="monospace"
                >
                  {order.truck?.plateNumber || 'ISUZU FSR'}
                </text>
              </g>
            </g>
          )}

        </svg>

        {/* Floating Quick Info Card at Bottom */}
        <div className="absolute bottom-3 left-3 right-3 bg-charcoal-950/90 backdrop-blur border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs z-10 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-slate-800 text-safety-400">
              <Navigation className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-white flex items-center gap-2">
                <span>Dispatch Corridor: Gotera Depot</span>
                <span className="text-slate-500">&rarr;</span>
                <span className="text-safety-400">
                  {order?.deliverySiteAddress || selectedLocation?.name || 'Bole Bulbula Site'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Calculated Distance: {order?.distanceKm || 8.4} km &bull; Isuzu Freight Tara matching active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 font-mono">
            <div className="text-right">
              <div className="text-[10px] text-slate-400 uppercase">Estimated Freight</div>
              <div className="font-extrabold text-safety-400 text-sm">
                {order ? formatETB(order.breakdown.freightCost) : '2,976.00 ETB'}
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
