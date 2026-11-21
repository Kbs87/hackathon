'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, PerspectiveCamera, View } from '@react-three/drei';
import { ModelKind } from '@/lib/storefront';
import { ProductModel } from '@/components/store/product-models';

/** One WebGL context for every card; each card's <ProductPreview> renders into it through a View. */
export default function PreviewCanvas() {
  return (
    <Canvas
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
      style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 30 }}
    >
      <View.Port />
    </Canvas>
  );
}

function LookAt({ y }: { y: number }) {
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    camera.lookAt(0, y, 0);
  }, [camera, y]);
  return null;
}

function Spinner({ active, children }: { active: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const speed = useRef(0.35);
  useFrame((_, dt) => {
    if (!ref.current) return;
    speed.current = THREE.MathUtils.damp(speed.current, active ? 1.6 : 0.35, 4, dt);
    ref.current.rotation.y += dt * speed.current;
  });
  return <group ref={ref}>{children}</group>;
}

export function ProductPreview({ kind, materialKey, active }: { kind: ModelKind; materialKey: string; active: boolean }) {
  return (
    <View className="absolute inset-0">
      <PerspectiveCamera makeDefault position={[4.3, 3.0, 5.1]} fov={32} />
      <LookAt y={0.7} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 8, 4]} intensity={2.2} />
      <pointLight position={[-4, 2, -3]} intensity={14} color="#f97316" distance={12} />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.5} position={[0, 5, -6]} scale={[12, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[6, 2, 2]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
      </Environment>
      <Spinner active={active}>
        <group scale={kind === 'CEMENT_BAG' ? 0.85 : 1}>
          <ProductModel kind={kind} materialKey={materialKey} />
        </group>
      </Spinner>
    </View>
  );
}
