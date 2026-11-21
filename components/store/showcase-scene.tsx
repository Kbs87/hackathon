'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import { Hotspot, ModelKind } from '@/lib/storefront';
import { ProductModel } from './product-models';

const MODEL_SCALE: Record<ModelKind, number> = {
  CEMENT_BAG: 0.82,
  SAND_PILE: 1,
  AGGREGATE_PILE: 1,
  REBAR_BUNDLE: 0.95,
  BLOCK_STACK: 0.92,
  ROOF_SHEETS: 0.95,
  TIMBER_PLANKS: 0.92,
  PLYWOOD_STACK: 1,
  POLE_BUNDLE: 0.92,
  PIPE_BUNDLE: 0.92,
  CABLE_COIL: 1.05,
  PAINT_BUCKET: 0.95,
  TILE_STACK: 1,
};

function Reveal({ children, scale }: { children: React.ReactNode; scale: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    const s = THREE.MathUtils.damp(g.scale.x, scale, 6, dt);
    g.scale.setScalar(s);
    g.rotation.y = THREE.MathUtils.damp(g.rotation.y, 0, 4, dt);
  });
  return (
    <group ref={ref} scale={0.001} rotation={[0, -1.4, 0]}>
      {children}
    </group>
  );
}

function ResponsiveCamera() {
  const { camera, size } = useThree();
  useEffect(() => {
    const distance = size.width / size.height < 1.1 ? 10 : 7.9;
    camera.position.setLength(distance);
  }, [camera, size.width, size.height]);
  return null;
}

function Turntable({ glow }: { glow: string }) {
  const ring = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (ring.current) ring.current.emissiveIntensity = 1.6 + Math.sin(clock.elapsedTime * 2) * 0.5;
  });
  return (
    <group>
      <mesh position={[0, -0.06, 0]} receiveShadow>
        <cylinderGeometry args={[2.55, 2.65, 0.12, 96]} />
        <meshStandardMaterial color="#111827" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.52, 0.018, 12, 160]} />
        <meshStandardMaterial ref={ring} color={glow} emissive={glow} emissiveIntensity={1.6} toneMapped={false} />
      </mesh>
    </group>
  );
}

function HotspotPin({ spot, index }: { spot: Hotspot; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Html position={spot.position} center zIndexRange={[20, 0]}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="group relative flex items-center"
        style={{ animationDelay: `${index * 120}ms` }}
      >
        <span className="relative flex h-5 w-5 items-center justify-center">
          <span className="absolute inline-flex h-full w-full rounded-full bg-safety-400/60 animate-ping-slow" />
          <span className="relative h-3 w-3 rounded-full border-2 border-white bg-safety-500 shadow-lg" />
        </span>
        <span
          className={`pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 whitespace-nowrap rounded-xl border border-white/10 bg-charcoal-950/90 px-3 py-1.5 text-left shadow-2xl backdrop-blur transition-all duration-200 ${
            open ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-1'
          }`}
        >
          <span className="block text-[11px] font-black text-white">{spot.label}</span>
          <span className="block text-[10px] text-slate-400">{spot.detail}</span>
        </span>
      </button>
    </Html>
  );
}

export interface ShowcaseSceneProps {
  kind: ModelKind;
  materialKey: string;
  hotspots: Hotspot[];
  showHotspots: boolean;
  autoRotate: boolean;
  glow: string;
  onInteract?: () => void;
}

export default function ShowcaseScene({ kind, materialKey, hotspots, showHotspots, autoRotate, glow, onInteract }: ShowcaseSceneProps) {
  const scale = MODEL_SCALE[kind];
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
      camera={{ position: [4.6, 3.1, 5.6], fov: 34 }}
      fallback={<div className="flex h-full items-center justify-center text-sm text-slate-400">3D needs WebGL. Product details are still on the left.</div>}
    >
      <ResponsiveCamera />
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[5, 8, 4]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-4, 2.5, -3]} intensity={18} color={glow} distance={12} />

      <Environment resolution={256}>
        <Lightformer form="rect" intensity={2.5} position={[0, 5, -6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-6, 2, 1]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} color="#ffedd5" />
        <Lightformer form="ring" intensity={3} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={3} />
      </Environment>

      <Suspense fallback={null}>
        <group position={[0, -0.4, 0]}>
          <Turntable glow={glow} />
          <Reveal key={materialKey} scale={scale}>
            <ProductModel kind={kind} materialKey={materialKey} />
            {showHotspots && hotspots.map((h, i) => <HotspotPin key={h.label} spot={h} index={i} />)}
          </Reveal>
          <ContactShadows position={[0, 0.005, 0]} opacity={0.55} scale={7} blur={2.6} far={3} resolution={512} />
        </group>
      </Suspense>

      <OrbitControls
        makeDefault
        target={[0, 0.55, 0]}
        enablePan={false}
        minDistance={4.5}
        maxDistance={11}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2.08}
        autoRotate={autoRotate}
        autoRotateSpeed={0.9}
        enableDamping
        onStart={onInteract}
      />
    </Canvas>
  );
}
