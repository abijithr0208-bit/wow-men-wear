import React, { Component, Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Float, useTexture } from '@react-three/drei';
import * as THREE from 'three';

interface GarmentPlaneProps {
  imageUrl: string;
  position: [number, number, number];
  rotationY: number;
  scale?: number;
}

const GarmentPlane: React.FC<GarmentPlaneProps> = ({
  imageUrl,
  position,
  rotationY,
  scale = 1,
}) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const texture = useTexture(imageUrl);
  texture.colorSpace = THREE.SRGBColorSpace;

  const aspect = useMemo(() => {
    const img = texture.image as HTMLImageElement | undefined;
    if (img && img.width && img.height) {
      return img.width / img.height;
    }
    return 1;
  }, [texture]);

  useFrame((state) => {
    if (!meshRef.current) return;
    const t = state.clock.getElapsedTime();
    meshRef.current.rotation.y = rotationY + Math.sin(t * 0.65 + position[0]) * 0.08 + state.pointer.x * 0.16;
    meshRef.current.rotation.x = state.pointer.y * 0.08;
  });

  return (
    <Float speed={1.6} rotationIntensity={0.08} floatIntensity={0.28}>
      <mesh ref={meshRef} position={position} castShadow>
        <planeGeometry args={[2.1 * aspect * scale, 2.1 * scale]} />
        <meshStandardMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          roughness={0.55}
          metalness={0.05}
          side={THREE.DoubleSide}
        />
      </mesh>
    </Float>
  );
};

const StudioRailRig: React.FC<{ images: string[] }> = ({ images }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y = THREE.MathUtils.lerp(
      groupRef.current.rotation.y,
      state.pointer.x * 0.18,
      0.06
    );
  });

  const displayImages = images.slice(0, 3);
  const slots: Array<{ pos: [number, number, number]; rot: number; scale: number }> = [
    { pos: [-1.45, -0.05, -0.45], rot: 0.22, scale: 0.86 },
    { pos: [0, 0.08, 0.25], rot: 0, scale: 1.05 },
    { pos: [1.45, -0.05, -0.45], rot: -0.22, scale: 0.86 },
  ];

  return (
    <group ref={groupRef}>
      {/* Brushed Chrome Studio Bar */}
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 4.6, 24]} />
        <meshStandardMaterial color="#c8c8c6" metalness={0.9} roughness={0.22} />
      </mesh>
      {/* Left & Right Architectural Finials */}
      <mesh position={[-2.32, 1.55, 0]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[2.32, 1.55, 0]}>
        <sphereGeometry args={[0.055, 16, 16]} />
        <meshStandardMaterial color="#18181b" metalness={0.6} roughness={0.3} />
      </mesh>

      {displayImages.map((img, idx) => (
        <GarmentPlane
          key={img}
          imageUrl={img}
          position={slots[idx].pos}
          rotationY={slots[idx].rot}
          scale={slots[idx].scale}
        />
      ))}

      <ContactShadows position={[0, -1.52, 0]} opacity={0.32} scale={7} blur={2.4} far={3} />
      <Environment preset="studio" />
    </group>
  );
};

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export const HeroScene3D: React.FC<{ featuredImages: string[]; onSelectCenter?: () => void }> = ({
  featuredImages,
  onSelectCenter,
}) => {
  const [hovered, setHovered] = useState(false);

  const fallbackUI = (
    <div className="relative flex h-full w-full items-center justify-center">
      <img
        src={featuredImages[0]}
        alt="WOW MEN'S WEAR Featured Streetwear"
        className="max-h-[380px] object-contain drop-shadow-[0_24px_30px_rgba(0,0,0,0.25)]"
      />
    </div>
  );

  return (
    <div
      className="relative h-[420px] sm:h-[490px] w-full cursor-pointer rounded-[28px] bg-gradient-to-b from-[#EFECE6] via-[#F6F4EF] to-[#EAE6DE] border border-stone-200/90 overflow-hidden shadow-luxury"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onSelectCenter}
      title="Move pointer to orbit 3D garments • Click to explore"
    >
      {/* Subtle luxury studio backdrop markings */}
      <div className="pointer-events-none absolute inset-x-6 top-5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.22em] text-ash">
        <span>Studio Capsule 01</span>
        <span>{hovered ? 'Interactive 3D Orbit' : 'Move Cursor to Rotate'}</span>
      </div>

      <WebGLErrorBoundary fallback={fallbackUI}>
        <Suspense fallback={fallbackUI}>
          <Canvas shadows camera={{ position: [0, 0.1, 4.4], fov: 38 }} dpr={[1, 2]}>
            <ambientLight intensity={0.85} />
            <directionalLight position={[4, 6, 5]} intensity={1.1} castShadow />
            <spotLight position={[-4, 5, 3]} intensity={0.6} />
            <StudioRailRig images={featuredImages} />
          </Canvas>
        </Suspense>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute inset-x-6 bottom-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-ash">
        <span>15 Authentic Pieces</span>
        <span>Three.js Live Stage</span>
      </div>
    </div>
  );
};
