import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sparkles, Text } from '@react-three/drei';
import * as THREE from 'three';
import { audioEngine } from '../audio/zeroDelayEngine';
import { BpmAndBeatDetector, DanceState } from '../audio/bpmDetector';
import { ArtistAvatarConfig, resolveArtistAvatar } from './avatarRegistry';
import { VibeTheme } from '../types';

export type Visualizer3DMode = 'ring' | 'tunnel' | 'galaxy' | 'rain';
export type StageEnvironment = 'concert' | 'club' | 'lofi' | 'studio' | 'galaxy';
export type CameraPreset = 'front' | 'cinematic' | 'top';
export type QualityLevel = 'low' | 'med' | 'high';

interface HologramStage3DProps {
  isPlaying: boolean;
  bpm: number;
  artist: string;
  trackTitle: string;
  artworkUrl?: string;
  galleryArtworks?: string[];
  activeLyric: string;
  theme: VibeTheme;
  visualizerMode: Visualizer3DMode;
  stageEnv?: StageEnvironment;
  cameraPreset: CameraPreset;
  quality: QualityLevel;
  danceIntensity: number;
  reducedMotion: boolean;
  onAutoDownscale?: (q: QualityLevel) => void;
}

const CAMERA_POSITIONS: Record<CameraPreset, [number, number, number]> = {
  front: [0, 1.85, 5.1],
  cinematic: [3.2, 2.2, 4.4],
  top: [0, 5.8, 2.1],
};

function CameraRig({ preset }: { preset: CameraPreset }) {
  const { camera } = useThree();
  useEffect(() => {
    const [x, y, z] = CAMERA_POSITIONS[preset];
    camera.position.set(x, y, z);
    camera.lookAt(0, 1.25, 0);
  }, [preset, camera]);
  return null;
}

function FloatingAlbumDisc({
  artworkUrl,
  primaryColor,
  isPlaying,
}: {
  artworkUrl?: string;
  primaryColor: string;
  isPlaying: boolean;
}) {
  const discRef = useRef<THREE.Group>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!artworkUrl) {
      setTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      artworkUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        setTexture(tex);
      },
      undefined,
      () => setTexture(null)
    );
  }, [artworkUrl]);

  useFrame((_, delta) => {
    if (discRef.current) {
      discRef.current.rotation.y += delta * (isPlaying ? 0.55 : 0.15);
    }
  });

  return (
    <group ref={discRef} position={[-2.15, 1.65, -0.9]}>
      <mesh>
        <cylinderGeometry args={[0.58, 0.58, 0.04, 48]} />
        {texture ? (
          <meshBasicMaterial map={texture} />
        ) : (
          <meshStandardMaterial
            color={primaryColor}
            emissive={primaryColor}
            emissiveIntensity={0.6}
            metalness={0.6}
            roughness={0.2}
          />
        )}
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.61, 0.022, 12, 48]} />
        <meshBasicMaterial color={primaryColor} />
      </mesh>
    </group>
  );
}

interface SceneContentProps {
  isPlaying: boolean;
  bpm: number;
  avatar: ArtistAvatarConfig;
  artworkUrl?: string;
  galleryArtworks: string[];
  activeLyric: string;
  visualizerMode: Visualizer3DMode;
  stageEnv: StageEnvironment;
  danceIntensity: number;
  reducedMotion: boolean;
  quality: QualityLevel;
  onFpsSample: (fps: number, state: DanceState, liveBpm: number) => void;
}

const ENV_BG: Record<StageEnvironment, string> = {
  concert: '#04050a',
  club: '#080312',
  lofi: '#120b09',
  studio: '#070a10',
  galaxy: '#02030d',
};

