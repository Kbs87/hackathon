// Material quantity estimator. The language model (or the regex fallback) only extracts
// the job dimensions; every quantity below is computed here with fixed formulas.

export type JobType = 'BLOCK_WALL' | 'ROOM' | 'SLAB' | 'PLASTER';

export interface EstimateJob {
  jobType: JobType;
  lengthM: number;
  widthM?: number;       // Rooms and slabs
  heightM?: number;      // Walls, rooms, plaster
  thicknessCm?: number;  // Slab thickness
  blockSizeCm?: 15 | 20;
  openingsM2?: number;   // Doors and windows to subtract
  quantity?: number;     // How many identical walls/rooms/slabs
}

export interface EstimateLine {
  materialKey: string;
  quantity: number;
  basis: string;
}

export interface EstimateResult {
  job: EstimateJob;
  summary: string;
  lines: EstimateLine[];
  assumptions: string[];
}

const WASTE = 1.05;
const BLOCKS_PER_M2 = 12.5;          // 40 x 20 cm face including joints
const BAG_KG = 50;

const r1 = (n: number) => Math.round(n * 10) / 10;

export function sanitizeJob(raw: any): EstimateJob | null {
  if (!raw || typeof raw !== 'object') return null;
  const types: JobType[] = ['BLOCK_WALL', 'ROOM', 'SLAB', 'PLASTER'];
  const jobType = types.indexOf(raw.jobType) !== -1 ? (raw.jobType as JobType) : null;
  const num = (v: any) => (typeof v === 'number' ? v : parseFloat(v));
  const lengthM = num(raw.lengthM);
  if (!jobType || !(lengthM > 0) || lengthM > 500) return null;
  const job: EstimateJob = { jobType, lengthM };
  if (num(raw.widthM) > 0) job.widthM = num(raw.widthM);
  if (num(raw.heightM) > 0) job.heightM = num(raw.heightM);
  if (num(raw.thicknessCm) > 0) job.thicknessCm = num(raw.thicknessCm);
  if (num(raw.blockSizeCm) === 15 || num(raw.blockSizeCm) === 20) job.blockSizeCm = num(raw.blockSizeCm) as 15 | 20;
  if (num(raw.openingsM2) > 0) job.openingsM2 = num(raw.openingsM2);
  if (num(raw.quantity) >= 1 && num(raw.quantity) <= 100) job.quantity = Math.round(num(raw.quantity));
  return job;
}

function masonry(areaM2: number, block: 15 | 20, assumptions: string[]): EstimateLine[] {
  const blocks = Math.ceil(areaM2 * BLOCKS_PER_M2 * WASTE);
  const mortarM3 = areaM2 * (block === 20 ? 0.025 : 0.02);
  const cementBags = Math.ceil((mortarM3 * 350 * WASTE) / BAG_KG);
  const sandM3 = Math.max(1, Math.ceil(mortarM3 * 1.15 * WASTE * 10) / 10);
  assumptions.push(`${BLOCKS_PER_M2} blocks per m², 1:4 cement-sand mortar, 5% wastage`);
  return [
    { materialKey: block === 20 ? 'BLOCK_20' : 'BLOCK_15', quantity: blocks, basis: `${r1(areaM2)} m² of wall × ${BLOCKS_PER_M2} blocks/m²` },
    { materialKey: 'CEMENT_PPC_325', quantity: cementBags, basis: `${r1(mortarM3)} m³ mortar × 350 kg cement/m³` },
    { materialKey: 'SAND_RIVER', quantity: Math.ceil(sandM3), basis: `${r1(mortarM3)} m³ mortar × 1.15 dry volume` },
  ];
}

