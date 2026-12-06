import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { CameraPreset, SceneTheme } from '../types/anatomy';

interface ViewCubeBarProps {
  theme: SceneTheme;
  activePreset: CameraPreset | null;
  onSelectPreset: (preset: CameraPreset) => void;
}

const PRESETS: Array<{ id: CameraPreset; label: string; shortLabel?: string; accent?: boolean }> = [
  { id: 'front', label: '正面' },
  { id: 'back', label: '背面' },
  { id: 'left', label: '左侧' },
  { id: 'right', label: '右侧' },
  { id: 'focus-lumbar', label: '腰椎 L1–L5', shortLabel: 'L1–L5', accent: true },
  { id: 'focus-sacrum', label: '骶骨 S1–S5', shortLabel: 'S1–S5', accent: true },
];

export const ViewCubeBar: React.FC<ViewCubeBarProps> = ({
  theme,
  activePreset,
  onSelectPreset,
}) => {
  const isDark = theme === 'dark';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-[calc(3.4rem+env(safe-area-inset-top))] z-20 flex justify-center px-3 sm:top-[calc(4.05rem+env(safe-area-inset-top))] xl:top-3.5">
      <div
        className={`no-scrollbar pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl border p-1 shadow-sm backdrop-blur-xl sm:gap-1 ${
          isDark
            ? 'border-white/12 bg-slate-900/76 text-slate-200'
            : 'border-slate-200/90 bg-white/84 text-slate-700'
        }`}
      >
        {PRESETS.map((p) => {
          const active = activePreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPreset(p.id)}
              className={`shrink-0 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${
                active
                  ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                  : p.accent
                    ? isDark
                      ? 'text-sky-300 hover:bg-sky-500/15'
                      : 'text-sky-700 hover:bg-sky-50'
                    : isDark
                      ? 'hover:bg-white/10'
                      : 'hover:bg-slate-100'
              }`}
            >
              <span className="hidden sm:inline">{p.label}</span>
              <span className="sm:hidden">{p.shortLabel ?? p.label}</span>
            </button>
          );
        })}

        <div
          className={`mx-0.5 h-4 w-[1px] shrink-0 ${
            isDark ? 'bg-white/12' : 'bg-slate-200'
          }`}
        />

        <button
          type="button"
          onClick={() => onSelectPreset('reset')}
          title="复位默认视角 (快捷键 R)"
          aria-label="复位默认视角"
          className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${
            isDark ? 'hover:bg-white/10 text-slate-300' : 'hover:bg-slate-100 text-slate-600'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">复位</span>
        </button>
      </div>
    </div>
  );
};
