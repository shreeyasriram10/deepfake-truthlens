import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Float } from '@react-three/drei';
import { useRef, Suspense } from 'react';
import * as THREE from 'three';

// A floating holographic wireframe face/skull
function HoloFace() {
  const group = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.4;
      group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.3) * 0.05;
    }
  });

  return (
    <group ref={group}>
      {/* Outer wireframe face shell */}
      <mesh scale={[1, 1.25, 1]}>
        <sphereGeometry args={[1.3, 16, 16]} />
        <meshBasicMaterial color="#00E5FF" wireframe transparent opacity={0.3} />
      </mesh>
      {/* Inner skull core */}
      <mesh scale={[0.95, 1.1, 1]}>
        <sphereGeometry args={[1.1, 12, 12]} />
        <meshBasicMaterial color="#8B5CF6" wireframe transparent opacity={0.15} />
      </mesh>
      {/* Scan ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.5, 0.01, 8, 64]} />
        <meshBasicMaterial color="#38BDF8" transparent opacity={0.6} />
      </mesh>
      {/* Eye sockets */}
      <mesh position={[-0.4, 0.3, 1]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color="#00E5FF" />
      </mesh>
      <mesh position={[0.4, 0.3, 1]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshBasicMaterial color="#00E5FF" />
      </mesh>
    </group>
  );
}

export function HoloFace3D() {
  return (
    <Canvas camera={{ position: [0, 0, 4], fov: 50 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <Suspense fallback={null}>
        <ambientLight intensity={0.7} />
        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
          <HoloFace />
        </Float>
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.8} />
      </Suspense>
    </Canvas>
  );
}
