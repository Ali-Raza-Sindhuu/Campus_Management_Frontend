import { useCallback, useLayoutEffect, useRef } from 'react';

export interface PixelFrame {
  palette: Record<string, string>;
  clear: () => void;
  dot: (x: number, y: number, color: string, opacity: number, size: number) => void;
}

type DrawFrame = (frame: PixelFrame) => boolean;

const palette = {
  success: '#16a34a',
  error: '#dc2626',
  warning: '#d97706',
  info: '#881337',
};

export function usePixelCanvas(draw: DrawFrame) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  const frameRef = useRef<number | null>(null);
  const redrawRef = useRef<() => void>(() => undefined);
  drawRef.current = draw;

  const redraw = useCallback(() => {
    if (frameRef.current !== null || typeof window === 'undefined') return;

    frameRef.current = requestFrame(() => {
      frameRef.current = null;
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return;

      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;

      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const keepDrawing = drawRef.current({
        palette,
        clear: () => context.clearRect(0, 0, width, height),
        dot: (x, y, color, opacity, size) => {
          context.globalAlpha = opacity;
          context.fillStyle = color;
          context.fillRect(Math.round(x), Math.round(y), size, size);
          context.globalAlpha = 1;
        },
      });

      if (keepDrawing) redrawRef.current();
    });
  }, []);
  redrawRef.current = redraw;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      redraw();
    };

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(canvas);
    window.addEventListener('resize', resize);
    resize();

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      if (frameRef.current !== null) cancelFrame(frameRef.current);
    };
  }, [redraw]);

  return { ref: canvasRef, redraw };
}

function requestFrame(callback: FrameRequestCallback) {
  return typeof window.requestAnimationFrame === 'function'
    ? window.requestAnimationFrame(callback)
    : window.setTimeout(() => callback(performance.now()), 16);
}

function cancelFrame(id: number) {
  if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(id);
  else window.clearTimeout(id);
}
