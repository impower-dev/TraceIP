import { useEffect, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { WORLD_LANDMASSES } from '../data/worldCoastlines';

interface EarthSphereProps {
  latitude: number | null;
  longitude: number | null;
  locationLabel: string;
  accuracyRadiusKm: number | null;
}

interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
}

const DEG2RAD = Math.PI / 180;

function clampPitch(deg: number): number {
  return Math.max(-75, Math.min(75, deg));
}

function normalizeLon(deg: number): number {
  let d = ((deg + 180) % 360 + 360) % 360 - 180;
  if (d === -180) d = 180;
  return d;
}

function shortestLonDelta(from: number, to: number): number {
  return ((to - from + 540) % 360) - 180;
}

function projectPoint(
  lonDeg: number,
  latDeg: number,
  centerLonDeg: number,
  centerLatDeg: number,
  radius: number,
  cx: number,
  cy: number,
): ProjectedPoint {
  const lambda = lonDeg * DEG2RAD;
  const phi = latDeg * DEG2RAD;
  const lambda0 = centerLonDeg * DEG2RAD;
  const phi0 = centerLatDeg * DEG2RAD;

  const dLambda = lambda - lambda0;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const cosPhi0 = Math.cos(phi0);
  const sinPhi0 = Math.sin(phi0);
  const cosDLambda = Math.cos(dLambda);

  const xNorm = cosPhi * Math.sin(dLambda);
  const yNorm = cosPhi0 * sinPhi - sinPhi0 * cosPhi * cosDLambda;
  const zNorm = sinPhi0 * sinPhi + cosPhi0 * cosPhi * cosDLambda;

  return {
    x: cx + xNorm * radius,
    y: cy - yNorm * radius,
    z: zNorm,
  };
}

