import { RouteResult } from './types';
import { ADDIS_LOCATIONS } from './mock-data';

// Simplified Addis Ababa road network between the hubs in ADDIS_LOCATIONS.
// Weights are approximate driving distances in km.
export const ROAD_EDGES: [string, string, number][] = [
  ['loc-piassa', 'loc-merkato', 2.5],
  ['loc-piassa', 'loc-torhailoch', 4.0],
  ['loc-piassa', 'loc-megenagna', 6.5],
  ['loc-piassa', 'loc-bole', 6.8],
  ['loc-merkato', 'loc-torhailoch', 3.5],
  ['loc-torhailoch', 'loc-lebu', 6.0],
  ['loc-torhailoch', 'loc-gotera', 4.8],
  ['loc-lebu', 'loc-gotera', 5.6],
  ['loc-lebu', 'loc-kaliti', 7.5],
  ['loc-gotera', 'loc-bole', 4.5],
  ['loc-gotera', 'loc-kaliti', 8.5],
  ['loc-kaliti', 'loc-akaki', 5.0],
  ['loc-akaki', 'loc-bole', 13.0],
  ['loc-bole', 'loc-megenagna', 4.0],
  ['loc-bole', 'loc-cmc', 7.5],
  ['loc-megenagna', 'loc-cmc', 4.0],
  ['loc-cmc', 'loc-ayat', 4.5],
];

const AVG_SPEED_KMH = 22; // Loaded truck in city traffic
const LOADING_MINUTES = 10;

type Graph = Record<string, { to: string; km: number }[]>;

function buildGraph(): Graph {
  const g: Graph = {};
  ADDIS_LOCATIONS.forEach((l) => (g[l.id] = []));
  ROAD_EDGES.forEach(([a, b, km]) => {
    g[a].push({ to: b, km });
    g[b].push({ to: a, km });
  });
  return g;
}

const GRAPH = buildGraph();

/** Dijkstra's shortest path from the supplier yard to the site. */
export function shortestPath(fromId: string, toId: string): RouteResult {
  if (fromId === toId) {
    return { path: [fromId], distanceKm: 2, etaMinutes: LOADING_MINUTES + 6 };
  }
  const dist: Record<string, number> = {};
  const prev: Record<string, string | null> = {};
  const visited: Record<string, boolean> = {};
  Object.keys(GRAPH).forEach((id) => {
    dist[id] = Infinity;
    prev[id] = null;
  });
  dist[fromId] = 0;

  while (true) {
    let current: string | null = null;
    Object.keys(dist).forEach((id) => {
      if (!visited[id] && dist[id] !== Infinity && (current === null || dist[id] < dist[current])) {
        current = id;
      }
    });
    if (current === null || current === toId) break;
    visited[current] = true;
    GRAPH[current].forEach(({ to, km }) => {
      const alt = dist[current as string] + km;
      if (alt < dist[to]) {
        dist[to] = alt;
        prev[to] = current;
      }
    });
  }

  if (dist[toId] === Infinity) {
    return { path: [fromId, toId], distanceKm: 20, etaMinutes: 70 };
  }

  const path: string[] = [];
  let node: string | null = toId;
  while (node) {
    path.unshift(node);
    node = prev[node];
  }
  const distanceKm = Math.round(dist[toId] * 10) / 10;
  return {
    path,
    distanceKm,
    etaMinutes: Math.round((distanceKm / AVG_SPEED_KMH) * 60 + LOADING_MINUTES),
  };
}

export function deliveryFee(baseFee: number, ratePerKm: number, distanceKm: number): number {
  return Math.round(baseFee + distanceKm * ratePerKm);
}
