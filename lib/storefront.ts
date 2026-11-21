import { CartItem, Material, SupplierListing, UserAccount } from './types';

export type ModelKind =
  | 'CEMENT_BAG'
  | 'SAND_PILE'
  | 'AGGREGATE_PILE'
  | 'REBAR_BUNDLE'
  | 'BLOCK_STACK'
  | 'ROOF_SHEETS'
  | 'TIMBER_PLANKS'
  | 'PLYWOOD_STACK'
  | 'POLE_BUNDLE'
  | 'PIPE_BUNDLE'
  | 'CABLE_COIL'
  | 'PAINT_BUCKET'
  | 'TILE_STACK';

export type Vec3 = [number, number, number];

export interface Hotspot {
  position: Vec3;
  label: string;
  detail: string;
}

export interface ShowcaseCollection {
  id: string;
  title: string;
  amharic: string;
  kind: ModelKind;
  tagline: string;
  /** Material keys shown as variant chips, first one is the default */
  materialKeys: string[];
  variantLabel: Record<string, string>;
  hotspots: Hotspot[];
  /** Per-variant overrides when a collection mixes different product shapes */
  kinds?: Record<string, ModelKind>;
  hotspotsByKey?: Record<string, Hotspot[]>;
  /** Quantity stepper increment in the material's unit */
  step: number;
  glow: string;
}

