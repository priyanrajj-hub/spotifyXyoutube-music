import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';
import { audioEngine } from '../audio/zeroDelayEngine';
import { BpmAndBeatDetector, DanceState } from '../audio/bpmDetector';
import { ArtistAvatarConfig, resolveArtistAvatar } from './avatarRegistry';
import { VibeTheme } from '../types';

export type Visualizer3DMode = 'ring' | 'tunnel' | 'galaxy' | 'rain';
export type CameraPreset = 'front' | 'cinematic' | 'top';
export type QualityLevel = 'low' | 'med' | 'high';

interface HologramStage3DProps {
  isPlaying: boolean;
  bpm: number;
  artist: string;
  trackTitle: string;
  activeLyric: string;
  theme: VibeTheme;
  visualizerMode: Visualizer3DMode;
  cameraPreset: CameraPreset;
  quality: QualityLevel;
  danceIntensity: number;
  reducedMotion: boolean;
  onAutoDownscale?: (q: QualityLevel) => void;
}

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 2.0, 5.4],
  cinematic: [3.6, 2.5, 4.8],
  top: [0, 6.2, 2.2],
};

function CameraRig({ preset }: { preset: CameraPreset }) {
  const { camera } = useThree();
  useEffect(() => {
    const [x, y, z] = CAMERA_POSITIONS[preset];
    camera.position.set(x, y, z);
    camera.lookAt(0, 1.3, 0);
  }, [preset, camera]);
  return null;
}

interface SceneContentProps {
  isPlaying: boolean;
  bpm: number;
  avatar: ArtistAvatarConfig;
  activeLyric: string;
  visualizerMode: Visualizer3DMode;
  danceIntensity: number;
  reducedMotion: boolean;
  quality: QualityLevel;
  onFpsSample: (fps: number, state: DanceState, liveBpm: number) => void;
}

