import React from 'react';
import {
  Disc,
  Eye,
  Flame,
  Layers,
  Pause,
  Play,
  Tag,
} from 'lucide-react';
import type { LayerSettings, SceneTheme } from '../types/anatomy';

interface ControlDockProps {
  theme: SceneTheme;
  flexion: number;
  onChangeFlexion: (value: number) => void;
  isPlayingPosture: boolean;
  onTogglePlayPosture: () => void;
  layers: LayerSettings;
  onToggleLayer: (key: keyof LayerSettings) => void;
  isImportedMode: boolean;
  hideOnMobile?: boolean;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  theme,
  flexion,
  onChangeFlexion,
  isPlayingPosture,
  onTogglePlayPosture,
  layers,
  onToggleLayer,
  isImportedMode,
  hideOnMobile = false,
}) => {
  const isDark = theme === 'dark';

  // Nachemson lumbar L4-S1 intradiscal load approximation (standing=100% -> full flexion≈220%)
  const discPressurePct = Math.round(100 + flexion * 120);
  const flexionDeg = Math.round(flexion * 46);
  const isHighLoad = flexion > 0.55;

  const toggleBtnClass = (active: boolean, activeAccent = 'sky') => {
    const accentMap: Record<string, string> = {
      sky: isDark
        ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
        : 'border-sky-400/70 bg-sky-50 text-sky-700',
      orange: isDark
        ? 'border-orange-400/50 bg-orange-500/20 text-orange-200'
        : 'border-orange-400/70 bg-orange-50 text-orange-700',
      violet: isDark
        ? 'border-violet-400/50 bg-violet-500/20 text-violet-200'
        : 'border-violet-400/70 bg-violet-50 text-violet-700',
      cyan: isDark
        ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
        : 'border-cyan-400/70 bg-cyan-50 text-cyan-700',
    };

    if (active) return accentMap[activeAccent] ?? accentMap.sky;
    return isDark
      ? 'border-white/10 bg-white/4 text-slate-300 hover:bg-white/10'
      : 'border-slate-200/80 bg-white/60 text-slate-600 hover:bg-slate-100';
  };

  if (isImportedMode) {
    return (
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 justify-center px-3 sm:px-4 ${
          hideOnMobile ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div
          className={`pointer-events-auto rounded-2xl border px-3.5 py-2 text-[11.5px] shadow-lg backdrop-blur-xl sm:px-4 sm:py-2.5 sm:text-xs ${
            isDark
              ? 'border-white/12 bg-slate-900/80 text-slate-300'
              : 'border-slate-200/90 bg-white/86 text-slate-600'
          }`}
        >
          正在浏览外部 3D 模型 · 点击任意骨骼高亮，单指旋转、双指缩放平移
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 justify-center px-3 sm:bottom-4 sm:px-5 ${
        hideOnMobile ? 'hidden md:flex' : 'flex'
      }`}
    >
      <div
        className={`pointer-events-auto flex w-full max-w-[920px] flex-col gap-2.5 rounded-2xl border px-3.5 py-2.5 shadow-2xl backdrop-blur-2xl sm:gap-3 sm:px-4 sm:py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-5 ${
          isDark
            ? 'border-white/12 bg-slate-900/82 text-slate-100 shadow-black/50'
            : 'border-slate-200/90 bg-white/88 text-slate-800 shadow-slate-900/10'
        }`}
      >
        {/* Left: Posture Flexion Simulation */}
        <div className="flex flex-1 items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onTogglePlayPosture}
            title={isPlayingPosture ? '暂停姿态演示 (Space)' : '自动演示站立↔弯腰 (Space)'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500 text-white shadow-md shadow-sky-500/30 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            {isPlayingPosture ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px]" />
            )}
          </button>

          <div className="flex flex-1 flex-col gap-1 min-w-0">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold">
                {flexion < 0.08
                  ? '站立中立位'
                  : flexion > 0.85
                    ? '深度弯腰屈曲位'
                    : '腰椎前屈动态模拟'}
                <span
                  className={`ml-1.5 font-mono ${
                    isDark ? 'text-sky-400' : 'text-sky-600'
                  }`}
                >
                  {flexionDeg}°
                </span>
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold transition-colors ${
                  isHighLoad
                    ? isDark
                      ? 'bg-rose-500/20 text-rose-300'
                      : 'bg-rose-100 text-rose-700'
                    : isDark
                      ? 'bg-white/8 text-slate-300'
                      : 'bg-slate-100 text-slate-600'
                }`}
              >
                L4–S1 盘压 {discPressurePct}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className={`text-[10px] shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                站立
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.005}
                value={flexion}
                onChange={(e) => onChangeFlexion(parseFloat(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #0ea5e9 0%, #f43f5e ${flexion * 100}%, ${
                    isDark ? 'rgba(255,255,255,0.14)' : 'rgba(148,163,184,0.32)'
                  } ${flexion * 100}%)`,
                }}
                className="bonesight-slider h-1.5 flex-1 rounded-full"
              />
              <span className={`text-[10px] shrink-0 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                弯腰
              </span>
            </div>
          </div>
        </div>

        {/* Vertical Divider on Desktop */}
        <div
          className={`hidden h-9 w-[1px] shrink-0 lg:block ${
            isDark ? 'bg-white/12' : 'bg-slate-200'
          }`}
        />

        {/* Right: Layer & Perspective Controls (single horizontal touch strip on mobile) */}
        <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
          <button
            type="button"
            onClick={() => onToggleLayer('showLabels')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${toggleBtnClass(
              layers.showLabels,
              'sky',
            )}`}
          >
            <Tag className="h-3.5 w-3.5" />
            标注线
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('highlightDiscsAndJoints')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${toggleBtnClass(
              layers.highlightDiscsAndJoints,
              'cyan',
            )}`}
          >
            <Disc className="h-3.5 w-3.5" />
            椎间盘/关节
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('showPainHotspots')}
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${toggleBtnClass(
              layers.showPainHotspots,
              'orange',
            )}`}
          >
            <Flame className="h-3.5 w-3.5" />
            腰臀痛热区
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('pelvisTranslucent')}
            title="将骨盆设为半透明，无遮挡观察 L5 与 S1–S5 骶骨"
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${toggleBtnClass(
              layers.pelvisTranslucent,
              'violet',
            )}`}
          >
            <Eye className="h-3.5 w-3.5" />
            骨盆透视
          </button>

          <button
            type="button"
            onClick={() => onToggleLayer('showThoracicExtension')}
            title="显示/隐藏上方 T11–T12 胸椎与浮肋过渡段"
            className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition-all active:scale-95 cursor-pointer ${toggleBtnClass(
              layers.showThoracicExtension,
              'sky',
            )}`}
          >
            <Layers className="h-3.5 w-3.5" />
            T11–T12
          </button>
        </div>
      </div>
    </div>
  );
};