export function estimateMaterials(job: EstimateJob): EstimateResult {
  const assumptions: string[] = [];
  const count = job.quantity || 1;
  const block = job.blockSizeCm || 20;
  let lines: EstimateLine[] = [];
  let summary = '';

  if (job.jobType === 'BLOCK_WALL' || job.jobType === 'ROOM') {
    const h = job.heightM || 3;
    if (!job.heightM) assumptions.push('Height not given, assumed 3 m');
    let gross: number;
    if (job.jobType === 'ROOM') {
      const w = job.widthM || job.lengthM;
      if (!job.widthM) assumptions.push('Width not given, assumed a square room');
      gross = 2 * (job.lengthM + w) * h;
      summary = `${count} room(s) ${job.lengthM} m × ${w} m, ${h} m high, ${block} cm blocks`;
    } else {
      gross = job.lengthM * h;
      summary = `${count} wall(s) ${job.lengthM} m long, ${h} m high, ${block} cm blocks`;
    }
    const openings = job.openingsM2 || 0;
    if (openings) assumptions.push(`Subtracted ${openings} m² of doors and windows`);
    const area = Math.max(0, gross - openings) * count;
    lines = masonry(area, block, assumptions);
  } else if (job.jobType === 'SLAB') {
    const w = job.widthM || job.lengthM;
    const t = job.thicknessCm || 15;
    if (!job.thicknessCm) assumptions.push('Thickness not given, assumed 15 cm');
    if (!job.widthM) assumptions.push('Width not given, assumed square');
    const vol = job.lengthM * w * (t / 100) * count;
    assumptions.push('C25 concrete about 1:1.5:3, 7 bags cement per m³, rebar about 80 kg per m³, 5% wastage');
    summary = `${count} slab(s) ${job.lengthM} m × ${w} m, ${t} cm thick (${r1(vol)} m³ concrete)`;
    lines = [
      { materialKey: 'CEMENT_OPC_425', quantity: Math.ceil(vol * 7 * WASTE), basis: `${r1(vol)} m³ × 7 bags/m³` },
      { materialKey: 'SAND_RIVER', quantity: Math.ceil(vol * 0.45 * WASTE), basis: `${r1(vol)} m³ × 0.45 m³ sand` },
      { materialKey: 'AGGREGATE_02', quantity: Math.ceil(vol * 0.9 * WASTE), basis: `${r1(vol)} m³ × 0.9 m³ aggregate` },
      { materialKey: 'REBAR_12', quantity: Math.ceil(vol * 80 * WASTE), basis: `${r1(vol)} m³ × 80 kg/m³` },
    ];
  } else {
    const h = job.heightM || 3;
    if (!job.heightM) assumptions.push('Height not given, assumed 3 m');
    const area = Math.max(0, job.lengthM * h - (job.openingsM2 || 0)) * count;
    assumptions.push('15 mm plaster, 1:4 mix, about 5.5 kg cement and 0.02 m³ sand per m²');
    summary = `Plaster ${r1(area)} m² of wall`;
    lines = [
      { materialKey: 'CEMENT_PPC_325', quantity: Math.ceil((area * 5.5 * WASTE) / BAG_KG), basis: `${r1(area)} m² × 5.5 kg/m²` },
      { materialKey: 'SAND_RIVER', quantity: Math.max(1, Math.ceil(area * 0.02 * WASTE)), basis: `${r1(area)} m² × 0.02 m³/m²` },
    ];
  }

  return { job, summary, lines: lines.filter((l) => l.quantity > 0), assumptions };
}

