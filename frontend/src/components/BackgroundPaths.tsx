import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface GeneratedPath {
  id: number;
  d: string;
  width: number;
  baseOpacity: number;
}

function generatePaths(position: number): GeneratedPath[] {
  return Array.from({ length: 24 }, (_, i) => {
    const offset = i * 5 * position;
    return {
      id: i,
      d: `M-${380 - offset} -${189 + i * 6}C-${380 - offset} -${189 + i * 6} -${312 - offset} ${
        216 - i * 6
      } ${152 - offset} ${343 - i * 6}C${616 - offset} ${470 - i * 6} ${684 - offset} ${
        875 - i * 6
      } ${684 - offset} ${875 - i * 6}`,
      width: 0.4 + i * 0.025,
      baseOpacity: 0.06 + i * 0.012,
    };
  });
}

function FloatingPaths({ position }: { position: number }) {
  const paths = useMemo(() => generatePaths(position), [position]);
  const reduceMotion = useReducedMotion();

  return (
    <div className="absolute inset-0">
      <svg
        className="h-full w-full text-accent"
        viewBox="0 0 696 316"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        {paths.map((path) => (
          <motion.path
            key={path.id}
            d={path.d}
            stroke="currentColor"
            strokeWidth={path.width}
            strokeOpacity={path.baseOpacity}
            strokeLinecap="round"
            initial={{ pathLength: 0.35, pathOffset: 0 }}
            animate={
              reduceMotion
                ? undefined
                : { pathLength: [0.35, 1, 0.35], pathOffset: [0, 1, 0] }
            }
            transition={
              reduceMotion
                ? undefined
                : { duration: 22 + path.id * 0.6, repeat: Infinity, ease: "linear" }
            }
          />
        ))}
      </svg>
    </div>
  );
}

/**
 * Subtle animated background: flowing SVG paths tinted with the current
 * accent color, fixed behind the entire app (negative z-index, pointer
 * events disabled). Adapted from a "Background Paths" framer-motion
 * snippet — stripped down to just the FloatingPaths animation (no title or
 * CTA button), recolored to the app's theme tokens instead of a fixed
 * slate/white palette, and paused under prefers-reduced-motion (handled
 * per-path above via useReducedMotion).
 */
export function BackgroundPaths() {
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none opacity-[0.15] dark:opacity-[0.22]"
      aria-hidden="true"
    >
      <FloatingPaths position={1} />
      <FloatingPaths position={-1} />
    </div>
  );
}
