'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { ModelKind } from '@/lib/storefront';

function seeded(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function useDisposable<T extends { dispose: () => void }>(factory: () => T, deps: React.DependencyList): T {
  const value = useMemo(factory, deps);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

/* ---------------------------------- Cement --------------------------------- */

interface BagSpec {
  title: string;
  grade: string;
  weight: string;
  local: string;
  bagColor: string;
  accent: string;
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function useBagLabel({ title, grade, weight, local, bagColor, accent }: BagSpec) {
  return useDisposable(
    () =>
      canvasTexture(512, 704, (ctx) => {
        ctx.fillStyle = bagColor;
        ctx.fillRect(0, 0, 512, 704);
        ctx.fillStyle = accent;
        ctx.fillRect(0, 70, 512, 130);
        ctx.fillRect(0, 560, 512, 34);
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 88px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(title, 256, 168);
        ctx.fillStyle = '#0f172a';
        ctx.font = `900 ${grade.length > 7 ? 96 : 120}px system-ui, sans-serif`;
        ctx.fillText(grade, 256, 360);
        ctx.font = '700 44px system-ui, sans-serif';
        ctx.fillText(weight, 256, 440);
        ctx.font = '600 30px system-ui, sans-serif';
        ctx.fillStyle = '#334155';
        ctx.fillText('BUILDLINK VERIFIED', 256, 510);
        ctx.font = '600 26px system-ui, sans-serif';
        ctx.fillText(`${local} · ADDIS ABABA`, 256, 660);
      }),
    [title, grade, weight, local, bagColor, accent]
  );
}

const BAGS: Record<string, BagSpec> = {
  CEMENT_OPC_425: { title: 'CEMENT', grade: 'OPC 42.5', weight: '50 KG NET', local: 'ሲሚንቶ', bagColor: '#ece6da', accent: '#c2410c' },
  CEMENT_PPC_325: { title: 'CEMENT', grade: 'PPC 32.5', weight: '50 KG NET', local: 'ሲሚንቶ', bagColor: '#e8e2d4', accent: '#0f766e' },
  CEMENT_425R: { title: 'CEMENT', grade: '42.5 R', weight: '50 KG NET', local: 'ሲሚንቶ', bagColor: '#e6e4de', accent: '#1d4ed8' },
  WALL_PUTTY: { title: 'PUTTY', grade: 'SKIM', weight: '20 KG NET', local: 'ፑቲ', bagColor: '#f4f4f2', accent: '#7c3aed' },
};

function CementBag({ spec }: { spec: BagSpec }) {
  const { bagColor } = spec;
  const label = useBagLabel(spec);
  return (
    <group>
      <group position={[-0.65, 1.12, 0]} rotation={[0, 0.12, 0]}>
        <RoundedBox args={[1.5, 2.2, 0.62]} radius={0.22} smoothness={6} castShadow receiveShadow>
          <meshStandardMaterial color={bagColor} roughness={0.88} />
        </RoundedBox>
        <mesh position={[0, -0.02, 0.316]}>
          <planeGeometry args={[1.04, 1.43]} />
          <meshStandardMaterial map={label} roughness={0.8} />
        </mesh>
        <mesh position={[0.45, 1.08, 0.12]} rotation={[0.3, 0, 0]} castShadow>
          <boxGeometry args={[0.32, 0.08, 0.2]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
        </mesh>
      </group>
      <group position={[1.35, 0.31, 0.15]} rotation={[0, -0.45, 0]}>
        <RoundedBox args={[1.5, 0.62, 2.2]} radius={0.22} smoothness={6} castShadow receiveShadow>
          <meshStandardMaterial color={bagColor} roughness={0.88} />
        </RoundedBox>
        <mesh position={[0, 0.315, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.04, 1.43]} />
          <meshStandardMaterial map={label} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
}

/* ------------------------------- Sand mound -------------------------------- */

function SandPile({ color, grainColor }: { color: string; grainColor: string }) {
  const geometry = useDisposable(() => {
    const g = new THREE.SphereGeometry(1.75, 128, 64, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const r = Math.hypot(v.x, v.z) / 1.75;
      const ripple =
        Math.sin(v.x * 5.1 + v.z * 2.3) * 0.025 + Math.sin(v.z * 7.7 - v.x * 3.1) * 0.018 + Math.sin((v.x + v.z) * 13) * 0.008;
      const base = 1.15 * Math.pow(1 - Math.pow(Math.min(r, 1), 1.6), 1.6);
      const h = base + ripple * Math.min(1, base * 4);
      pos.setY(i, Math.max(0, h) + 0.008);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  const grains = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = grains.current;
    if (!mesh) return;
    const rand = seeded(7);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let i = 0; i < mesh.count; i++) {
      const a = rand() * Math.PI * 2;
      const r = 1.72 + Math.pow(rand(), 2) * 0.5;
      p.set(Math.cos(a) * r, 0.01, Math.sin(a) * r);
      const k = 0.01 + rand() * 0.018;
      s.set(k, k * 0.6, k);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <instancedMesh ref={grains} args={[undefined, undefined, 140]} castShadow>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color={grainColor} roughness={1} />
      </instancedMesh>
    </group>
  );
}

/* ----------------------------- Aggregate mound ----------------------------- */

function AggregatePile({ size, count }: { size: number; count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const COUNT = count;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rand = seeded(42);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    for (let i = 0; i < COUNT; i++) {
      const r = 1.7 * Math.sqrt(rand());
      const a = rand() * Math.PI * 2;
      const top = 1.15 * Math.pow(1 - Math.pow(r / 1.7, 1.5), 1.3);
      const y = top * Math.pow(rand(), 0.12);
      p.set(Math.cos(a) * r, y + 0.04, Math.sin(a) * r);
      e.set(rand() * 6, rand() * 6, rand() * 6);
      q.setFromEuler(e);
      const k = size * (1 + rand() * 0.9);
      s.set(k * (0.8 + rand() * 0.5), k * (0.6 + rand() * 0.4), k * (0.8 + rand() * 0.5));
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
      const shade = 0.07 + rand() * 0.13;
      mesh.setColorAt(i, c.setRGB(shade, shade * 0.98, shade * 0.95));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [size, COUNT]);

  return (
    <instancedMesh key={COUNT} ref={ref} args={[undefined, undefined, COUNT]} castShadow receiveShadow>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={0.9} flatShading />
    </instancedMesh>
  );
}

/* ------------------------------- Rebar bundle ------------------------------ */

function RebarBundle({ radius }: { radius: number }) {
  const LENGTH = 4.2;
  const bars = useMemo(() => {
    const out: [number, number][] = [[0, 0]];
    const gap = radius * 2.15;
    for (let ring = 1; ring <= 2; ring++) {
      const n = ring * 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        out.push([Math.cos(a) * gap * ring, Math.sin(a) * gap * ring]);
      }
    }
    return out;
  }, [radius]);

  const ribSpacing = 0.085;
  const ribsPerBar = Math.floor(LENGTH / ribSpacing);
  const ribs = useRef<THREE.InstancedMesh>(null);
  const bundleR = radius * 2.15 * 2 + radius;
  const centerY = bundleR + 0.18;

  useLayoutEffect(() => {
    const mesh = ribs.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 - 0.3, 0));
    const s = new THREE.Vector3(1, 1, 1);
    const p = new THREE.Vector3();
    let i = 0;
    for (const [y, z] of bars) {
      for (let k = 0; k < ribsPerBar; k++) {
        p.set(-LENGTH / 2 + 0.06 + k * ribSpacing, y, z);
        m.compose(p, q, s);
        mesh.setMatrixAt(i++, m);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [bars, ribsPerBar]);

  return (
    <group rotation={[0, -0.5, 0]}>
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, 0.09, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.3, 0.18, bundleR * 2 + 0.5]} />
          <meshStandardMaterial color="#7c5a3a" roughness={0.95} />
        </mesh>
      ))}
      <group position={[0, centerY, 0]}>
        {bars.map(([y, z], i) => (
          <mesh key={i} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[radius, radius, LENGTH, 20]} />
            <meshStandardMaterial color="#9a8c84" metalness={0.65} roughness={0.36} />
          </mesh>
        ))}
        <instancedMesh ref={ribs} args={[undefined, undefined, bars.length * ribsPerBar]} castShadow>
          <torusGeometry args={[radius * 0.98, radius * 0.1, 5, 20]} />
          <meshStandardMaterial color="#7d716a" metalness={0.65} roughness={0.42} />
        </instancedMesh>
        {[-0.7, 0.7].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[bundleR + 0.012, 0.018, 8, 48]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.25} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* ------------------------------- Hollow block ------------------------------ */

function useHollowBlockGeometry(depth: number) {
  return useDisposable(() => {
    const L = 0.8;
    const W = depth;
    const H = 0.4;
    const wall = 0.055;
    const shape = new THREE.Shape();
    shape.moveTo(-L / 2, -W / 2);
    shape.lineTo(L / 2, -W / 2);
    shape.lineTo(L / 2, W / 2);
    shape.lineTo(-L / 2, W / 2);
    shape.closePath();
    const cellW = (L - wall * 3) / 2;
    for (const cx of [-(wall / 2 + cellW / 2), wall / 2 + cellW / 2]) {
      const hole = new THREE.Path();
      hole.moveTo(cx - cellW / 2, -W / 2 + wall);
      hole.lineTo(cx - cellW / 2, W / 2 - wall);
      hole.lineTo(cx + cellW / 2, W / 2 - wall);
      hole.lineTo(cx + cellW / 2, -W / 2 + wall);
      hole.closePath();
      shape.holes.push(hole);
    }
    const g = new THREE.ExtrudeGeometry(shape, { depth: H, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, [depth]);
}

function BlockStack({ depth }: { depth: number }) {
  const geometry = useHollowBlockGeometry(depth);
  const S = 1.55;
  const H = 0.4 * S + 0.03;
  const layout: [number, number, number][] = [
    [-0.85, 0, 0],
    [0, 0, 0],
    [0.85, 0, 0],
    [-0.42, 1, 0],
    [0.42, 1, 0],
    [0, 2, 0.04],
  ];
  return (
    <group rotation={[0, 0.25, 0]}>
      {layout.map(([x, layer, rot], i) => (
        <mesh key={i} geometry={geometry} position={[x * S * 0.98, layer * H + 0.01, 0]} rotation={[0, rot, 0]} scale={S} castShadow receiveShadow>
          <meshStandardMaterial color={i % 2 ? '#a3a39e' : '#9a9a94'} roughness={0.96} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------- Timber bearers ---------------------------- */

function Bearers({ xs, depth, height = 0.14 }: { xs: number[]; depth: number; height?: number }) {
  return (
    <>
      {xs.map((x) => (
        <mesh key={x} position={[x, height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, height, depth]} />
          <meshStandardMaterial color="#6b4a2f" roughness={0.95} />
        </mesh>
      ))}
    </>
  );
}

/* ------------------------------- Roof sheets ------------------------------- */

function useCorrugatedGeometry(length: number, width: number) {
  return useDisposable(() => {
    const g = new THREE.PlaneGeometry(length, width, 1, 160);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const waves = 11;
    for (let i = 0; i < pos.count; i++) {
      const z = pos.getZ(i);
      pos.setY(i, Math.sin(((z + width / 2) / width) * Math.PI * 2 * waves) * 0.032);
    }
    g.computeVertexNormals();
    return g;
  }, [length, width]);
}

function RoofSheets({ color, metalness, roughness }: { color: string; metalness: number; roughness: number }) {
  const L = 3.7;
  const W = 1.35;
  const geometry = useCorrugatedGeometry(L, W);
  const sheets = 9;
  return (
    <group rotation={[0, -0.35, 0]}>
      <Bearers xs={[-1.3, 0, 1.3]} depth={W + 0.2} />
      {Array.from({ length: sheets }, (_, i) => (
        <mesh key={i} geometry={geometry} position={[(i % 2) * 0.02, 0.18 + i * 0.05, (i % 3) * 0.008]} castShadow receiveShadow>
          <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------------------------- Timber --------------------------------- */

function useWoodTexture(base: string, grain: string, seed: number) {
  return useDisposable(
    () =>
      canvasTexture(512, 128, (ctx) => {
        const rand = seeded(seed);
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, 512, 128);
        ctx.strokeStyle = grain;
        for (let i = 0; i < 26; i++) {
          ctx.globalAlpha = 0.15 + rand() * 0.35;
          ctx.lineWidth = 0.6 + rand() * 1.8;
          const y = rand() * 128;
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + Math.sin(x / 60 + i) * (2 + rand() * 3));
          ctx.stroke();
        }
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = grain;
        for (let k = 0; k < 2; k++) {
          ctx.beginPath();
          ctx.ellipse(80 + rand() * 360, 20 + rand() * 88, 9, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }),
    [base, grain, seed]
  );
}

function TimberPlanks() {
  const wood = useWoodTexture('#c89a63', '#7a5230', 3);
  const L = 3.8;
  const BW = 0.42;
  const BH = 0.12;
  const layers = 3;
  const perLayer = 4;
  return (
    <group rotation={[0, -0.4, 0]}>
      <Bearers xs={[-1.4, 0, 1.4]} depth={perLayer * (BW + 0.03) + 0.2} height={0.1} />
      {Array.from({ length: layers }, (_, layer) => {
        const y = 0.1 + layer * (BH + 0.05) + BH / 2;
        return (
          <group key={layer}>
            {Array.from({ length: perLayer }, (_, i) => (
              <mesh key={i} position={[(layer % 2) * 0.06, y, (i - (perLayer - 1) / 2) * (BW + 0.03)]} castShadow receiveShadow>
                <boxGeometry args={[L, BH, BW]} />
                <meshStandardMaterial map={wood} color={i % 2 ? '#f2e2cc' : '#ffffff'} roughness={0.85} />
              </mesh>
            ))}
            {layer < layers - 1 &&
              [-1.3, 0, 1.3].map((x) => (
                <mesh key={x} position={[x, y + BH / 2 + 0.025, 0]} castShadow>
                  <boxGeometry args={[0.07, 0.05, perLayer * (BW + 0.03)]} />
                  <meshStandardMaterial color="#8a6440" roughness={0.9} />
                </mesh>
              ))}
          </group>
        );
      })}
    </group>
  );
}

function PlywoodStack() {
  const edge = useDisposable(
    () =>
      canvasTexture(256, 64, (ctx) => {
        for (let i = 0; i < 13; i++) {
          ctx.fillStyle = i % 2 ? '#d9b688' : '#c49a66';
          ctx.fillRect(0, (i / 13) * 64, 256, 64 / 13 + 1);
        }
      }),
    []
  );
  const L = 2.9;
  const W = 1.45;
  const T = 0.055;
  const sheets = 8;
  const face = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a3520', roughness: 0.45 }), []);
  const side = useMemo(() => new THREE.MeshStandardMaterial({ map: edge, roughness: 0.9 }), [edge]);
  useEffect(
    () => () => {
      face.dispose();
      side.dispose();
    },
    [face, side]
  );
  const materials = useMemo(() => [side, side, face, face, side, side], [face, side]);
  return (
    <group rotation={[0, -0.3, 0]}>
      <Bearers xs={[-1.1, 0, 1.1]} depth={W + 0.1} />
      {Array.from({ length: sheets }, (_, i) => (
        <mesh key={i} material={materials} position={[(i % 2) * 0.025, 0.14 + T / 2 + i * (T + 0.004), (i % 3) * 0.01]} castShadow receiveShadow>
          <boxGeometry args={[L, T, W]} />
        </mesh>
      ))}
    </group>
  );
}

function PoleBundle() {
  const L = 4.2;
  const rows = [5, 4, 3, 2];
  const poles = useMemo(() => {
    const rand = seeded(11);
    const out: { y: number; z: number; r: number; tint: number; x: number }[] = [];
    rows.forEach((n, row) => {
      for (let i = 0; i < n; i++) {
        out.push({
          y: 0.11 + row * 0.19,
          z: (i - (n - 1) / 2) * 0.22,
          r: 0.095 + rand() * 0.025,
          tint: rand(),
          x: (rand() - 0.5) * 0.25,
        });
      }
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group rotation={[0, -0.45, 0]}>
      {poles.map((p, i) => (
        <mesh key={i} position={[p.x, p.y, p.z]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[p.r * 0.9, p.r, L, 18]} />
          <meshStandardMaterial attach="material-0" color={new THREE.Color('#7b5c3e').lerp(new THREE.Color('#a68562'), p.tint)} roughness={0.95} />
          <meshStandardMaterial attach="material-1" color="#e2c391" roughness={0.8} />
          <meshStandardMaterial attach="material-2" color="#e2c391" roughness={0.8} />
        </mesh>
      ))}
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.62, 0.015, 6, 40]} />
          <meshStandardMaterial color="#334155" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------------------------------- Pipes ---------------------------------- */

function usePipeGeometry(outer: number, wall: number, length: number) {
  return useDisposable(() => {
    const shape = new THREE.Shape();
    shape.absarc(0, 0, outer, 0, Math.PI * 2, false);
    const hole = new THREE.Path();
    hole.absarc(0, 0, outer - wall, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, curveSegments: 32 });
    g.translate(0, 0, -length / 2);
    g.rotateY(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, [outer, wall, length]);
}

function PipeBundle({ outer, wall, rows, color, stripe }: { outer: number; wall: number; rows: number[]; color: string; stripe?: string }) {
  const L = 3.8;
  const geometry = usePipeGeometry(outer, wall, L);
  const pitch = outer * 2.02;
  const rowH = pitch * Math.sin(Math.PI / 3);
  const pipes: [number, number][] = [];
  rows.forEach((n, row) => {
    for (let i = 0; i < n; i++) pipes.push([outer + 0.12 + row * rowH, (i - (n - 1) / 2) * pitch]);
  });
  const width = rows[0] * pitch;
  return (
    <group rotation={[0, -0.4, 0]}>
      <Bearers xs={[-1.3, 1.3]} depth={width + 0.3} height={0.12} />
      {pipes.map(([y, z], i) => (
        <group key={i} position={[0, y, z]}>
          <mesh geometry={geometry} castShadow receiveShadow>
            <meshStandardMaterial color={color} roughness={0.42} side={THREE.DoubleSide} />
          </mesh>
          {stripe && (
            <mesh position={[0, outer * 0.62, outer * 0.62]} rotation={[Math.PI / 4, 0, 0]}>
              <boxGeometry args={[L * 0.995, outer * 0.12, 0.004]} />
              <meshStandardMaterial color={stripe} roughness={0.5} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/* ---------------------------------- Cable ---------------------------------- */

function useCoilGeometry(inner: number, layers: number, turns: number, height: number, wire: number) {
  return useDisposable(() => {
    const pts: THREE.Vector3[] = [];
    const steps = turns * 48;
    for (let layer = 0; layer < layers; layer++) {
      const r = inner + layer * wire * 2.05;
      const dir = layer % 2 ? -1 : 1;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = t * turns * Math.PI * 2;
        const y = dir > 0 ? t * height : (1 - t) * height;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, pts.length * 2, wire, 6, false);
  }, [inner, layers, turns, height, wire]);
}

function CableCoil({ color, wire }: { color: string; wire: number }) {
  const turns = Math.round(0.5 / (wire * 2.05));
  const coil = useCoilGeometry(0.42, 4, turns, 0.5, wire);
  const label = useDisposable(
    () =>
      canvasTexture(256, 64, (ctx) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 256, 64);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 16, 64);
        ctx.fillStyle = '#0f172a';
        ctx.font = '800 26px system-ui, sans-serif';
        ctx.fillText('CU 100 m', 30, 40);
      }),
    [color]
  );
  const Roll = (
    <group>
      <mesh geometry={coil} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.42 + 8 * wire + 0.012, 0.42 + 8 * wire + 0.012, 0.16, 48, 1, true]} />
        <meshStandardMaterial map={label} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.4, 0.4, 0.52, 32, 1, true]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
  return (
    <group rotation={[0, -0.3, 0]}>
      <group position={[-0.7, 0.01, 0.2]}>{Roll}</group>
      <group position={[1.05, 0.42 + 8 * wire + 0.02, -0.1]} rotation={[Math.PI / 2, 0, 0.2]}>
        <group position={[0, -0.25, 0]}>{Roll}</group>
      </group>
    </group>
  );
}

/* ---------------------------------- Paint ---------------------------------- */

function PaintBucket() {
  const label = useDisposable(
    () =>
      canvasTexture(1024, 256, (ctx) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 0, 1024, 256);
        const grad = ctx.createLinearGradient(0, 0, 1024, 0);
        grad.addColorStop(0, '#0ea5e9');
        grad.addColorStop(0.5, '#f97316');
        grad.addColorStop(1, '#0ea5e9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 46);
        ctx.fillRect(0, 214, 1024, 42);
        ctx.fillStyle = '#0f172a';
        ctx.textAlign = 'center';
        for (const cx of [256, 768]) {
          ctx.font = '900 62px system-ui, sans-serif';
          ctx.fillText('EMULSION', cx, 120);
          ctx.font = '700 34px system-ui, sans-serif';
          ctx.fillText('MATT WHITE · 20 L', cx, 170);
        }
      }),
    []
  );
  const Bucket = ({ open }: { open?: boolean }) => (
    <group>
      <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.75, 0.68, 1.3, 48, 1, true]} />
        <meshStandardMaterial map={label} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[0.68, 0.68, 0.04, 48]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
      {open ? (
        <mesh position={[0, 1.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.73, 48]} />
          <meshStandardMaterial color="#fbfbf8" roughness={0.18} />
        </mesh>
      ) : (
        <mesh position={[0, 1.33, 0]} castShadow>
          <cylinderGeometry args={[0.78, 0.78, 0.08, 48]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
        </mesh>
      )}
      <mesh position={[0, 1.15, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.76, 0.012, 6, 48, Math.PI]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
  return (
    <group rotation={[0, -0.25, 0]}>
      <group position={[-0.55, 0, 0]}>
        <Bucket />
      </group>
      <group position={[1.05, 0, 0.55]} scale={0.78}>
        <Bucket open />
      </group>
    </group>
  );
}

/* ---------------------------------- Tiles ---------------------------------- */

function TileStack({ color, roughness, veins }: { color: string; roughness: number; veins: boolean }) {
  const face = useDisposable(
    () =>
      canvasTexture(256, 256, (ctx) => {
        const rand = seeded(veins ? 5 : 9);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 900; i++) {
          ctx.globalAlpha = 0.06;
          ctx.fillStyle = rand() > 0.5 ? '#ffffff' : '#000000';
          ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
        }
        if (veins) {
          ctx.globalAlpha = 0.28;
          ctx.strokeStyle = '#e5e7eb';
          for (let v = 0; v < 4; v++) {
            ctx.lineWidth = 0.8 + rand() * 1.5;
            ctx.beginPath();
            let x = rand() * 256;
            let y = 0;
            ctx.moveTo(x, y);
            while (y < 256) {
              x += (rand() - 0.5) * 30;
              y += 12 + rand() * 18;
              ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      }),
    [color, veins]
  );
  const S = 1.2;
  const T = 0.04;
  const count = 12;
  const top = useMemo(() => new THREE.MeshStandardMaterial({ map: face, roughness, metalness: veins ? 0.08 : 0 }), [face, roughness, veins]);
  const body = useMemo(() => new THREE.MeshStandardMaterial({ color: veins ? '#9ca3af' : '#c9a27a', roughness: 0.9 }), [veins]);
  useEffect(
    () => () => {
      top.dispose();
      body.dispose();
    },
    [top, body]
  );
  const mats = useMemo(() => [body, body, top, body, body, body], [top, body]);
  return (
    <group rotation={[0, -0.35, 0]}>
      {Array.from({ length: count }, (_, i) => (
        <mesh key={i} material={mats} position={[-0.45 + (i % 2) * 0.008, T / 2 + i * (T + 0.002), (i % 3) * 0.006]} castShadow receiveShadow>
          <boxGeometry args={[S, T, S]} />
        </mesh>
      ))}
      {[0.75, 0.75 - S - 0.02].map((z, i) => (
        <mesh key={i} material={mats} position={[1.1, T / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[S, T, S]} />
        </mesh>
      ))}
      <mesh material={mats} position={[0.19, 0.49, -0.25]} rotation={[0, 0, -0.9]} castShadow receiveShadow>
        <boxGeometry args={[S, T, S]} />
      </mesh>
    </group>
  );
}

/* --------------------------------- Switch ---------------------------------- */

const REBAR_RADIUS: Record<string, number> = { REBAR_8: 0.045, REBAR_10: 0.055, REBAR_12: 0.064, REBAR_16: 0.085, REBAR_20: 0.1 };
const BLOCK_DEPTH: Record<string, number> = { BLOCK_10: 0.1, BLOCK_15: 0.15, BLOCK_20: 0.2 };

export function ProductModel({ kind, materialKey }: { kind: ModelKind; materialKey: string }) {
  switch (kind) {
    case 'CEMENT_BAG':
      return <CementBag spec={BAGS[materialKey] || BAGS.CEMENT_OPC_425} />;
    case 'SAND_PILE':
      return materialKey === 'SAND_FINE' ? <SandPile color="#cfae78" grainColor="#d3b37f" /> : <SandPile color="#b38c55" grainColor="#b48f58" />;
    case 'AGGREGATE_PILE':
      return materialKey === 'AGGREGATE_01' ? <AggregatePile size={0.032} count={3400} /> : <AggregatePile size={0.055} count={1500} />;
    case 'REBAR_BUNDLE':
      return <RebarBundle radius={REBAR_RADIUS[materialKey] || 0.064} />;
    case 'BLOCK_STACK':
      return <BlockStack depth={BLOCK_DEPTH[materialKey] || 0.2} />;
    case 'ROOF_SHEETS':
      if (materialKey === 'ROOF_COLOR') return <RoofSheets color="#9f2d20" metalness={0.35} roughness={0.45} />;
      if (materialKey === 'ROOF_G32') return <RoofSheets color="#b8bec5" metalness={0.75} roughness={0.42} />;
      return <RoofSheets color="#cdd3d9" metalness={0.85} roughness={0.3} />;
    case 'TIMBER_PLANKS':
      return <TimberPlanks />;
    case 'PLYWOOD_STACK':
      return <PlywoodStack />;
    case 'POLE_BUNDLE':
      return <PoleBundle />;
    case 'PIPE_BUNDLE':
      return materialKey === 'PPR_25' ? (
        <PipeBundle outer={0.075} wall={0.014} rows={[7, 6, 5, 4, 3]} color="#f1f5f4" stripe="#16a34a" />
      ) : (
        <PipeBundle outer={0.22} wall={0.018} rows={[4, 3, 2, 1]} color="#e0742b" />
      );
    case 'CABLE_COIL':
      return materialKey === 'CABLE_4' ? <CableCoil color="#1d4ed8" wire={0.034} /> : <CableCoil color="#b91c1c" wire={0.026} />;
    case 'PAINT_BUCKET':
      return <PaintBucket />;
    case 'TILE_STACK':
      return materialKey === 'TILE_PORCELAIN' ? (
        <TileStack color="#7d828a" roughness={0.12} veins />
      ) : (
        <TileStack color="#d8c4a2" roughness={0.7} veins={false} />
      );
  }
}
