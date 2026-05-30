import React, { useEffect, useRef } from 'react';

interface AdasRadarCanvasProps {
  speed: number;
  rpm: number;
  isRecording: boolean;
  gForceX: number;
  gForceY: number;
}

export const AdasRadarCanvas: React.FC<AdasRadarCanvasProps> = ({
  speed,
  rpm,
  isRecording,
  gForceX,
  gForceY,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const offsetRef = useRef<number>(0);

  // Simulated targets ahead
  const targetsRef = useRef([
    { id: 1, z: 150, lane: 0, speedOffset: -10, label: 'Alvo #01 [SUV]' },
    { id: 2, z: 280, lane: 1, speedOffset: 15, label: 'Alvo #02 [CARRO]' },
    { id: 3, z: 80, lane: -1, speedOffset: -5, label: 'Alvo #03 [MOTO]' },
  ]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.width;
    let height = canvas.height;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        canvas.width = w * window.devicePixelRatio;
        canvas.height = h * window.devicePixelRatio;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        width = canvas.width;
        height = canvas.height;
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    const render = () => {
      if (!ctx || !canvas) return;

      // Clear with elegant dark cyber space theme
      ctx.fillStyle = '#030409';
      ctx.fillRect(0, 0, width, height);

      const scale = window.devicePixelRatio || 1;
      ctx.save();

      // Horizon setup
      const horizonY = height * 0.42;
      const centerX = width * 0.5;

      // Add a cool background space glow
      const radialGlow = ctx.createRadialGradient(
        centerX,
        horizonY,
        10 * scale,
        centerX,
        horizonY,
        width * 0.4
      );
      radialGlow.addColorStop(0, '#101530');
      radialGlow.addColorStop(0.5, '#050714');
      radialGlow.addColorStop(1, '#030409');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, width, height);

      // Speed drive calculations for grid flow
      // Avoid stationary feel, guarantee minimal background action even at rest
      const flowSpeed = Math.max(0.5, speed * 0.25) + (gForceY * 5);
      offsetRef.current = (offsetRef.current + flowSpeed) % 40;

      const dynamicBend = -gForceX * 120 * scale;

      // Draw Retro Perspective Cyber Grid / Road Lines
      ctx.lineWidth = 1.5 * scale;

      // Horizontal lines (flowing down)
      const horizontalLineCount = 14;
      for (let i = 0; i < horizontalLineCount; i++) {
        const z = ((i * 30 + offsetRef.current) % 360) / 360; // 0 to 1 perspective factor
        // Perspective curve
        const pY = horizonY + (height - horizonY) * Math.pow(z, 2.2);
        
        // Color fades near horizon
        const opacity = Math.min(1, Math.pow(z, 1.5)) * 0.25;
        ctx.strokeStyle = `rgba(30, 41, 59, ${opacity})`;
        
        ctx.beginPath();
        ctx.moveTo(0, pY);
        ctx.lineTo(width, pY);
        ctx.stroke();
      }

      // Main Road Lanes Boundaries (Cyan/Green LKA lines)
      const roadWidthAtBottom = width * 0.72;
      const laneWidths = [-1.5, -0.5, 0.5, 1.5]; // Lane offsets in proportional spacing

      laneWidths.forEach((lw) => {
        ctx.beginPath();
        const baseColor = Math.abs(lw) === 1.5 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(99, 102, 241, 0.25)'; // outer cyan, inner indigo
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = (Math.abs(lw) === 1.5 ? 2.5 : 1.5) * scale;

        // Draw curved perspective line
        for (let i = 0; i <= 30; i++) {
          const z = i / 30;
          const pY = horizonY + (height - horizonY) * Math.pow(z, 2);
          const laneOffset = lw * roadWidthAtBottom * 0.33 * Math.pow(z, 1.6);
          
          // Apply curve skew based on cornering G-Forces
          const curveOffset = Math.pow(z, 2) * dynamicBend;
          const pX = centerX + laneOffset + curveOffset;

          if (i === 0) ctx.moveTo(pX, pY);
          else ctx.lineTo(pX, pY);
        }
        ctx.stroke();
      });

      // Scan Sonar pulses from bottom
      const sonarPulse = (Date.now() % 3000) / 3000;
      const pulseRadius = sonarPulse * height * 0.75;
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.15 * (1 - sonarPulse)})`;
      ctx.lineWidth = 1.5 * scale;
      ctx.beginPath();
      ctx.arc(centerX, height, pulseRadius, Math.PI, 2 * Math.PI);
      ctx.stroke();

      // Vector Radar HUD Overlay targets
      targetsRef.current.forEach((t) => {
        // targets advance depending on speed
        t.z = t.z - (speed * 0.08) + t.speedOffset * 0.04;
        if (t.z < 10) {
          t.z = 320 + Math.random() * 80; // wrap around back to horizon
          t.lane = Math.floor(Math.random() * 3) - 1; // pick random lane
        }

        const normZ = t.z / 320; // normalize
        if (normZ > 0 && normZ <= 1) {
          // Perspective coordinates
          const pY = horizonY + (height - horizonY) * Math.pow(1 - normZ, 2.2);
          const laneOffset = t.lane * roadWidthAtBottom * 0.33 * Math.pow(1 - normZ, 1.6);
          const curveOffset = Math.pow(1 - normZ, 2) * dynamicBend;
          const pX = centerX + laneOffset + curveOffset;

          // Scale target size
          const sizeW = 54 * scale * (1 - normZ * 0.85);
          const sizeH = 34 * scale * (1 - normZ * 0.85);

          if (pY > horizonY && pY < height) {
            // Draw scanning target bounding box
            ctx.strokeStyle = t.id === 1 ? '#ef4444' : '#10b981'; // red first, green others
            ctx.lineWidth = 1.5 * scale;
            ctx.fillStyle = t.id === 1 ? 'rgba(239, 68, 68, 0.06)' : 'rgba(16, 185, 129, 0.04)';
            
            // Draw box
            ctx.beginPath();
            ctx.rect(pX - sizeW / 2, pY - sizeH, sizeW, sizeH);
            ctx.fill();
            ctx.stroke();

            // Target lock corners
            const cornerLen = 5 * scale;
            ctx.strokeStyle = t.id === 1 ? '#f87171' : '#34d399';
            ctx.lineWidth = 2 * scale;

            // Top-left
            ctx.beginPath();
            ctx.moveTo(pX - sizeW / 2 + cornerLen, pY - sizeH);
            ctx.lineTo(pX - sizeW / 2, pY - sizeH);
            ctx.lineTo(pX - sizeW / 2, pY - sizeH + cornerLen);
            ctx.stroke();

            // Top-right
            ctx.beginPath();
            ctx.moveTo(pX + sizeW / 2 - cornerLen, pY - sizeH);
            ctx.lineTo(pX + sizeW / 2, pY - sizeH);
            ctx.lineTo(pX + sizeW / 2, pY - sizeH + cornerLen);
            ctx.stroke();

            // Distances text tag
            const distMeters = Math.round(t.z * 0.18);
            ctx.fillStyle = t.id === 1 ? '#f87171' : '#a7f3d0';
            ctx.font = `bold ${Math.max(7, 9 * (1 - normZ * 0.5))}px monospace`;
            ctx.textAlign = 'center';
            ctx.fillText(
              `${t.label} | ${distMeters}m`,
              pX,
              pY - sizeH - 6 * scale
            );

            // Vector telemetry line to target center
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.lineWidth = 0.5 * scale;
            ctx.setLineDash([3 * scale, 3 * scale]);
            ctx.beginPath();
            ctx.moveTo(centerX, height);
            ctx.lineTo(pX, pY - sizeH / 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      });

      // Draw center lane tracking lock vector
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2 * scale;
      ctx.beginPath();
      ctx.moveTo(centerX - 10 * scale, height - 30 * scale);
      ctx.lineTo(centerX + 10 * scale, height - 30 * scale);
      ctx.moveTo(centerX, height - 40 * scale);
      ctx.lineTo(centerX, height - 20 * scale);
      ctx.stroke();

      // ADAS Compass overlay
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ADAS CAM SYS STAT: SENSOR_SIMULATION_ACTIVE`, 10 * scale, 20 * scale);
      ctx.fillText(`FOV: 120° DYNAMIC CALIBRATION`, 10 * scale, 32 * scale);

      ctx.restore();
      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      resizeObserver.disconnect();
    };
  }, [speed, rpm, gForceX, gForceY]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full object-cover absolute inset-0 z-0 bg-[#030409]"
    />
  );
};
