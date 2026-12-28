import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float, Line } from '@react-three/drei';
import { useMemo, useRef, Suspense } from 'react';
import * as THREE from 'three';

// A rotating wireframe brain-like sphere with neural connections
function NeuralBrain() {
  const group = useRef<THREE.Group>(null);
  const innerRef = useRef<THREE.Mesh>(null);

  const nodePositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    const count = 60;
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - 2 * Math.random());
      const theta = Math.random() * Math.PI * 2;
      const r = 1.4;
      arr.push([
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * Math.sin(theta * 0.5),
        r * Math.sin(phi) * Math.sin(theta),
      ]);
    }
    return arr;
  }, []);

  const connections = useMemo(() => {
    const lines: [THREE.Vector3, THREE.Vector3][] = [];
    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        const a = new THREE.Vector3(...nodePositions[i]);
        const b = new THREE.Vector3(...nodePositions[j]);
        if (a.distanceTo(b) < 0.9) {
          lines.push([a, b]);
        }
      }
    }
    return lines;
  }, [nodePositions]);

  useFrame((state, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.3;
    if (innerRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 1.5) * 0.04;
      innerRef.current.scale.set(s, s, s);
    }
  });

  return (
    <group ref={group}>
      {/* Wireframe brain sphere */}
      <mesh>
        <icosahedronGeometry args={[1.4, 2]} />
        <meshBasicMaterial color="#5B7FD9" wireframe transparent opacity={0.25} />
      </mesh>
      {/* Inner glow core */}
      <mesh ref={innerRef}>
        <sphereGeometry args={[0.7, 24, 24]} />
        <meshBasicMaterial color="#1F4FD8" transparent opacity={0.12} />
      </mesh>
      {/* Neural nodes */}
      {nodePositions.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshBasicMaterial color={i % 2 ? '#1F4FD8' : '#0B7DB8'} />
        </mesh>
      ))}
      {/* Neural connections */}
      {connections.map(([a, b], i) => (
        <Line key={i} points={[a, b]} color="#0B7DB8" lineWidth={1} transparent opacity={0.3} />
      ))}
    </group>
  );
}

export function NeuralBrain3D() {
  return (
    <Canvas camera={{ position: [0, 0, 4], fov: 50 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <Suspense fallback={null}>
        <ambientLight intensity={0.6} />
        <Float speed={2} rotationIntensity={0.4} floatIntensity={0.6}>
          <NeuralBrain />
        </Float>
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={1} />
      </Suspense>
    </Canvas>
  );
}
