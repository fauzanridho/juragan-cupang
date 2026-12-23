import React, { useEffect, useRef } from 'react';
import { renderJarScene } from '../engine/bettaRenderer';
import { Jar, TankUpgrades, WeatherType } from '../types/game';

interface JarCanvasProps {
  jar: Jar;
  upgrades: TankUpgrades;
  bubbleCap: number;
  weather?: WeatherType;
  width?: number;
  height?: number;
}

export const JarCanvas: React.FC<JarCanvasProps> = ({
  jar,
  upgrades,
  bubbleCap,
  weather = 'sunny',
  width = 230,
  height = 200,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const jarRef = useRef(jar);
  const upgradesRef = useRef(upgrades);
  const capRef = useRef(bubbleCap);
  const weatherRef = useRef(weather);

  jarRef.current = jar;
  upgradesRef.current = upgrades;
  capRef.current = bubbleCap;
  weatherRef.current = weather;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let active = true;
    const loop = (timeMs: number) => {
      if (!active) return;
      try {
        renderJarScene(
          ctx,
          width,
          height,
          jarRef.current,
          upgradesRef.current,
          capRef.current,
          timeMs,
          weatherRef.current
        );
      } catch (err) {
        console.error('JarCanvas render error:', err);
      } finally {
        if (active) rafId = requestAnimationFrame(loop);
      }
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
    };
  }, [width, height]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: `${height}px`,
        display: 'block',
      }}
    />
  );
};
