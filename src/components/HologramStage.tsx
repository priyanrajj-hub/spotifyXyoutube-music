import React, { useEffect, useRef } from 'react';
import { audioEngine } from '../audio/zeroDelayEngine';
import { HologramMode, VibeTheme } from '../types';

interface HologramStageProps {
  isPlaying: boolean;
  bpm: number;
  mode: HologramMode;
  theme: VibeTheme;
  isPrismCycle: boolean;
  trackTitle: string;
  artist: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 245;
  const b = parseInt(clean.substring(4, 6), 16) || 212;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const HologramStage: React.FC<HologramStageProps> = ({
  isPlaying,
  bpm,
  mode,
  theme,
  isPrismCycle,
  trackTitle,
  artist,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const phaseRef = useRef(0);
  const pulseRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const spawnParticles = (cx: number, cy: number, count: number, speed: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.4 + Math.random() * 0.9) * speed;
        particlesRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag - 0.8,
          life: 0,
          maxLife: 45 + Math.random() * 40,
          size: 1.5 + Math.random() * 2.5,
        });
      }
      if (particlesRef.current.length > 140) {
        particlesRef.current.splice(0, particlesRef.current.length - 140);
      }
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const cx = w / 2;
      const cy = h * 0.48;

      const metrics = audioEngine.getMetrics();
      const beatRate = (bpm || 120) / 60;
      const speedMult = isPlaying ? 1 + metrics.energy * 1.1 : 0.25;
      phaseRef.current += dt * beatRate * Math.PI * speedMult;

      if (metrics.beat && isPlaying) {
        pulseRef.current = 1;
        spawnParticles(cx, cy + 40, 10, 3.2);
      } else {
        pulseRef.current *= 0.9;
      }

      const t = phaseRef.current;
      const bass = isPlaying ? metrics.bass : 0.12 + Math.sin(now * 0.002) * 0.04;
      const mid = isPlaying ? metrics.mid : 0.1;
      const treble = isPlaying ? metrics.treble : 0.08;
      const pulse = pulseRef.current;

      // Dynamic colors (supports RGB Prism Cycle!)
      let primary = theme.primary;
      let secondary = theme.secondary;
      let accent = theme.accent;
      if (isPrismCycle) {
        const hue1 = Math.floor((now * 0.05) % 360);
        const hue2 = (hue1 + 120) % 360;
        const hue3 = (hue1 + 240) % 360;
        primary = `hsl(${hue1}, 95%, 60%)`;
        secondary = `hsl(${hue2}, 95%, 60%)`;
        accent = `hsl(${hue3}, 95%, 60%)`;
      }

      const pGlow = isPrismCycle ? primary : hexToRgba(primary, 0.55);
      const sGlow = isPrismCycle ? secondary : hexToRgba(secondary, 0.55);

      // Clear with slight trail
      ctx.fillStyle = 'rgba(6, 6, 12, 0.34)';
      ctx.fillRect(0, 0, w, h);

      // Background radial RGB aura
      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.55);
      bgGrad.addColorStop(0, isPrismCycle ? 'rgba(0, 245, 212, 0.14)' : hexToRgba(theme.primary, 0.14 + bass * 0.18));
      bgGrad.addColorStop(0.5, isPrismCycle ? 'rgba(255, 0, 128, 0.08)' : hexToRgba(theme.secondary, 0.08 + mid * 0.1));
      bgGrad.addColorStop(1, 'rgba(6, 6, 12, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 3D Perspective Hologram Floor Grid
      const floorY = h * 0.78;
      ctx.save();
      ctx.strokeStyle = isPrismCycle ? 'rgba(0, 255, 200, 0.18)' : hexToRgba(theme.primary, 0.16 + bass * 0.2);
      ctx.lineWidth = 1;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 24, floorY);
        ctx.lineTo(cx + i * 95, h);
        ctx.stroke();
      }
      for (let r = 0; r < 6; r++) {
        const y = floorY + Math.pow(r / 5, 1.5) * (h - floorY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();

      // Hologram Projector Pedestal Ring + Circular Spectrum
      const ringRadius = Math.min(w, h) * 0.18 + pulse * 10;
      ctx.save();
      ctx.translate(cx, floorY + 8);
      ctx.scale(1, 0.32);

      // Outer glowing ring
      ctx.beginPath();
      ctx.arc(0, 0, ringRadius, 0, Math.PI * 2);
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.5 + pulse * 2;
      ctx.shadowColor = pGlow;
      ctx.shadowBlur = 18;
      ctx.stroke();

      // Circular audio bars on projector
      const barCount = 48;
      for (let i = 0; i < barCount; i++) {
        const angle = (i / barCount) * Math.PI * 2 + now * 0.0008;
        const specVal = isPlaying ? (metrics.spectrum[i % metrics.spectrum.length] || 0) / 255 : 0.12 + 0.08 * Math.sin(t + i);
        const barLen = 10 + specVal * 46;
        const x1 = Math.cos(angle) * (ringRadius + 6);
        const y1 = Math.sin(angle) * (ringRadius + 6);
        const x2 = Math.cos(angle) * (ringRadius + 6 + barLen);
        const y2 = Math.sin(angle) * (ringRadius + 6 + barLen);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = i % 2 === 0 ? primary : secondary;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();

      // Vertical Hologram Cone Light
      const coneGrad = ctx.createLinearGradient(cx, floorY, cx, cy - 130);
      coneGrad.addColorStop(0, isPrismCycle ? 'rgba(0, 245, 212, 0.18)' : hexToRgba(theme.primary, 0.18));
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(cx - ringRadius * 0.85, floorY);
      ctx.lineTo(cx + ringRadius * 0.85, floorY);
      ctx.lineTo(cx + ringRadius * 0.3, cy - 130);
      ctx.lineTo(cx - ringRadius * 0.3, cy - 130);
      ctx.closePath();
      ctx.fill();

      // === HOLOGRAM MODES ===
      if (mode === 'dancer') {
        // Articulated Dancing Hologram Figure
        const scale = Math.min(w, h) * 0.0026;
        const bounce = Math.abs(Math.sin(t * 2)) * (8 + bass * 22) * scale;
        const sway = Math.sin(t) * (12 + mid * 18) * scale;
        const armWaveL = Math.sin(t * 1.5) * (0.65 + treble * 0.8);
        const armWaveR = Math.cos(t * 1.5) * (0.65 + bass * 0.8);

        const hipX = cx + sway;
        const hipY = floorY - 72 * scale - bounce;
        const shoulderX = hipX + Math.sin(t * 0.5) * 6 * scale;
        const shoulderY = hipY - 56 * scale;
        const headX = shoulderX + Math.sin(t) * 4 * scale;
        const headY = shoulderY - 26 * scale;

        const drawLimb = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, color: string, width: number) => {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.shadowColor = color;
          ctx.shadowBlur = 16 + pulse * 10;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.stroke();

          // Glowing joint nodes
          ctx.fillStyle = '#ffffff';
          for (const [jx, jy] of [
            [x1, y1],
            [x2, y2],
            [x3, y3],
          ]) {
            ctx.beginPath();
            ctx.arc(jx, jy, width * 0.55, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        };

        // Legs
        const kneeBendL = Math.max(0, Math.sin(t * 2)) * 14 * scale;
        const kneeBendR = Math.max(0, Math.cos(t * 2)) * 14 * scale;
        drawLimb(
          hipX - 12 * scale,
          hipY,
          hipX - 20 * scale - kneeBendL,
          hipY + 34 * scale,
          cx - 18 * scale,
          floorY - 4,
          primary,
          4.5 * scale
        );
        drawLimb(
          hipX + 12 * scale,
          hipY,
          hipX + 20 * scale + kneeBendR,
          hipY + 34 * scale,
          cx + 18 * scale,
          floorY - 4,
          primary,
          4.5 * scale
        );

        // Spine & Torso Aura
        drawLimb(hipX, hipY, (hipX + shoulderX) / 2, (hipY + shoulderY) / 2, shoulderX, shoulderY, secondary, 5.5 * scale);

        // Shoulders bar
        const shL = { x: shoulderX - 22 * scale, y: shoulderY + Math.sin(t) * 5 * scale };
        const shR = { x: shoulderX + 22 * scale, y: shoulderY - Math.sin(t) * 5 * scale };
        drawLimb(shL.x, shL.y, shoulderX, shoulderY, shR.x, shR.y, accent, 4 * scale);

        // Left Arm (dancing wave)
        const elL = {
          x: shL.x - 24 * scale * Math.cos(armWaveL * 0.5),
          y: shL.y + 18 * scale - Math.sin(armWaveL) * 22 * scale,
        };
        const haL = {
          x: elL.x - 22 * scale,
          y: elL.y - 24 * scale * Math.sin(armWaveL + 0.8),
        };
        drawLimb(shL.x, shL.y, elL.x, elL.y, haL.x, haL.y, secondary, 4 * scale);

        // Right Arm (dancing wave)
        const elR = {
          x: shR.x + 24 * scale * Math.cos(armWaveR * 0.5),
          y: shR.y + 18 * scale - Math.sin(armWaveR) * 22 * scale,
        };
        const haR = {
          x: elR.x + 22 * scale,
          y: elR.y - 24 * scale * Math.sin(armWaveR + 0.8),
        };
        drawLimb(shR.x, shR.y, elR.x, elR.y, haR.x, haR.y, primary, 4 * scale);

        // Hologram Head + Cyber Visor
        ctx.save();
        ctx.shadowColor = pGlow;
        ctx.shadowBlur = 20;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 3 * scale;
        ctx.beginPath();
        ctx.arc(headX, headY, 14 * scale, 0, Math.PI * 2);
        ctx.stroke();

        // Visor glow
        ctx.strokeStyle = secondary;
        ctx.lineWidth = 3.5 * scale;
        ctx.beginPath();
        ctx.moveTo(headX - 10 * scale, headY - 1 * scale);
        ctx.lineTo(headX + 10 * scale, headY - 1 * scale);
        ctx.stroke();
        ctx.restore();
      } else if (mode === 'wireframe') {
        // Rotating Cyber Core + Dual Orbital Rings
        ctx.save();
        ctx.translate(cx, cy);
        const coreR = (48 + bass * 38 + pulse * 14);
        for (let ring = 0; ring < 3; ring++) {
          ctx.save();
          ctx.rotate(t * (0.4 + ring * 0.25) * (ring % 2 === 0 ? 1 : -1));
          ctx.scale(1, 0.45 + ring * 0.2);
          ctx.beginPath();
          ctx.arc(0, 0, coreR + ring * 24, 0, Math.PI * 2);
          ctx.strokeStyle = ring === 0 ? primary : ring === 1 ? secondary : accent;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = ring === 0 ? pGlow : sGlow;
          ctx.shadowBlur = 18;
          ctx.stroke();
          ctx.restore();
        }
        // Inner diamond
        ctx.rotate(t * 0.7);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-coreR * 0.45, -coreR * 0.45, coreR * 0.9, coreR * 0.9);
        ctx.restore();
      } else if (mode === 'astral') {
        // Flowing Astral Ribbons
        ctx.save();
        for (let r = 0; r < 4; r++) {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 14) {
            const norm = x / w;
            const amp = (35 + bass * 70) * Math.sin(norm * Math.PI);
            const y = cy + Math.sin(norm * 6 + t * 1.4 + r * 0.8) * amp + Math.cos(norm * 3 - t) * 20;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = r % 2 === 0 ? primary : secondary;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = r % 2 === 0 ? pGlow : sGlow;
          ctx.shadowBlur = 14;
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Laser Equalizer Stage
        const bars = 44;
        const barW = Math.max(4, (w * 0.72) / bars - 4);
        const startX = cx - (bars * (barW + 4)) / 2;
        ctx.save();
        for (let i = 0; i < bars; i++) {
          const v = isPlaying ? (metrics.spectrum[i % metrics.spectrum.length] || 0) / 255 : 0.15 + 0.12 * Math.sin(t + i * 0.35);
          const bh = 16 + v * (h * 0.42);
          const bx = startX + i * (barW + 4);
          const by = floorY - bh;
          const grad = ctx.createLinearGradient(bx, by, bx, floorY);
          grad.addColorStop(0, secondary);
          grad.addColorStop(0.5, primary);
          grad.addColorStop(1, accent);
          ctx.fillStyle = grad;
          ctx.shadowColor = pGlow;
          ctx.shadowBlur = 12;
          ctx.fillRect(bx, by, barW, bh);
        }
        ctx.restore();
      }

      // Update & Draw Floating Hologram Particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        if (p.life >= p.maxLife) {
          particlesRef.current.splice(i, 1);
          continue;
        }
        const alpha = 1 - p.life / p.maxLife;
        ctx.fillStyle = isPrismCycle ? primary : hexToRgba(theme.primary, alpha * 0.85);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle Hologram Scanline Overlay
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      for (let y = 0; y < h; y += 6) {
        ctx.fillRect(0, y, w, 1);
      }

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [isPlaying, bpm, mode, theme, isPrismCycle]);

  return (
    <div className="relative w-full h-full min-h-[340px] rounded-2xl overflow-hidden border border-white/10 bg-[#05050a] shadow-2xl">
      <canvas ref={canvasRef} className="w-full h-full block" />

      {/* Top HUD Overlay */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/10">
          <span
            className={`w-2 h-2 rounded-full ${isPlaying ? 'animate-ping' : ''}`}
            style={{ backgroundColor: theme.primary }}
          />
          <span className="text-xs font-semibold tracking-wider uppercase text-white/90">
            Hologram Stage • {mode.toUpperCase()}
          </span>
        </div>

        <div className="px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-xs font-mono text-cyan-300">
          {bpm} BPM • AD-FREE • 0ms
        </div>
      </div>

      {/* Bottom Track Badge */}
      <div className="absolute bottom-4 left-4 pointer-events-none">
        <p className="text-xs uppercase tracking-widest text-white/50">Now Projecting</p>
        <h3 className="text-lg font-bold text-white drop-shadow">{trackTitle}</h3>
        <p className="text-xs text-white/70">{artist}</p>
      </div>
    </div>
  );
};