export const COLLECTIONS: ShowcaseCollection[] = [
  {
    id: 'cement',
    title: 'Cement',
    amharic: 'ሲሚንቶ',
    kind: 'CEMENT_BAG',
    tagline: 'Factory-sealed 50 kg bags, straight from verified depots. No re-bagged or expired stock.',
    materialKeys: ['CEMENT_OPC_425', 'CEMENT_PPC_325', 'CEMENT_425R'],
    variantLabel: { CEMENT_OPC_425: 'OPC 42.5', CEMENT_PPC_325: 'PPC 32.5', CEMENT_425R: '42.5R rapid' },
    hotspots: [
      { position: [-0.3, 2.3, 0.2], label: 'Sealed valve', detail: 'Tamper-evident factory seal' },
      { position: [-0.65, 1.0, 0.42], label: 'Grade print', detail: 'Strength class on every bag' },
      { position: [1.5, 0.7, 0.4], label: '50 kg net', detail: 'Weighed at the depot gate' },
    ],
    step: 10,
    glow: '#f97316',
  },
  {
    id: 'sand',
    title: 'River sand',
    amharic: 'አሸዋ',
    kind: 'SAND_PILE',
    tagline: 'Screened coarse sand with silt under 3%. Measured per cubic meter on the truck bed.',
    materialKeys: ['SAND_RIVER', 'SAND_FINE'],
    variantLabel: { SAND_RIVER: 'Coarse', SAND_FINE: 'Fine plaster' },
    hotspots: [
      { position: [0, 1.0, 0], label: 'Screened', detail: 'Stones and roots removed' },
      { position: [1.2, 0.35, 0.7], label: 'Silt < 3%', detail: 'Clean for plaster and concrete' },
    ],
    step: 1,
    glow: '#fbbf24',
  },
  {
    id: 'aggregate',
    title: 'Aggregate',
    amharic: 'ገረጋንቲ',
    kind: 'AGGREGATE_PILE',
    tagline: 'Washed basalt 02 aggregate, 19 to 25 mm. The backbone of every slab and column.',
    materialKeys: ['AGGREGATE_02', 'AGGREGATE_01'],
    variantLabel: { AGGREGATE_02: '02 (19-25 mm)', AGGREGATE_01: '01 (5-12 mm)' },
    hotspots: [
      { position: [0, 1.05, 0], label: 'Basalt', detail: 'Hard, angular crushed stone' },
      { position: [-1.1, 0.35, 0.8], label: 'Washed', detail: 'No dust coating, better bond' },
    ],
    step: 1,
    glow: '#94a3b8',
  },
  {
    id: 'steel',
    title: 'Rebar',
    amharic: 'ብረት',
    kind: 'REBAR_BUNDLE',
    tagline: 'Grade 60 deformed bars in 12 m lengths. Weighed per kg, so you pay for real steel.',
    materialKeys: ['REBAR_12', 'REBAR_16', 'REBAR_8', 'REBAR_10', 'REBAR_20'],
    variantLabel: { REBAR_8: '8 mm', REBAR_10: '10 mm', REBAR_12: '12 mm', REBAR_16: '16 mm', REBAR_20: '20 mm' },
    hotspots: [
      { position: [1.4, 0.95, 0.77], label: 'Deformed ribs', detail: 'Grips concrete under load' },
      { position: [0.61, 1.0, 0.34], label: 'Bundle tie', detail: 'Counted bars, no short lengths' },
      { position: [-1.84, 0.52, -1.0], label: 'Grade 60', detail: 'Mill certificate on request' },
    ],
    step: 100,
    glow: '#38bdf8',
  },
  {
    id: 'blocks',
    title: 'Hollow blocks',
    amharic: 'ብሎኬት',
    kind: 'BLOCK_STACK',
    tagline: 'Vibrated hollow blocks above 5 MPa. Delivered on pallets, counted at your gate.',
    materialKeys: ['BLOCK_20', 'BLOCK_15', 'BLOCK_10'],
    variantLabel: { BLOCK_20: '20 cm', BLOCK_15: '15 cm', BLOCK_10: '10 cm' },
    hotspots: [
      { position: [0, 1.98, 0], label: 'Two cells', detail: 'Lighter walls, room for rebar' },
      { position: [-1.05, 0.25, 0.45], label: '> 5 MPa', detail: 'Load tested at the yard' },
    ],
    step: 50,
    glow: '#a3a3a3',
  },
  {
    id: 'roofing',
    title: 'Roof sheets',
    amharic: 'ቆርቆሮ',
    kind: 'ROOF_SHEETS',
    tagline: 'Galvanized and pre-painted corrugated sheets, 3 m long. Gauge stamped on every sheet.',
    materialKeys: ['ROOF_G28', 'ROOF_G32', 'ROOF_COLOR'],
    variantLabel: { ROOF_G28: 'G-28', ROOF_G32: 'G-32', ROOF_COLOR: 'Pre-painted' },
    hotspots: [
      { position: [0.3, 0.72, 0.1], label: 'Corrugated profile', detail: 'Sheds heavy kiremt rain' },
      { position: [1.85, 0.42, 0.55], label: 'Gauge stamp', detail: 'Thickness checked with a micrometer' },
      { position: [-1.3, 0.12, 0.7], label: 'Dry stacked', detail: 'Kept off the ground, no rust spots' },
    ],
    step: 10,
    glow: '#60a5fa',
  },
  {
    id: 'timber',
    title: 'Timber & formwork',
    amharic: 'እንጨት',
    kind: 'TIMBER_PLANKS',
    tagline: 'Formwork timber, film-faced plywood and eucalyptus props for slabs, beams and scaffolding.',
    materialKeys: ['TIMBER_PLANK', 'PLYWOOD_18', 'EUCALYPTUS_POLE'],
    variantLabel: { TIMBER_PLANK: 'Planks 5x20', PLYWOOD_18: 'Plywood 18 mm', EUCALYPTUS_POLE: 'Eucalyptus pole' },
    kinds: { PLYWOOD_18: 'PLYWOOD_STACK', EUCALYPTUS_POLE: 'POLE_BUNDLE' },
    hotspots: [
      { position: [0.2, 0.62, 0.1], label: 'Straight grain', detail: 'No twist, reusable formwork' },
      { position: [1.95, 0.32, 0.55], label: 'Kiln dried', detail: 'Moisture under 18%' },
    ],
    hotspotsByKey: {
      PLYWOOD_18: [
        { position: [0, 0.66, 0], label: 'Film face', detail: 'Smooth concrete finish, 8+ pours' },
        { position: [1.5, 0.38, 0.6], label: '13 plies', detail: 'Cross-laminated, no voids' },
      ],
      EUCALYPTUS_POLE: [
        { position: [0, 0.82, 0], label: 'Straight 6 m', detail: 'Selected for props and scaffolding' },
        { position: [2.12, 0.3, 0.2], label: 'Sealed ends', detail: 'Slows cracking and termites' },
      ],
    },
    step: 10,
    glow: '#d97706',
  },
  {
    id: 'plumbing',
    title: 'Pipes',
    amharic: 'ቱቦ',
    kind: 'PIPE_BUNDLE',
    tagline: 'Standard-class PVC drainage and PPR hot and cold water pipe, cut to full lengths.',
    materialKeys: ['PVC_110', 'PPR_25'],
    variantLabel: { PVC_110: 'PVC 110 mm', PPR_25: 'PPR 25 mm' },
    hotspots: [
      { position: [1.92, 0.45, 0.3], label: 'Wall thickness', detail: 'Class B, no ovality' },
      { position: [0, 1.78, 0], label: 'Printed spec', detail: 'Size and class every metre' },
    ],
    hotspotsByKey: {
      PPR_25: [
        { position: [1.92, 0.25, 0.2], label: 'PN20', detail: 'Rated for hot water at 20 bar' },
        { position: [0, 0.86, 0], label: 'Fusion weld', detail: 'Leak-free joints, no glue' },
      ],
    },
    step: 5,
    glow: '#fb923c',
  },
  {
    id: 'electrical',
    title: 'Cable',
    amharic: 'ገመድ',
    kind: 'CABLE_COIL',
    tagline: 'Pure copper single-core wire in sealed 100 m rolls. Correct size for every circuit.',
    materialKeys: ['CABLE_2_5', 'CABLE_4'],
    variantLabel: { CABLE_2_5: '2.5 mm²', CABLE_4: '4 mm²' },
    hotspots: [
      { position: [-0.7, 0.62, 0.5], label: 'Pure copper', detail: 'Full cross-section, not CCA' },
      { position: [1.05, 1.35, 0], label: '100 m roll', detail: 'Measured, sealed in shrink wrap' },
    ],
    step: 1,
    glow: '#ef4444',
  },
  {
    id: 'finishing',
    title: 'Paint & putty',
    amharic: 'ቀለም',
    kind: 'PAINT_BUCKET',
    tagline: 'Interior emulsion and skim-coat putty for a smooth, finished wall.',
    materialKeys: ['PAINT_EMULSION', 'WALL_PUTTY'],
    variantLabel: { PAINT_EMULSION: 'Emulsion 20 L', WALL_PUTTY: 'Putty 20 kg' },
    kinds: { WALL_PUTTY: 'CEMENT_BAG' },
    hotspots: [
      { position: [-0.55, 1.5, 0], label: 'Sealed lid', detail: 'Factory fresh, batch dated' },
      { position: [-0.55, 0.7, 0.8], label: '20 litres', detail: 'About 100 m² per coat' },
      { position: [1.05, 1.08, 0.55], label: 'Matt white', detail: 'Low odour, washable' },
    ],
    hotspotsByKey: {
      WALL_PUTTY: [
        { position: [-0.3, 2.3, 0.2], label: 'Sealed valve', detail: 'Moisture-proof bag' },
        { position: [-0.65, 1.0, 0.42], label: 'White cement', detail: 'Smooth skim coat before paint' },
      ],
    },
    step: 5,
    glow: '#e2e8f0',
  },
  {
    id: 'tiles',
    title: 'Tiles',
    amharic: 'ሴራሚክ',
    kind: 'TILE_STACK',
    tagline: '60 x 60 cm floor tiles from one batch, so shade and size match across every room.',
    materialKeys: ['TILE_CERAMIC', 'TILE_PORCELAIN'],
    variantLabel: { TILE_CERAMIC: 'Ceramic', TILE_PORCELAIN: 'Porcelain' },
    hotspots: [
      { position: [-0.45, 0.6, 0], label: '60 x 60 cm', detail: '4 tiles per square metre' },
      { position: [1.1, 0.1, 0.75], label: 'Same batch', detail: 'One shade code per order' },
    ],
    step: 10,
    glow: '#c4b5a0',
  },
];

