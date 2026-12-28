import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Points, PointMaterial, Line } from '@react-three/drei';
import { useMemo, useRef, Suspense } from 'react';
import * as THREE from 'three';

// A wireframe globe with network connections and orbiting particles
function NetworkGlobe() {
  const group = useRef<THREE.Group>(null);
  const sphereRef = useRef<THREE.Mesh>(null);

  // Random connection points on sphere
  const connections = useMemo(() => {
    const pts: [number, number, number][][] = [];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const phi1 = Math.acos(1 - 2 * Math.random());
      const theta1 = Math.random() * Math.PI * 2;
      const phi2 = Math.acos(1 - 2 * Math.random());
      const theta2 = Math.random() * Math.PI * 2;
      const r = 1.6;
      pts.push([
        [r * Math.sin(phi1) * Math.cos(theta1), r * Math.cos(phi1), r * Math.sin(phi1) * Math.sin(theta1)],
        [r * Math.sin(phi2) * Math.cos(theta2), r * Math.cos(phi2), r * Math.sin(phi2) * Math.sin(theta2)],
      ]);
    }
    return pts;
  }, []);

  // Particles cloud
  const particlePositions = useMemo(() => {
    const arr = new Float32Array(1200 * 3);
    for (let i = 0; i < 1200; i++) {
      const r = 2.2 + Math.random() * 1.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.cos(phi);
      arr[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    return arr;
  }, []);

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.15;
      group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.2) * 0.1;
    }
  });

  return (
    <group ref={group}>
      {/* Wireframe globe */}
      <mesh ref={sphereRef}>
        <sphereGeometry args={[1.6, 32, 32]} />
        <meshBasicMaterial color="#0B7DB8" wireframe transparent opacity={0.18} />
      </mesh>
      {/* Inner solid glow sphere */}
      <mesh>
        <sphereGeometry args={[1.55, 32, 32]} />
        <meshBasicMaterial color="#F1F5FE" transparent opacity={0.9} />
      </mesh>
      {/* Network connection lines */}
      {connections.map((pair, i) => (
        <Line
          key={i}
          points={pair}
          color="#1F4FD8"
          lineWidth={1}
          transparent
          opacity={0.22}
        />
      ))}
      {/* Orbiting particles */}
      <Points positions={particlePositions} stride={3} frustumCulled={false}>
        <PointMaterial
          transparent
          color="#5B7FD9"
          size={0.03}
          sizeAttenuation
          depthWrite={false}
          opacity={0.7}
        />
      </Points>
    </group>
  );
}

export function HeroGlobe() {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 50 }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, alpha: true }}
    >
      <Suspense fallback={null}>
        <ambientLight intensity={0.5} />
        <NetworkGlobe />
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.6}
          rotateSpeed={0.4}
        />
      </Suspense>
    </Canvas>
  );
}