const SceneContent: React.FC<SceneContentProps> = ({
  isPlaying,
  bpm,
  avatar,
  activeLyric,
  visualizerMode,
  danceIntensity,
  reducedMotion,
  quality,
  onFpsSample,
}) => {
  const detectorRef = useRef(new BpmAndBeatDetector());
  const avatarGroupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const twinTailLRef = useRef<THREE.Mesh>(null);
  const twinTailRRef = useRef<THREE.Mesh>(null);
  const barsGroupRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Mesh>(null);

  const phaseRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsTimeRef = useRef(performance.now());
  const latestDanceStateRef = useRef<DanceState>('idle');
  const latestBpmRef = useRef(bpm);

  const primaryColor = useMemo(() => new THREE.Color(avatar.colorTheme), [avatar.colorTheme]);
  const secondaryColor = useMemo(() => new THREE.Color(avatar.secondaryColor), [avatar.secondaryColor]);

  const barCount = quality === 'low' ? 24 : quality === 'med' ? 40 : 64;

  // Holographic Fresnel-style cone shader
  const coneMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: primaryColor },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float fade = smoothstep(0.0, 0.9, 1.0 - vUv.y) * 0.28;
          float scan = 0.8 + 0.2 * sin(vUv.y * 80.0 - uTime * 6.0);
          gl_FragColor = vec4(uColor, fade * scan);
        }
      `,
    });
  }, [primaryColor]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const metrics = audioEngine.getMetrics();
    const beatInfo = detectorRef.current.update(metrics.spectrum, isPlaying);

    latestDanceStateRef.current = beatInfo.danceState;
    latestBpmRef.current = isPlaying ? beatInfo.bpm : bpm;

    // FPS tracking
    fpsFramesRef.current += 1;
    const now = performance.now();
    if (now - fpsTimeRef.current >= 1000) {
      const fps = Math.round((fpsFramesRef.current * 1000) / (now - fpsTimeRef.current));
      fpsFramesRef.current = 0;
      fpsTimeRef.current = now;
      onFpsSample(fps, latestDanceStateRef.current, latestBpmRef.current);
    }

    const effectiveBpm = isPlaying ? beatInfo.bpm : 60;
    const speed = (effectiveBpm / 60) * (isPlaying ? 1 : 0.25) * (reducedMotion ? 0.35 : 1);
    phaseRef.current += dt * speed * Math.PI;
    const t = phaseRef.current;

    if (coneRef.current) {
      coneMaterial.uniforms.uTime.value += dt;
    }

    const energy = isPlaying ? metrics.energy : 0.08;
    const bass = isPlaying ? metrics.bass : 0.08;
    const treble = isPlaying ? metrics.treble : 0.05;
    const amp = danceIntensity * (reducedMotion ? 0.3 : 1);

    // Articulated 3D Avatar Dance Choreography
    if (avatarGroupRef.current) {
      const bounce = Math.abs(Math.sin(t * 2)) * (0.08 + bass * 0.25) * amp;
      const sway = Math.sin(t) * (0.14 + energy * 0.22) * amp;
      avatarGroupRef.current.position.y = bounce;
      avatarGroupRef.current.position.x = sway;
      avatarGroupRef.current.rotation.y = Math.sin(t * 0.5) * 0.32 * amp;
    }

    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2) * (0.1 + bass * 0.2) * amp;
      headRef.current.rotation.z = Math.cos(t) * 0.08 * amp;
    }

    if (torsoRef.current) {
      torsoRef.current.rotation.z = Math.sin(t) * 0.1 * amp;
    }

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.z = 0.35 + Math.sin(t * 1.5) * (0.55 + treble * 0.7) * amp;
      leftArmRef.current.rotation.x = Math.cos(t) * 0.4 * amp;
      rightArmRef.current.rotation.z = -0.35 - Math.cos(t * 1.5) * (0.55 + bass * 0.7) * amp;
      rightArmRef.current.rotation.x = Math.sin(t) * 0.4 * amp;
    }

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(t * 2) * 0.18 * amp;
      rightLegRef.current.rotation.x = -Math.sin(t * 2) * 0.18 * amp;
    }

    // Secondary spring motion for Miku twin-tails
    if (twinTailLRef.current && twinTailRRef.current) {
      twinTailLRef.current.rotation.z = 0.25 + Math.sin(t * 2 - 0.5) * 0.28 * amp;
      twinTailRRef.current.rotation.z = -0.25 - Math.sin(t * 2 - 0.5) * 0.28 * amp;
    }

    // 3D Visualizer Bars (Ring / Tunnel / Galaxy / Rain)
    if (barsGroupRef.current) {
      barsGroupRef.current.rotation.y += dt * (visualizerMode === 'galaxy' ? 0.45 : 0.18);
      const children = barsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const mesh = children[i] as THREE.Mesh;
        const spec = isPlaying
          ? (metrics.spectrum[i % metrics.spectrum.length] || 0) / 255
          : 0.12 + 0.08 * Math.sin(t + i * 0.3);
        const h = 0.15 + spec * 1.9;
        mesh.scale.y = h;
        if (visualizerMode === 'rain') {
          mesh.position.y = 2.6 - ((now * 0.002 + i * 0.2) % 2.6);
        } else {
          mesh.position.y = h / 2;
        }
      }
    }
  });

  return (
    <>
      <color attach="background" args={['#05050b']} />
      <fog attach="fog" args={['#05050b', 6, 18]} />
      <ambientLight intensity={0.45} />
      <pointLight position={[0, 4, 2]} intensity={2.2} color={primaryColor} />
      <pointLight position={[-3, 2, -2]} intensity={1.6} color={secondaryColor} />

      <CameraRig preset="front" />
      <OrbitControls enableDamping dampingFactor={0.07} minDistance={2.8} maxDistance={10} />

      {/* Reflective Cyber Grid Floor */}
      <gridHelper args={[24, 32, avatar.colorTheme, '#17192d']} position={[0, 0, 0]} />

      {/* Circular Hologram Projector Pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.35, 1.5, 64]} />
        <meshBasicMaterial color={avatar.colorTheme} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.9, 0.96, 64]} />
        <meshBasicMaterial color={avatar.secondaryColor} side={THREE.DoubleSide} />
      </mesh>

      {/* Volumetric Hologram Cone */}
      <mesh ref={coneRef} position={[0, 1.6, 0]} material={coneMaterial}>
        <cylinderGeometry args={[0.55, 1.45, 3.2, 48, 1, true]} />
      </mesh>

      {/* Articulated 3D Hologram Performer */}
      <group ref={avatarGroupRef} position={[0, 0, 0]}>
        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.18, 0.45, 0]}>
          <capsuleGeometry args={[0.075, 0.58, 6, 12]} />
          <meshStandardMaterial
            color={avatar.colorTheme}
            emissive={avatar.colorTheme}
            emissiveIntensity={0.85}
            wireframe={avatar.style === 'hologram'}
          />
        </mesh>
        <mesh ref={rightLegRef} position={[0.18, 0.45, 0]}>
          <capsuleGeometry args={[0.075, 0.58, 6, 12]} />
          <meshStandardMaterial
            color={avatar.colorTheme}
            emissive={avatar.colorTheme}
            emissiveIntensity={0.85}
            wireframe={avatar.style === 'hologram'}
          />
        </mesh>

        {/* Torso */}
        <mesh ref={torsoRef} position={[0, 1.12, 0]}>
          <capsuleGeometry args={[0.2, 0.55, 8, 16]} />
          <meshStandardMaterial
            color={avatar.secondaryColor}
            emissive={avatar.secondaryColor}
            emissiveIntensity={0.95}
            transparent
            opacity={0.88}
          />
        </mesh>

        {/* Left & Right Articulated Arms */}
        <group ref={leftArmRef} position={[-0.3, 1.38, 0]}>
          <mesh position={[-0.12, -0.22, 0]}>
            <capsuleGeometry args={[0.06, 0.44, 6, 10]} />
            <meshStandardMaterial
              color={avatar.colorTheme}
              emissive={avatar.colorTheme}
              emissiveIntensity={1}
            />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.3, 1.38, 0]}>
          <mesh position={[0.12, -0.22, 0]}>
            <capsuleGeometry args={[0.06, 0.44, 6, 10]} />
            <meshStandardMaterial
              color={avatar.colorTheme}
              emissive={avatar.colorTheme}
              emissiveIntensity={1}
            />
          </mesh>
        </group>

        {/* Head + Cyber Visor + Optional Miku Twin-Tails */}
        <group ref={headRef} position={[0, 1.72, 0]}>
          <mesh>
            <sphereGeometry args={[0.19, 24, 24]} />
            <meshStandardMaterial
              color={avatar.colorTheme}
              emissive={avatar.colorTheme}
              emissiveIntensity={0.9}
              transparent
              opacity={0.92}
            />
          </mesh>
          {/* Neon Visor */}
          <mesh position={[0, 0.02, 0.16]}>
            <boxGeometry args={[0.22, 0.055, 0.05]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {avatar.avatarShape === 'miku-twintail' && (
            <>
              <mesh ref={twinTailLRef} position={[-0.24, -0.18, -0.05]}>
                <coneGeometry args={[0.08, 0.72, 12]} />
                <meshStandardMaterial
                  color="#39c5bb"
                  emissive="#00f5d4"
                  emissiveIntensity={1.1}
                />
              </mesh>
              <mesh ref={twinTailRRef} position={[0.24, -0.18, -0.05]}>
                <coneGeometry args={[0.08, 0.72, 12]} />
                <meshStandardMaterial
                  color="#39c5bb"
                  emissive="#00f5d4"
                  emissiveIntensity={1.1}
                />
              </mesh>
            </>
          )}
        </group>
      </group>

      {/* 3D Neon Artist Signage */}
      <Text
        position={[0, 2.35, -0.8]}
        fontSize={0.26}
        color={avatar.colorTheme}
        anchorX="center"
        anchorY="middle"
      >
        {avatar.name.toUpperCase()}
      </Text>

      {/* Floating 3D Lyric Line */}
      {activeLyric && (
        <Text
          position={[0, 0.35, 1.65]}
          fontSize={0.14}
          maxWidth={4.2}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
        >
          {activeLyric}
        </Text>
      )}

      {/* 3D FFT Visualizer Bars */}
      <group ref={barsGroupRef}>
        {Array.from({ length: barCount }).map((_, i) => {
          const angle = (i / barCount) * Math.PI * 2;
          const radius =
            visualizerMode === 'tunnel'
              ? 2.6 + (i % 3) * 0.45
              : visualizerMode === 'galaxy'
              ? 1.6 + (i / barCount) * 2.1
              : 1.9;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          return (
            <mesh key={i} position={[x, 0.25, z]}>
              <boxGeometry args={[0.07, 1, 0.07]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
                emissive={i % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
                emissiveIntensity={1.1}
              />
            </mesh>
          );
        })}
      </group>

      {/* Ambient Hologram Sparkles / Concert Confetti */}
      {!reducedMotion && (
        <Sparkles
          count={quality === 'low' ? 30 : quality === 'med' ? 70 : 120}
          scale={[6, 4, 6]}
          size={2.5}
          speed={isPlaying ? 1.2 : 0.3}
          color={avatar.colorTheme}
        />
      )}
    </>
  );
};

export const HologramStage3D: React.FC<HologramStage3DProps> = ({
  isPlaying,
  bpm,
  artist,
  trackTitle,
  activeLyric,
  theme,
  visualizerMode,
  cameraPreset,
  quality,
  danceIntensity,
  reducedMotion,
  onAutoDownscale,
}) => {
  const [fps, setFps] = useState(60);
  const [danceState, setDanceState] = useState<DanceState>('idle');
  const [liveBpm, setLiveBpm] = useState(bpm);

  const avatar = useMemo(() => resolveArtistAvatar(artist, trackTitle), [artist, trackTitle]);

  const handleFpsSample = (measuredFps: number, state: DanceState, estBpm: number) => {
    setFps(measuredFps);
    setDanceState(state);
    setLiveBpm(estBpm);
    if (measuredFps > 0 && measuredFps < 30 && quality !== 'low' && onAutoDownscale) {
      onAutoDownscale(quality === 'high' ? 'med' : 'low');
    }
  };

  return (
    <div className="relative w-full h-full min-h-[380px] rounded-2xl overflow-hidden border border-white/10 bg-[#05050b] shadow-2xl">
      <Canvas
        dpr={quality === 'low' ? 1 : quality === 'med' ? [1, 1.5] : [1, 2]}
        camera={{ position: CAMERA_POSITIONS[cameraPreset], fov: 48 }}
      >
        <SceneContent
          isPlaying={isPlaying}
          bpm={bpm}
          avatar={avatar}
          activeLyric={activeLyric}
          visualizerMode={visualizerMode}
          danceIntensity={danceIntensity}
          reducedMotion={reducedMotion}
          quality={quality}
          onFpsSample={handleFpsSample}
        />
      </Canvas>

      {/* Top HUD */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/65 backdrop-blur-md border border-white/10">
          <span
            className={`w-2 h-2 rounded-full ${isPlaying ? 'animate-ping' : ''}`}
            style={{ backgroundColor: avatar.colorTheme || theme.primary }}
          />
          <span className="text-xs font-bold tracking-wider uppercase text-white">
            3D Hologram • {avatar.name} • {danceState.toUpperCase()}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[11px] font-mono text-cyan-300">
            {liveBpm} BPM • {fps} FPS • {quality.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Bottom Disclaimer & Attribution */}
      <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2 pointer-events-none">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-white/50">Now Projecting</p>
          <h3 className="text-base font-bold text-white drop-shadow">{trackTitle}</h3>
          <p className="text-[11px] text-white/65">{avatar.disclaimer}</p>
        </div>
        <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-black/60 border border-white/10 text-[10px] text-white/65">
          {avatar.license}
        </span>
      </div>
    </div>
  );
};