/** Offline parser for English and Amharic descriptions, used when Gemini is unavailable. */
export function parseJobFallback(text: string): EstimateJob | null {
  const t = (text || '').toLowerCase();
  let jobType: JobType = 'BLOCK_WALL';
  if (/(slab|floor|ሶሌታ|ወለል|ኮንክሪት|concrete)/.test(t)) jobType = 'SLAB';
  else if (/(plaster|ልስን|ፕላስተር|render)/.test(t)) jobType = 'PLASTER';
  else if (/(room|ክፍል|house|ቤት)/.test(t)) jobType = 'ROOM';

  let blockSizeCm: 15 | 20 | undefined;
  const blockMatch = t.match(/(15|20)\s*(cm|ሳ\.?\s*ሜ|ሴ\.?\s*ሜ)?\s*(block|ብሎኬት)/) || t.match(/(block|ብሎኬት)[^\d]{0,12}(15|20)/);
  if (blockMatch) blockSizeCm = Number(blockMatch[1] === 'block' || blockMatch[1] === 'ብሎኬት' ? blockMatch[2] : blockMatch[1]) as 15 | 20;

  let thicknessCm: number | undefined;
  const thick = t.match(/(\d+(?:\.\d+)?)\s*(cm|ሳ\.?\s*ሜ)\s*(thick|ውፍረት)?/);
  if (jobType === 'SLAB' && thick) thicknessCm = parseFloat(thick[1]);

  let quantity: number | undefined;
  const qty = t.match(/(\d+)\s*(rooms|walls|slabs|ክፍሎች|ግድግዳዎች)/);
  if (qty) quantity = parseInt(qty[1], 10);

  // Dimensions in metres: numbers not followed by cm and not used as block size or count
  const cleaned = t
    .replace(/(\d+(?:\.\d+)?)\s*(cm|ሳ\.?\s*ሜ|ሴ\.?\s*ሜ)/g, ' ')
    .replace(/(ባለ\s*)?(15|20)\s*(block|ብሎኬት)/g, ' ')
    .replace(/(block|ብሎኬት)[^\d]{0,12}(15|20)/g, ' ')
    .replace(/(\d+)\s*(rooms|walls|slabs|ክፍሎች|ግድግዳዎች)/g, ' ');
  const nums = (cleaned.match(/\d+(?:\.\d+)?/g) || []).map(parseFloat).filter((n) => n > 0 && n < 500);
  if (!nums.length) return null;

  const unit = '\\s*(?:m|meters?|metres?|ሜትር|ሜ)?\\s*';
  const heightMatch =
    cleaned.match(new RegExp(`(\\d+(?:\\.\\d+)?)${unit}(high|height|tall|ቁመት|ከፍታ)`)) ||
    cleaned.match(/(high|height|ቁመት|ከፍታ)\D{0,6}(\d+(?:\.\d+)?)/);
  let heightM: number | undefined;
  if (heightMatch) heightM = parseFloat(/\d/.test(heightMatch[1]) ? heightMatch[1] : heightMatch[2]);

  const dims = heightM !== undefined ? nums.filter((n, i) => !(n === heightM && i === nums.lastIndexOf(heightM!))) : nums;
  const job: EstimateJob = { jobType, lengthM: dims[0] || nums[0] };
  if (jobType === 'ROOM' || jobType === 'SLAB') {
    if (dims[1]) job.widthM = dims[1];
    if (jobType === 'ROOM') job.heightM = heightM || dims[2];
  } else {
    job.heightM = heightM || dims[1];
  }
  if (blockSizeCm) job.blockSizeCm = blockSizeCm;
  if (thicknessCm) job.thicknessCm = thicknessCm;
  if (quantity) job.quantity = quantity;
  return sanitizeJob(job);
}

export const GEMINI_EXTRACTION_PROMPT = `You extract construction job dimensions for a material estimator in Addis Ababa.
The user writes in English or Amharic. Return ONLY JSON with this shape:
{"jobType":"BLOCK_WALL"|"ROOM"|"SLAB"|"PLASTER","lengthM":number,"widthM":number|null,"heightM":number|null,"thicknessCm":number|null,"blockSizeCm":15|20|null,"openingsM2":number|null,"quantity":number|null}
Rules: convert all lengths to metres except thicknessCm and blockSizeCm. "ብሎኬት" means block, "ግድግዳ" wall, "ክፍል" room, "ሶሌታ" or "ወለል" slab, "ልስን" plaster, "ቁመት" height.
Do not compute quantities. If something is missing, use null.`;
