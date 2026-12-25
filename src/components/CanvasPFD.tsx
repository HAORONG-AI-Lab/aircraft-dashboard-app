import { useEffect, useRef } from 'react';
import { FlightParameters } from '../schemas';
import { useDashboardStore } from '../store/useDashboardStore';

interface Props {
  flight: FlightParameters;
}

/**
 * Unified Google Home / Material 3 Primary Flight Display (PFD)
 * - Adapts seamlessly to Light & Dark Cockpit themes via CSS tokens
 * - 60fps requestAnimationFrame exponential damping interpolates 10Hz telemetry
 *   so horizon, speed tape, altitude tape, V/S bar & heading strip glide smoothly
 */
export function CanvasPFD({ flight }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetRef = useRef<FlightParameters>(flight);
  const theme = useDashboardStore((s) => s.theme);
  const themeRef = useRef(theme);

  targetRef.current = flight;
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const smooth = {
      pitch: targetRef.current.pitch_angle,
      roll: targetRef.current.roll_angle,
      airspeed: targetRef.current.airspeed,
      altitude: targetRef.current.altitude,
      vs: targetRef.current.vertical_speed,
      heading: targetRef.current.true_heading,
    };

    let rafId = 0;
    const LOGICAL_W = 680;
    const LOGICAL_H = 322;

    const readVar = (styles: CSSStyleDeclaration, name: string, fallback: string) =>
      styles.getPropertyValue(name).trim() || fallback;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const rect = canvas.getBoundingClientRect();
      const displayW = Math.max(LOGICAL_W, rect.width || LOGICAL_W);
      const targetW = Math.round(displayW * dpr);
      const targetH = Math.round(displayW * (LOGICAL_H / LOGICAL_W) * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const scale = targetW / LOGICAL_W;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      const target = targetRef.current;
      const alpha = 0.14; // silky 60fps damping over 10Hz updates

      smooth.pitch += (target.pitch_angle - smooth.pitch) * alpha;
      smooth.roll += (target.roll_angle - smooth.roll) * alpha;
      smooth.airspeed += (target.airspeed - smooth.airspeed) * alpha;
      smooth.altitude += (target.altitude - smooth.altitude) * alpha;
      smooth.vs += (target.vertical_speed - smooth.vs) * alpha;

      // Shortest-angle heading interpolation
      let hdgDiff = ((target.true_heading - smooth.heading + 540) % 360) - 180;
      smooth.heading = (smooth.heading + hdgDiff * alpha + 360) % 360;

      const styles = getComputedStyle(document.documentElement);
      const isDark = themeRef.current === 'dark';

      const bgSurface = readVar(styles, '--ds-pfd-surface', isDark ? '#232527' : '#eef3fa');
      const tapeBg = readVar(styles, '--ds-pfd-tape', isDark ? '#1a1c1e' : '#ffffff');
      const borderCol = readVar(styles, '--ds-pfd-border', isDark ? '#3c4043' : '#d1d5db');
      const skyTop = readVar(styles, '--ds-pfd-sky-top', '#2563a6');
      const skyBot = readVar(styles, '--ds-pfd-sky-bottom', '#5b9bd5');
      const gndTop = readVar(styles, '--ds-pfd-ground-top', '#8a6440');
      const gndBot = readVar(styles, '--ds-pfd-ground-bottom', '#614328');
      const reticleCol = readVar(styles, '--ds-pfd-reticle', '#ffd60a');
      const textMain = readVar(styles, '--ds-on-surface', isDark ? '#e3e3e3' : '#1f1f1f');
      const textMuted = readVar(styles, '--ds-muted', isDark ? '#c4c7c5' : '#444746');
      const blue = readVar(styles, '--ds-blue', '#1a73e8');
      const blueTint = readVar(styles, '--ds-primary-tint', '#d3e3fd');
      const onBlueTint = readVar(styles, '--ds-on-primary-tint', '#041e49');
      const green = readVar(styles, '--ds-green', '#1e8e3e');
      const amber = readVar(styles, '--ds-amber', '#f9ab00');

      const w = LOGICAL_W;
      const h = LOGICAL_H;
      const mono = '600 12px ui-monospace, "SF Mono", "Spline Sans Mono", monospace';
      const monoSm = '500 11px ui-monospace, "SF Mono", "Spline Sans Mono", monospace';

      ctx.clearRect(0, 0, w, h);

      // Soft tonal outer well (no jarring black slab!)
      ctx.fillStyle = bgSurface;
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 18);
      ctx.fill();

      // --- 1. Artificial Horizon (Center) ---
      const hx = 134;
      const hy = 20;
      const hw = 372;
      const hh = 240;
      const hcx = hx + hw / 2;
      const hcy = hy + hh / 2;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(hx, hy, hw, hh, 14);
      ctx.clip();

      ctx.save();
      ctx.translate(hcx, hcy);
      ctx.rotate((-smooth.roll * Math.PI) / 180);
      const pitchPx = smooth.pitch * 5.6;

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, -260 + pitchPx, 0, pitchPx);
      skyGrad.addColorStop(0, skyTop);
      skyGrad.addColorStop(1, skyBot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(-320, -320 + pitchPx, 640, 320);

      // Ground gradient
      const gndGrad = ctx.createLinearGradient(0, pitchPx, 0, 260 + pitchPx);
      gndGrad.addColorStop(0, gndTop);
      gndGrad.addColorStop(1, gndBot);
      ctx.fillStyle = gndGrad;
      ctx.fillRect(-320, pitchPx, 640, 320);

      // Horizon line
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-320, pitchPx);
      ctx.lineTo(320, pitchPx);
      ctx.stroke();

      // Pitch ladder
      ctx.font = monoSm;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.textAlign = 'center';
      for (let deg = -20; deg <= 20; deg += 5) {
        if (deg === 0) continue;
        const y = pitchPx - deg * 5.6;
        const halfLen = deg % 10 === 0 ? 44 : 20;
        ctx.strokeStyle = deg % 10 === 0 ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.65)';
        ctx.lineWidth = deg % 10 === 0 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.moveTo(-halfLen, y);
        ctx.lineTo(halfLen, y);
        ctx.stroke();
        if (deg % 10 === 0) {
          ctx.fillText(`${Math.abs(deg)}`, -halfLen - 16, y + 4);
          ctx.fillText(`${Math.abs(deg)}`, halfLen + 16, y + 4);
        }
      }
      ctx.restore();

      // Bank arc
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(hcx, hcy, 96, (-120 * Math.PI) / 180, (-60 * Math.PI) / 180);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(hcx, hy + 14);
      ctx.lineTo(hcx - 5, hy + 23);
      ctx.lineTo(hcx + 5, hy + 23);
      ctx.closePath();
      ctx.fill();

      // Aircraft reticle
      ctx.strokeStyle = reticleCol;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hcx - 50, hcy);
      ctx.lineTo(hcx - 18, hcy);
      ctx.lineTo(hcx - 18, hcy + 8);
      ctx.moveTo(hcx + 50, hcy);
      ctx.lineTo(hcx + 18, hcy);
      ctx.lineTo(hcx + 18, hcy + 8);
      ctx.stroke();

      ctx.fillStyle = reticleCol;
      ctx.strokeStyle = '#1f1f1f';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(hcx - 4, hcy - 4, 8, 8, 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Horizon clean border
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(hx, hy, hw, hh, 14);
      ctx.stroke();

      // --- 2. Airspeed Tape (Left) ---
      const sx = 16;
      const sy = hy;
      const sw = 100;
      const sh = hh;
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 12);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(sx, sy, sw, sh, 12);
      ctx.clip();
      ctx.font = mono;
      ctx.fillStyle = textMuted;
      ctx.textAlign = 'right';
      const baseSpd = Math.floor(smooth.airspeed / 10) * 10;
      for (let s = baseSpd - 60; s <= baseSpd + 60; s += 10) {
        if (s < 0) continue;
        const y = hcy - (s - smooth.airspeed) * 3.1;
        ctx.strokeStyle = borderCol;
        ctx.beginPath();
        ctx.moveTo(sx + sw - 12, y);
        ctx.lineTo(sx + sw, y);
        ctx.stroke();
        if (s % 10 === 0) {
          ctx.fillText(`${s}`, sx + sw - 18, y + 4);
        }
      }
      ctx.restore();

      // Airspeed active capsule
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(sx - 4, hcy - 18, sw + 8, 36, 10);
      ctx.fill();
      ctx.strokeStyle = blue;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = textMain;
      ctx.font = '700 17px ui-monospace, "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(smooth.airspeed)}`, sx + 12, hcy + 6);
      ctx.fillStyle = blue;
      ctx.font = '700 11px ui-monospace, "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('KT', sx + sw - 10, hcy + 5);

      // --- 3. Altitude Tape (Right) ---
      const ax = 524;
      const ay = hy;
      const aw = 104;
      const ah = hh;
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(ax, ay, aw, ah, 12);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(ax, ay, aw, ah, 12);
      ctx.clip();
      ctx.font = monoSm;
      ctx.fillStyle = textMuted;
      ctx.textAlign = 'left';
      const baseAlt = Math.floor(smooth.altitude / 100) * 100;
      for (let a = baseAlt - 500; a <= baseAlt + 500; a += 100) {
        if (a < 0) continue;
        const y = hcy - (a - smooth.altitude) * 0.34;
        ctx.strokeStyle = borderCol;
        ctx.beginPath();
        ctx.moveTo(ax, y);
        ctx.lineTo(ax + 10, y);
        ctx.stroke();
        if (a % 100 === 0) {
          ctx.fillText(`${a.toLocaleString()}`, ax + 16, y + 4);
        }
      }
      ctx.restore();

      // Altitude active capsule
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(ax - 4, hcy - 18, aw + 8, 36, 10);
      ctx.fill();
      ctx.strokeStyle = green;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = textMain;
      ctx.font = '700 14px ui-monospace, "SF Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${Math.round(smooth.altitude).toLocaleString()}`, ax + 6, hcy + 5);
      ctx.fillStyle = green;
      ctx.font = '700 10px ui-monospace, "SF Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText('FT', ax + aw - 6, hcy + 4);

      // --- 4. Vertical Speed Bar ---
      const vx = 642;
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(vx, ay + 10, 22, ah - 20, 8);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.strokeStyle = borderCol;
      ctx.beginPath();
      ctx.moveTo(vx + 2, hcy);
      ctx.lineTo(vx + 20, hcy);
      ctx.stroke();

      const vsClamped = Math.max(-2500, Math.min(2500, smooth.vs));
      const vsPx = -(vsClamped / 2500) * ((ah - 36) / 2);
      ctx.fillStyle = vsClamped >= 0 ? green : amber;
      ctx.beginPath();
      ctx.roundRect(vx + 5, vsPx < 0 ? hcy + vsPx : hcy, 12, Math.abs(vsPx), 4);
      ctx.fill();

      ctx.fillStyle = vsClamped >= 0 ? green : amber;
      ctx.font = monoSm;
      ctx.textAlign = 'center';
      ctx.fillText(`${vsClamped >= 0 ? '+' : ''}${Math.round(smooth.vs)}`, vx + 11, ay + ah + 14);

      // --- 5. Bottom Heading Strip ---
      const hdx = hx;
      const hdy = hy + hh + 14;
      const hdw = hw;
      const hdh = 36;
      ctx.fillStyle = tapeBg;
      ctx.beginPath();
      ctx.roundRect(hdx, hdy, hdw, hdh, 12);
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(hdx, hdy, hdw, hdh, 12);
      ctx.clip();
      ctx.font = mono;
      ctx.fillStyle = textMuted;
      ctx.textAlign = 'center';
      const baseHdg = Math.floor(smooth.heading / 10) * 10;
      for (let d = baseHdg - 40; d <= baseHdg + 40; d += 10) {
        const norm = ((d % 360) + 360) % 360;
        const x = hcx + (d - smooth.heading) * 5.2;
        const lbl =
          norm === 0 ? 'N' : norm === 90 ? 'E' : norm === 180 ? 'S' : norm === 270 ? 'W' : `${norm}`;
        ctx.fillText(lbl, x, hdy + 22);
      }
      ctx.restore();

      // Current heading pill
      ctx.fillStyle = blueTint;
      ctx.beginPath();
      ctx.roundRect(hcx - 32, hdy + 4, 64, 28, 9);
      ctx.fill();
      ctx.strokeStyle = blue;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = onBlueTint;
      ctx.font = '700 13px ui-monospace, "SF Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${String(Math.round(smooth.heading) % 360).padStart(3, '0')}°`, hcx, hdy + 23);

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={322}
      className="block h-auto w-full rounded-[18px]"
      aria-label="Primary Flight Display"
    />
  );
}
