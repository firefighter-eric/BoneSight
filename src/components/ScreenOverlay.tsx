import React, { useMemo } from 'react';
import type { SceneTheme } from '../types/anatomy';
import type { ProjectedMarker } from '../three/ScreenProjector';

interface ScreenOverlayProps {
  markers: ProjectedMarker[];
  selectedId: string | null;
  theme: SceneTheme;
  sidebarOpen: boolean;
  infoCardOpen: boolean;
  onSelectBone: (boneId: string) => void;
}

interface PlacedMarker extends ProjectedMarker {
  pillX: number;
  pillY: number;
}

/**
 * Pure 2D SVG + HTML callout layer rendered strictly inside the open central viewport safe-zone.
 * Automatically separates vertically overlapping labels and draws delicate leader lines to exact 3D anchors.
 */
export const ScreenOverlay: React.FC<ScreenOverlayProps> = ({
  markers,
  selectedId,
  theme,
  sidebarOpen,
  infoCardOpen,
  onSelectBone,
}) => {
  const isDark = theme === 'dark';

  const placed = useMemo<PlacedMarker[]>(() => {
    if (markers.length === 0 || typeof window === 'undefined') return [];

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Safe central viewport bounds so labels NEVER collide with TopBar, Sidebars, InfoCard, or ControlDock
    const safeLeft = sidebarOpen && vw >= 768 ? 292 : 16;
    const safeRight = infoCardOpen && vw >= 768 ? vw - 364 : vw - 16;
    const safeTop = vw >= 1280 ? 78 : 114;
    const safeBottom = vh - 118;

    if (safeRight - safeLeft < 180) return [];

    const centerX = (safeLeft + safeRight) * 0.5;

    const visibleItems = markers.filter(
      (m) =>
        m.visible &&
        m.x >= safeLeft - 30 &&
        m.x <= safeRight + 30 &&
        m.y >= safeTop - 16 &&
        m.y <= safeBottom + 16,
    );

    const leftGroup: PlacedMarker[] = [];
    const rightGroup: PlacedMarker[] = [];

    for (const m of visibleItems) {
      // Decide left or right column based on anchor position relative to safe center
      const useLeft =
        m.kind === 'hotspot'
          ? m.severity !== 'primary'
          : m.x < centerX - 18 || m.relatedBoneId.startsWith('disc-');

      const pillOffset = m.kind === 'hotspot' ? 76 : 56;
      const targetX = useLeft
        ? Math.max(safeLeft + 108, Math.min(m.x - pillOffset, centerX - 36))
        : Math.min(safeRight - 114, Math.max(m.x + pillOffset, centerX + 36));

      const item: PlacedMarker = {
        ...m,
        side: useLeft ? 'left' : 'right',
        pillX: targetX,
        pillY: Math.max(safeTop + 14, Math.min(safeBottom - 14, m.y)),
      };

      if (useLeft) leftGroup.push(item);
      else rightGroup.push(item);
    }

    // Iterative vertical anti-overlap relaxation per side
    const relaxGroup = (group: PlacedMarker[]) => {
      group.sort((a, b) => a.pillY - b.pillY);
      const minGap = 31;

      for (let pass = 0; pass < 4; pass++) {
        for (let i = 1; i < group.length; i++) {
          const prev = group[i - 1];
          const curr = group[i];
          const gap = curr.pillY - prev.pillY;
          if (gap < minGap) {
            const push = (minGap - gap) * 0.5;
            prev.pillY -= push;
            curr.pillY += push;
          }
        }
        // Clamp back into safe vertical bounds
        for (let i = 0; i < group.length; i++) {
          group[i].pillY = Math.max(safeTop + 14, Math.min(safeBottom - 14, group[i].pillY));
        }
        // Second forward sweep to maintain order after top clamping
        for (let i = 1; i < group.length; i++) {
          if (group[i].pillY - group[i - 1].pillY < minGap) {
            group[i].pillY = Math.min(safeBottom - 14, group[i - 1].pillY + minGap);
          }
        }
      }
    };

    relaxGroup(leftGroup);
    relaxGroup(rightGroup);

    return [...leftGroup, ...rightGroup];
  }, [markers, sidebarOpen, infoCardOpen]);

  if (placed.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
      {/* Crisp SVG Leader Lines & Anchor Dots */}
      <svg className="h-full w-full">
        {placed.map((m) => {
          const isSelected = selectedId === m.relatedBoneId;
          const isHotspot = m.kind === 'hotspot';
          const stroke = isHotspot
            ? m.severity === 'primary'
              ? '#f97316'
              : '#f43f5e'
            : isSelected
              ? '#0ea5e9'
              : isDark
                ? 'rgba(148,163,184,0.55)'
                : 'rgba(100,116,139,0.55)';

          // Elbow connector from 3D anchor (x, y) to pill edge (pillX, pillY)
          const elbowX = m.side === 'left' ? m.pillX + 14 : m.pillX - 14;

          return (
            <g key={`line-${m.id}`}>
              <polyline
                points={`${m.x},${m.y} ${elbowX},${m.pillY} ${m.pillX},${m.pillY}`}
                fill="none"
                stroke={stroke}
                strokeWidth={isSelected || isHotspot ? 1.5 : 1}
                strokeDasharray={isHotspot ? '3 2.5' : undefined}
              />
              <circle
                cx={m.x}
                cy={m.y}
                r={isSelected ? 4 : isHotspot ? 3.5 : 2.8}
                fill={stroke}
              />
              {isSelected && (
                <circle
                  cx={m.x}
                  cy={m.y}
                  r={8}
                  fill="none"
                  stroke="#38bdf8"
                  strokeOpacity={0.45}
                  strokeWidth={1.5}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Crisp Fixed-Size Callout Pills */}
      {placed.map((m) => {
        const isSelected = selectedId === m.relatedBoneId;
        const isHotspot = m.kind === 'hotspot';

        return (
          <button
            key={m.id}
            type="button"
            onClick={() => onSelectBone(m.relatedBoneId)}
            style={{
              left: `${m.pillX}px`,
              top: `${m.pillY}px`,
              transform:
                m.side === 'left' ? 'translate(-100%, -50%)' : 'translate(0%, -50%)',
            }}
            className={`pointer-events-auto absolute flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-medium shadow-sm backdrop-blur-md transition-all hover:scale-[1.04] whitespace-nowrap cursor-pointer ${
              isHotspot
                ? isDark
                  ? 'border-orange-400/55 bg-slate-900/88 text-orange-100 shadow-orange-500/15'
                  : 'border-orange-400/75 bg-white/92 text-slate-800 shadow-orange-500/10'
                : isSelected
                  ? 'border-sky-400 bg-sky-500 text-white shadow-md shadow-sky-500/30'
                  : isDark
                    ? 'border-white/14 bg-slate-900/76 text-slate-100 hover:border-sky-400/60'
                    : 'border-slate-300/85 bg-white/86 text-slate-800 hover:border-sky-500/60'
            }`}
          >
            {isHotspot && (
              <span
                className={`h-2 w-2 rounded-full shrink-0 ${
                  m.severity === 'primary' ? 'bg-orange-500' : 'bg-rose-500'
                }`}
              />
            )}
            <span
              className={`font-mono text-[10px] font-bold ${
                isHotspot
                  ? m.severity === 'primary'
                    ? 'text-orange-500'
                    : 'text-rose-500'
                  : isSelected
                    ? 'text-sky-100'
                    : isDark
                      ? 'text-sky-400'
                      : 'text-sky-600'
              }`}
            >
              {m.code}
            </span>
            <span>{m.title}</span>
          </button>
        );
      })}
    </div>
  );
};