export function kindOf(collection: ShowcaseCollection, materialKey: string): ModelKind {
  return collection.kinds?.[materialKey] ?? collection.kind;
}

export function hotspotsOf(collection: ShowcaseCollection, materialKey: string): Hotspot[] {
  return collection.hotspotsByKey?.[materialKey] ?? collection.hotspots;
}

export interface Offer {
  bestPrice: number;
  supplierCount: number;
  totalStock: number;
  minOrderQty: number;
}

export function offerFor(materialKey: string, listings: SupplierListing[], users: UserAccount[]): Offer | null {
  const verified = new Set(users.filter((u) => u.role === 'SUPPLIER' && u.verificationStatus === 'VERIFIED' && !u.suspended).map((u) => u.id));
  const live = listings.filter((l) => l.materialKey === materialKey && verified.has(l.supplierId) && l.inStockQty > 0);
  if (!live.length) return null;
  return {
    bestPrice: Math.min(...live.map((l) => l.pricePerUnit)),
    supplierCount: new Set(live.map((l) => l.supplierId)).size,
    totalStock: live.reduce((s, l) => s + l.inStockQty, 0),
    minOrderQty: Math.min(...live.map((l) => l.minOrderQty)),
  };
}

export function savingsPct(material: Material, offer: Offer | null): number {
  if (!offer || material.delalaAvgPrice <= offer.bestPrice) return 0;
  return Math.round(((material.delalaAvgPrice - offer.bestPrice) / material.delalaAvgPrice) * 100);
}

export function cartQty(cart: CartItem[], materialKey: string): number {
  return cart.find((c) => c.materialKey === materialKey)?.quantity || 0;
}