const SceneContent: React.FC<SceneContentProps> = ({
  isPlaying,
  bpm,
  avatar,
  artworkUrl,
  galleryArtworks,
  activeLyric,
  visualizerMode,
  stageEnv,
  danceIntensity,
  reducedMotion,
  quality,
  onFpsSample,
}) => {
  const detectorRef = useRef(new BpmAndBeatDetector());
  const avatarGroupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const upperBodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const twinTailLRef = useRef<THREE.Mesh>(null);
  const twinTailRRef = useRef<THREE.Mesh>(null);
  const barsGroupRef = useRef<THREE.Group>(null);
  const coneRef = useRef<THREE.Mesh>(null);
  const beamLRef = useRef<THREE.Mesh>(null);
  const beamRRef = useRef<THREE.Mesh>(null);

  const phaseRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsTimeRef = useRef(performance.now());
  const latestDanceStateRef = useRef<DanceState>('idle');
  const latestBpmRef = useRef(bpm);

  const primaryColor = useMemo(() => new THREE.Color(avatar.colorTheme), [avatar.colorTheme]);
  const secondaryColor = useMemo(() => new THREE.Color(avatar.secondaryColor), [avatar.secondaryColor]);
  const barCount = quality === 'low' ? 28 : quality === 'med' ? 44 : 64;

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
          float fade = smoothstep(0.0, 0.95, 1.0 - vUv.y) * 0.22;
          float scan = 0.85 + 0.15 * sin(vUv.y * 90.0 - uTime * 5.0);
          gl_FragColor = vec4(uColor, fade * scan);
        }
      `,
    });
  }, [primaryColor]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const rawMetrics = audioEngine.getMetrics();
    // Simulated beat engine for cross-origin official embeds (YouTube/Spotify) where FFT is silent
    const useSim = isPlaying && rawMetrics.energy < 0.015;
    const simPhase = (performance.now() / 1000) * ((bpm || 120) / 60) * Math.PI * 2;
    const simBass = useSim ? 0.35 + 0.45 * Math.pow(Math.max(0, Math.sin(simPhase)), 4) : 0;
    const simTreble = useSim ? 0.25 + 0.3 * Math.abs(Math.cos(simPhase * 2)) : 0;
    const simEnergy = useSim ? 0.35 + 0.25 * Math.abs(Math.sin(simPhase)) : 0;

    const metrics = useSim
      ? {
          ...rawMetrics,
          bass: simBass,
          treble: simTreble,
          energy: simEnergy,
          spectrum: rawMetrics.spectrum.map((_, i) =>
            Math.round(80 + 130 * Math.abs(Math.sin(simPhase + i * 0.35)))
          ) as unknown as Uint8Array,
        }
      : rawMetrics;

    const beatInfo = detectorRef.current.update(metrics.spectrum, isPlaying);

    latestDanceStateRef.current = beatInfo.danceState;
    latestBpmRef.current = isPlaying ? beatInfo.bpm : bpm;

    fpsFramesRef.current += 1;
    const now = performance.now();
    if (now - fpsTimeRef.current >= 1000) {
      const fps = Math.round((fpsFramesRef.current * 1000) / (now - fpsTimeRef.current));
      fpsFramesRef.current = 0;
      fpsTimeRef.current = now;
      onFpsSample(fps, latestDanceStateRef.current, latestBpmRef.current);
    }

    const effectiveBpm = isPlaying ? beatInfo.bpm : 60;
    const speed = (effectiveBpm / 60) * (isPlaying ? 1 : 0.22) * (reducedMotion ? 0.35 : 1);
    phaseRef.current += dt * speed * Math.PI;
    const t = phaseRef.current;

    if (coneRef.current) {
      coneMaterial.uniforms.uTime.value += dt;
    }

    const energy = isPlaying ? metrics.energy : 0.1;
    const bass = isPlaying ? metrics.bass : 0.1;
    const treble = isPlaying ? metrics.treble : 0.08;
    const amp = danceIntensity * (reducedMotion ? 0.3 : 1);

    // Sleek articulated concert dance
    if (avatarGroupRef.current) {
      const bounce = Math.abs(Math.sin(t * 2)) * (0.05 + bass * 0.16) * amp;
      const sway = Math.sin(t) * (0.1 + energy * 0.16) * amp;
      avatarGroupRef.current.position.y = bounce;
      avatarGroupRef.current.position.x = sway;
      avatarGroupRef.current.rotation.y = Math.sin(t * 0.5) * 0.28 * amp;
    }

    if (upperBodyRef.current) {
      upperBodyRef.current.rotation.z = Math.sin(t) * 0.08 * amp;
      upperBodyRef.current.rotation.x = Math.cos(t * 2) * 0.05 * amp;
    }

    if (headRef.current) {
      headRef.current.rotation.x = Math.sin(t * 2) * (0.08 + bass * 0.15) * amp;
      headRef.current.rotation.y = Math.sin(t * 0.7) * 0.15 * amp;
    }

    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.z = 0.25 + Math.sin(t * 1.5) * (0.45 + treble * 0.5) * amp;
      leftArmRef.current.rotation.x = Math.cos(t) * 0.35 * amp;
      rightArmRef.current.rotation.z = -0.25 - Math.cos(t * 1.5) * (0.45 + bass * 0.5) * amp;
      rightArmRef.current.rotation.x = Math.sin(t) * 0.35 * amp;
    }

    if (leftForearmRef.current && rightForearmRef.current) {
      leftForearmRef.current.rotation.x = -0.55 - Math.abs(Math.sin(t * 2)) * 0.45 * amp;
      rightForearmRef.current.rotation.x = -0.55 - Math.abs(Math.cos(t * 2)) * 0.45 * amp;
    }

    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = Math.sin(t * 2) * 0.14 * amp;
      rightLegRef.current.rotation.x = -Math.sin(t * 2) * 0.14 * amp;
    }

    if (twinTailLRef.current && twinTailRRef.current) {
      twinTailLRef.current.rotation.z = 0.22 + Math.sin(t * 2 - 0.5) * 0.24 * amp;
      twinTailRRef.current.rotation.z = -0.22 - Math.sin(t * 2 - 0.5) * 0.24 * amp;
    }

    // Sweeping concert stage beams
    if (beamLRef.current && beamRRef.current) {
      beamLRef.current.rotation.z = -0.35 + Math.sin(t * 0.6) * 0.22;
      beamRRef.current.rotation.z = 0.35 - Math.sin(t * 0.6) * 0.22;
    }

    // 3D Visualizer Bars
    if (barsGroupRef.current) {
      barsGroupRef.current.rotation.y += dt * (visualizerMode === 'galaxy' ? 0.4 : 0.15);
      const children = barsGroupRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const mesh = children[i] as THREE.Mesh;
        const spec = isPlaying
          ? (metrics.spectrum[i % metrics.spectrum.length] || 0) / 255
          : 0.14 + 0.08 * Math.sin(t + i * 0.3);
        const h = 0.14 + spec * 1.8;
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
      <color attach="background" args={[ENV_BG[stageEnv]]} />
      <fog attach="fog" args={[ENV_BG[stageEnv], 7, 20]} />
      <ambientLight intensity={stageEnv === 'lofi' ? 0.7 : 0.55} />
      <pointLight position={[0, 4.2, 2.5]} intensity={2.5} color={stageEnv === 'lofi' ? '#f59e0b' : primaryColor} />
      <pointLight position={[-3, 2.5, -2]} intensity={1.8} color={secondaryColor} />
      <pointLight position={[3, 2.5, -2]} intensity={1.6} color={primaryColor} />

      <CameraRig preset="front" />
      <OrbitControls enableDamping dampingFactor={0.07} minDistance={2.8} maxDistance={9.5} />

      {/* Stage-Specific 3D Architecture */}
      {stageEnv === 'concert' && (
        <mesh position={[0, 1.8, -2.8]}>
          <torusGeometry args={[2.9, 0.045, 12, 64, Math.PI]} />
          <meshStandardMaterial color={avatar.colorTheme} emissive={avatar.colorTheme} emissiveIntensity={1.2} />
        </mesh>
      )}
      {stageEnv === 'club' && (
        <mesh position={[0, 3.2, 0]} rotation={[0.4, 0.4, 0]}>
          <icosahedronGeometry args={[0.35, 1]} />
          <meshStandardMaterial color="#ffffff" emissive={avatar.secondaryColor} emissiveIntensity={1.4} wireframe />
        </mesh>
      )}
      {stageEnv === 'studio' && (
        <>
          <mesh position={[-2.6, 1.1, -1.6]}>
            <boxGeometry args={[0.45, 0.9, 0.45]} />
            <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[2.6, 1.1, -1.6]}>
            <boxGeometry args={[0.45, 0.9, 0.45]} />
            <meshStandardMaterial color="#18181b" metalness={0.5} roughness={0.3} />
          </mesh>
        </>
      )}
      {stageEnv === 'galaxy' && (
        <mesh position={[0, 1.8, -2.5]} rotation={[0.7, 0.3, 0]}>
          <torusGeometry args={[2.6, 0.03, 8, 80]} />
          <meshBasicMaterial color={avatar.secondaryColor} transparent opacity={0.55} />
        </mesh>
      )}

      {/* Floating 3D Album Gallery Arc */}
      {galleryArtworks.slice(0, 4).map((url, idx) => {
        const x = idx < 2 ? -2.4 + idx * 0.75 : 1.65 + (idx - 2) * 0.75;
        const z = -2.0 - (idx % 2) * 0.45;
        return (
          <mesh key={url + idx} position={[x, 2.35 + (idx % 2) * 0.28, z]} rotation={[0, x * -0.18, 0]}>
            <boxGeometry args={[0.55, 0.55, 0.04]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
              emissive={idx % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
              emissiveIntensity={0.55}
              transparent
              opacity={0.75}
            />
          </mesh>
        );
      })}

      {/* Crisp Glass Concert Grid Floor */}
      <gridHelper args={[24, 36, avatar.colorTheme, '#15182c']} position={[0, 0, 0]} />

      {/* Multi-Ring Hologram Projector Pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[1.38, 1.5, 64]} />
        <meshBasicMaterial color={avatar.colorTheme} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[0.92, 0.98, 64]} />
        <meshBasicMaterial color={avatar.secondaryColor} side={THREE.DoubleSide} />
      </mesh>

      {/* Volumetric Hologram Cone */}
      <mesh ref={coneRef} position={[0, 1.55, 0]} material={coneMaterial}>
        <cylinderGeometry args={[0.5, 1.45, 3.1, 48, 1, true]} />
      </mesh>

      {/* Concert Sweeping Spotlights */}
      <mesh ref={beamLRef} position={[-2.2, 2.4, -1.6]}>
        <coneGeometry args={[0.7, 4.5, 24, 1, true]} />
        <meshBasicMaterial
          color={avatar.colorTheme}
          transparent
          opacity={0.07}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={beamRRef} position={[2.2, 2.4, -1.6]}>
        <coneGeometry args={[0.7, 4.5, 24, 1, true]} />
        <meshBasicMaterial
          color={avatar.secondaryColor}
          transparent
          opacity={0.07}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Rotating Album Art Hologram Disc */}
      <FloatingAlbumDisc
        artworkUrl={artworkUrl}
        primaryColor={avatar.colorTheme}
        isPlaying={isPlaying}
      />

      {/* Sleek Articulated 3D Hologram Performer */}
      <group ref={avatarGroupRef} position={[0, 0, 0]}>
        {/* Pelvis / Hip Core */}
        <mesh position={[0, 0.82, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.14, 16]} />
          <meshStandardMaterial
            color={avatar.secondaryColor}
            emissive={avatar.secondaryColor}
            emissiveIntensity={0.8}
          />
        </mesh>

        {/* Left & Right Legs with Foot Glow */}
        <group ref={leftLegRef} position={[-0.14, 0.76, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <cylinderGeometry args={[0.065, 0.048, 0.66, 14]} />
            <meshStandardMaterial
              color={avatar.colorTheme}
              emissive={avatar.colorTheme}
              emissiveIntensity={0.85}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0, -0.68, 0.04]}>
            <boxGeometry args={[0.11, 0.06, 0.18]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        <group ref={rightLegRef} position={[0.14, 0.76, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <cylinderGeometry args={[0.065, 0.048, 0.66, 14]} />
            <meshStandardMaterial
              color={avatar.colorTheme}
              emissive={avatar.colorTheme}
              emissiveIntensity={0.85}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0, -0.68, 0.04]}>
            <boxGeometry args={[0.11, 0.06, 0.18]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        </group>

        {/* Upper Body */}
        <group ref={upperBodyRef} position={[0, 0.9, 0]}>
          {/* Tapered Cyber Torso */}
          <mesh position={[0, 0.26, 0]}>
            <cylinderGeometry args={[0.21, 0.13, 0.5, 18]} />
            <meshStandardMaterial
              color={avatar.secondaryColor}
              emissive={avatar.secondaryColor}
              emissiveIntensity={0.85}
              transparent
              opacity={0.9}
            />
          </mesh>
          {/* Glowing Chest Core */}
          <mesh position={[0, 0.32, 0.17]}>
            <octahedronGeometry args={[0.07, 0]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>

          {/* Left Arm + Forearm + Hand Orb */}
          <group ref={leftArmRef} position={[-0.25, 0.46, 0]}>
            <mesh position={[-0.04, -0.14, 0]}>
              <cylinderGeometry args={[0.05, 0.042, 0.28, 12]} />
              <meshStandardMaterial color={avatar.colorTheme} emissive={avatar.colorTheme} emissiveIntensity={0.95} />
            </mesh>
            <group ref={leftForearmRef} position={[-0.04, -0.28, 0]}>
              <mesh position={[0, -0.13, 0]}>
                <cylinderGeometry args={[0.042, 0.035, 0.26, 12]} />
                <meshStandardMaterial color={avatar.secondaryColor} emissive={avatar.secondaryColor} emissiveIntensity={1} />
              </mesh>
              <mesh position={[0, -0.27, 0]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>

          {/* Right Arm + Forearm + Hand Orb */}
          <group ref={rightArmRef} position={[0.25, 0.46, 0]}>
            <mesh position={[0.04, -0.14, 0]}>
              <cylinderGeometry args={[0.05, 0.042, 0.28, 12]} />
              <meshStandardMaterial color={avatar.colorTheme} emissive={avatar.colorTheme} emissiveIntensity={0.95} />
            </mesh>
            <group ref={rightForearmRef} position={[0.04, -0.28, 0]}>
              <mesh position={[0, -0.13, 0]}>
                <cylinderGeometry args={[0.042, 0.035, 0.26, 12]} />
                <meshStandardMaterial color={avatar.secondaryColor} emissive={avatar.secondaryColor} emissiveIntensity={1} />
              </mesh>
              <mesh position={[0, -0.27, 0]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
            </group>
          </group>

          {/* Head + Sleek Visor + Optional Miku Twin-Tails */}
          <group ref={headRef} position={[0, 0.68, 0]}>
            <mesh>
              <sphereGeometry args={[0.165, 24, 24]} />
              <meshStandardMaterial
                color={avatar.colorTheme}
                emissive={avatar.colorTheme}
                emissiveIntensity={0.9}
                transparent
                opacity={0.94}
              />
            </mesh>
            <mesh position={[0, 0.015, 0.14]}>
              <boxGeometry args={[0.19, 0.048, 0.05]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>

            {avatar.avatarShape === 'miku-twintail' && (
              <>
                <mesh ref={twinTailLRef} position={[-0.22, -0.18, -0.04]}>
                  <coneGeometry args={[0.075, 0.72, 14]} />
                  <meshStandardMaterial color="#39c5bb" emissive="#00f5d4" emissiveIntensity={1.15} />
                </mesh>
                <mesh ref={twinTailRRef} position={[0.22, -0.18, -0.04]}>
                  <coneGeometry args={[0.075, 0.72, 14]} />
                  <meshStandardMaterial color="#39c5bb" emissive="#00f5d4" emissiveIntensity={1.15} />
                </mesh>
              </>
            )}
          </group>
        </group>
      </group>

      {/* 3D Neon Artist Signage */}
      <Text
        position={[0, 2.38, -0.85]}
        fontSize={0.25}
        color={avatar.colorTheme}
        anchorX="center"
        anchorY="middle"
      >
        {avatar.name.toUpperCase()}
      </Text>

      {/* Floating 3D Lyric Line */}
      {activeLyric && (
        <Text
          position={[0, 0.28, 1.65]}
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
              ? 2.55 + (i % 3) * 0.42
              : visualizerMode === 'galaxy'
              ? 1.55 + (i / barCount) * 2.1
              : 1.85;
          const x = Math.cos(angle) * radius;
          const z = Math.sin(angle) * radius;
          return (
            <mesh key={i} position={[x, 0.25, z]}>
              <boxGeometry args={[0.065, 1, 0.065]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
                emissive={i % 2 === 0 ? avatar.colorTheme : avatar.secondaryColor}
                emissiveIntensity={1.15}
              />
            </mesh>
          );
        })}
      </group>

      {!reducedMotion && (
        <Sparkles
          count={quality === 'low' ? 35 : quality === 'med' ? 75 : 130}
          scale={[6.5, 4.2, 6.5]}
          size={2.4}
          speed={isPlaying ? 1.25 : 0.28}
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
  artworkUrl,
  galleryArtworks = [],
  activeLyric,
  theme,
  visualizerMode,
  stageEnv = 'concert',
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
    <div className="relative w-full h-full min-h-[380px] rounded-2xl overflow-hidden border border-white/10 bg-[#04050a] shadow-2xl">
      <Canvas
        dpr={quality === 'low' ? 1 : quality === 'med' ? [1, 1.5] : [1, 2]}
        camera={{ position: CAMERA_POSITIONS[cameraPreset], fov: 46 }}
      >
        <SceneContent
          isPlaying={isPlaying}
          bpm={bpm}
          avatar={avatar}
          artworkUrl={artworkUrl}
          galleryArtworks={galleryArtworks}
          activeLyric={activeLyric}
          visualizerMode={visualizerMode}
          stageEnv={stageEnv}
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

        <span className="px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/10 text-[11px] font-mono text-cyan-300">
          {liveBpm} BPM • {fps} FPS • {quality.toUpperCase()}
        </span>
      </div>

      {/* Bottom Info & Attribution */}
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