export function EarthSphere({
  latitude,
  longitude,
  locationLabel,
  accuracyRadiusKm,
}: EarthSphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hasCoordinates =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude);

  const defaultLon = hasCoordinates ? longitude : 10;
  const defaultLat = hasCoordinates ? latitude : 22;

  const currentOrientationRef = useRef({ lon: defaultLon, lat: defaultLat });
  const targetOrientationRef = useRef({ lon: defaultLon, lat: defaultLat });
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startLon: number;
    startLat: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startLon: defaultLon,
    startLat: defaultLat,
  });

  const [isUserRotated, setIsUserRotated] = useState(false);

  // Orient smoothly to resolved IP coordinates whenever they change
  useEffect(() => {
    if (!hasCoordinates) return;
    targetOrientationRef.current = {
      lon: longitude,
      lat: clampPitch(latitude * 0.72),
    };
    setIsUserRotated(false);
  }, [hasCoordinates, latitude, longitude]);

  const handleRecenter = () => {
    if (!hasCoordinates) {
      targetOrientationRef.current = { lon: 10, lat: 22 };
    } else {
      targetOrientationRef.current = {
        lon: longitude,
        lat: clampPitch(latitude * 0.72),
      };
    }
    setIsUserRotated(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;

    const renderSphere = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(180, Math.round(rect.width));
      const height = Math.max(180, Math.round(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Smoothly interpolate toward target orientation when not actively dragging
      if (!dragRef.current.active) {
        const curr = currentOrientationRef.current;
        const tgt = targetOrientationRef.current;
        const dLon = shortestLonDelta(curr.lon, tgt.lon);
        const dLat = tgt.lat - curr.lat;

        if (prefersReducedMotion || (Math.abs(dLon) < 0.08 && Math.abs(dLat) < 0.08)) {
          curr.lon = tgt.lon;
          curr.lat = tgt.lat;
        } else {
          curr.lon = normalizeLon(curr.lon + dLon * 0.14);
          curr.lat = curr.lat + dLat * 0.14;
        }
      }

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) * 0.43;
      const centerLon = currentOrientationRef.current.lon;
      const centerLat = currentOrientationRef.current.lat;

      // 1. Subtle transparent spherical tint (purely alpha-blended, zero opaque box)
      const sphereShade = ctx.createRadialGradient(
        cx - radius * 0.28,
        cy - radius * 0.28,
        radius * 0.12,
        cx,
        cy,
        radius,
      );
      sphereShade.addColorStop(0, 'rgba(125, 211, 252, 0.07)');
      sphereShade.addColorStop(0.75, 'rgba(16, 22, 30, 0.06)');
      sphereShade.addColorStop(1, 'rgba(125, 211, 252, 0.02)');

      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = sphereShade;
      ctx.fill();

      // Clip interior to sphere boundary
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // 2. Graticule helper (draws back-hemisphere faintly through transparent sphere, front clearly)
      const drawGraticulePass = (frontPass: boolean) => {
        ctx.strokeStyle = frontPass
          ? 'rgba(154, 168, 182, 0.17)'
          : 'rgba(154, 168, 182, 0.06)';
        ctx.lineWidth = frontPass ? 0.85 : 0.65;

        // Parallels every 30 deg
        for (let lat = -60; lat <= 60; lat += 30) {
          ctx.beginPath();
          let started = false;
          for (let lon = -180; lon <= 180; lon += 6) {
            const pt = projectPoint(lon, lat, centerLon, centerLat, radius, cx, cy);
            const isFront = pt.z >= 0;
            if (isFront === frontPass) {
              if (!started) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              started = false;
            }
          }
          ctx.stroke();
        }

        // Meridians every 30 deg
        for (let lon = -180; lon < 180; lon += 30) {
          ctx.beginPath();
          let started = false;
          for (let lat = -84; lat <= 84; lat += 6) {
            const pt = projectPoint(lon, lat, centerLon, centerLat, radius, cx, cy);
            const isFront = pt.z >= 0;
            if (isFront === frontPass) {
              if (!started) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              started = false;
            }
          }
          ctx.stroke();
        }
      };

      // 3. Coastline polygon pass (transparent back-side then crisp front-side)
      const drawCoastlinePass = (frontPass: boolean) => {
        for (const ring of WORLD_LANDMASSES) {
          ctx.beginPath();
          let started = false;
          let prevPt: ProjectedPoint | null = null;

          for (let i = 0; i < ring.length; i++) {
            const [lon, lat] = ring[i];
            const pt = projectPoint(lon, lat, centerLon, centerLat, radius, cx, cy);
            const isFront = pt.z >= -0.02;

            if (isFront === frontPass) {
              if (!started || (prevPt && Math.hypot(pt.x - prevPt.x, pt.y - prevPt.y) > radius * 0.7)) {
                ctx.moveTo(pt.x, pt.y);
                started = true;
              } else {
                ctx.lineTo(pt.x, pt.y);
              }
            } else {
              started = false;
            }
            prevPt = pt;
          }

          if (frontPass) {
            ctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(226, 236, 244, 0.45)';
            ctx.lineWidth = 1.1;
          } else {
            ctx.strokeStyle = 'rgba(154, 168, 182, 0.16)';
            ctx.lineWidth = 0.8;
          }
          ctx.stroke();
        }
      };

      drawGraticulePass(false);
      drawCoastlinePass(false);
      drawGraticulePass(true);
      drawCoastlinePass(true);

      // 4. Geolocation marker (no radar sweeps, no sonar animations)
      if (hasCoordinates) {
        const pin = projectPoint(longitude, latitude, centerLon, centerLat, radius, cx, cy);
        const onFront = pin.z >= 0;

        if (onFront) {
          // Static approximate accuracy boundary (subtle city/region circle)
          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 13, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.65)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          // Crisp hairline crosshairs
          ctx.beginPath();
          ctx.moveTo(pin.x - 19, pin.y);
          ctx.lineTo(pin.x - 6, pin.y);
          ctx.moveTo(pin.x + 6, pin.y);
          ctx.lineTo(pin.x + 19, pin.y);
          ctx.moveTo(pin.x, pin.y - 19);
          ctx.lineTo(pin.x, pin.y - 6);
          ctx.moveTo(pin.x, pin.y + 6);
          ctx.lineTo(pin.x, pin.y + 19);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.55)';
          ctx.lineWidth = 1;
          ctx.stroke();

          // Solid coordinate center point
          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = '#7DD3FC';
          ctx.fill();
          ctx.strokeStyle = '#080B10';
          ctx.lineWidth = 1.25;
          ctx.stroke();
        } else {
          // Far-side marker visible softly through the transparent sphere
          ctx.save();
          ctx.setLineDash([2.5, 2.5]);
          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 9, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.restore();

          ctx.beginPath();
          ctx.arc(pin.x, pin.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.45)';
          ctx.fill();
        }
      }

      ctx.restore();

      // 5. Crisp transparent sphere outer rim hairline
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Continue animation frames only while settling toward target orientation
      const settled =
        Math.abs(shortestLonDelta(currentOrientationRef.current.lon, targetOrientationRef.current.lon)) < 0.08 &&
        Math.abs(targetOrientationRef.current.lat - currentOrientationRef.current.lat) < 0.08;

      if (!settled || dragRef.current.active) {
        frameId = requestAnimationFrame(renderSphere);
      }
    };

    frameId = requestAnimationFrame(renderSphere);

    const handleResize = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(renderSphere);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [hasCoordinates, latitude, longitude, isUserRotated]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startLon: currentOrientationRef.current.lon,
      startLat: currentOrientationRef.current.lat,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const nextLon = normalizeLon(dragRef.current.startLon - dx * 0.45);
    const nextLat = clampPitch(dragRef.current.startLat + dy * 0.45);

    currentOrientationRef.current = { lon: nextLon, lat: nextLat };
    targetOrientationRef.current = { lon: nextLon, lat: nextLat };
    if (!isUserRotated && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
      setIsUserRotated(true);
    }

    // Trigger immediate redraw while dragging
    const canvas = canvasRef.current;
    if (canvas) {
      const event = new Event('resize');
      window.dispatchEvent(event);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      dragRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture already released
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const step = 12;
    let deltaLon = 0;
    let deltaLat = 0;
    if (e.key === 'ArrowLeft') deltaLon = -step;
    else if (e.key === 'ArrowRight') deltaLon = step;
    else if (e.key === 'ArrowUp') deltaLat = step;
    else if (e.key === 'ArrowDown') deltaLat = -step;
    else return;

    e.preventDefault();
    const nextLon = normalizeLon(targetOrientationRef.current.lon + deltaLon);
    const nextLat = clampPitch(targetOrientationRef.current.lat + deltaLat);
    targetOrientationRef.current = { lon: nextLon, lat: nextLat };
    setIsUserRotated(true);
  };

  const coordSummary = hasCoordinates
    ? `${Math.abs(latitude).toFixed(2)}° ${latitude >= 0 ? 'N' : 'S'}, ${Math.abs(longitude).toFixed(2)}° ${longitude >= 0 ? 'E' : 'W'}`
    : 'Coordinates unavailable';

  return (
    <section
      aria-label="Approximate IP geolocation on transparent Earth sphere"
      className="flex h-full flex-col justify-between rounded-2xl border border-[#24313D] bg-[#10161E] p-5 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-sm font-semibold text-[#F2F6F9]">
            Network Egress Region
          </h2>
          <p className="mt-0.5 text-xs text-[#9AA8B6]">
            {hasCoordinates
              ? `Approximate · ${locationLabel}`
              : 'No public coordinates resolved'}
          </p>
        </div>

        {isUserRotated && hasCoordinates ? (
          <button
            type="button"
            onClick={handleRecenter}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#24313D] bg-[#151D27] px-2.5 py-1.5 text-xs font-medium text-[#7DD3FC] transition-colors duration-150 hover:border-[#7DD3FC]/50 hover:bg-[#1A2430]"
          >
            <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Center on IP</span>
          </button>
        ) : null}
      </div>

      <div className="relative my-3 flex flex-1 items-center justify-center">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={
            hasCoordinates
              ? `Transparent Earth sphere pointing to approximate location ${locationLabel} at ${coordSummary}`
              : 'Transparent Earth sphere with no active geolocation coordinates'
          }
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="h-[220px] w-[220px] cursor-grab touch-none select-none rounded-full active:cursor-grabbing sm:h-[248px] sm:w-[248px]"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24313D] pt-3 text-xs text-[#9AA8B6]">
        <span className="font-mono tabular-nums text-[#F2F6F9]/90">{coordSummary}</span>
        <span>
          {accuracyRadiusKm
            ? `City-level (~${accuracyRadiusKm} km)`
            : 'Drag sphere to inspect'}
        </span>
      </div>
    </section>
  );
}
