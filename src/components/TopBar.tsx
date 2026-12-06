import React, { useRef } from 'react';
import {
  Box,
  Moon,
  PanelLeft,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import type { ImportedModelInfo, SceneTheme } from '../types/anatomy';

interface TopBarProps {
  theme: SceneTheme;
  onToggleTheme: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  importedModel: ImportedModelInfo | null;
  onImportFile: (file: File) => void;
  onClearImportedModel: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onToggleTheme,
  sidebarOpen,
  onToggleSidebar,
  importedModel,
  onImportFile,
  onClearImportedModel,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isDark = theme === 'dark';

  const glassBtn = isDark
    ? 'border-white/12 bg-slate-900/76 text-slate-100 hover:bg-slate-800/88 hover:border-white/25'
    : 'border-slate-200/90 bg-white/82 text-slate-700 hover:bg-white hover:border-slate-300';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 pb-2 pt-[max(0.65rem,env(safe-area-inset-top))] sm:px-5 sm:pt-[max(0.85rem,env(safe-area-inset-top))]">
      {/* Left: Brand & Sidebar Toggle */}
      <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? '收起骨骼目录' : '展开骨骼目录'}
          aria-label={sidebarOpen ? '收起骨骼目录' : '展开骨骼目录'}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm backdrop-blur-xl transition-all active:scale-95 sm:h-10 sm:w-10 cursor-pointer ${
            sidebarOpen
              ? isDark
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                : 'border-sky-500/40 bg-sky-50/90 text-sky-600'
              : glassBtn
          }`}
        >
          <PanelLeft className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
        </button>

        <div
          className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 shadow-sm backdrop-blur-xl sm:gap-3 sm:rounded-2xl sm:px-3.5 sm:py-2 ${
            isDark
              ? 'border-white/12 bg-slate-900/76 text-slate-100'
              : 'border-slate-200/90 bg-white/84 text-slate-800'
          }`}
        >
          <img
            src="/favicon.svg?v=3"
            alt="骨见 BoneSight 图标"
            className="h-6.5 w-6.5 rounded-lg shadow-sm shadow-sky-500/25 sm:h-8 sm:w-8"
          />

          <div className="flex flex-col leading-none">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[14px] font-bold tracking-tight sm:text-[15px]">骨见</span>
              <span
                className={`text-[11px] font-semibold tracking-wide sm:text-xs ${
                  isDark ? 'text-sky-400' : 'text-sky-600'
                }`}
              >
                BoneSight
              </span>
            </div>
            <span
              className={`mt-1 hidden text-[10.5px] sm:inline-block ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              3D 腰骶骨骼图谱 · L1–L5 &amp; S1–S5
            </span>
          </div>
        </div>
      </div>

      {/* Right: Model Import & Theme Toggle */}
      <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
            e.target.value = '';
          }}
        />

        {importedModel ? (
          <div
            className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-xl sm:gap-2 sm:px-3 sm:py-2 ${
              isDark
                ? 'border-sky-400/35 bg-sky-950/75 text-sky-100'
                : 'border-sky-300 bg-sky-50/92 text-sky-900'
            }`}
          >
            <Box className="h-3.5 w-3.5 shrink-0 text-sky-500" />
            <span className="max-w-[82px] truncate font-medium sm:max-w-[160px]">
              {importedModel.fileName}
            </span>
            <button
              type="button"
              onClick={onClearImportedModel}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">内置骨骼</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="导入高精度 .glb / .gltf 模型"
            className={`flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium shadow-sm backdrop-blur-xl transition-all active:scale-95 sm:h-10 sm:gap-2 sm:px-3.5 cursor-pointer ${glassBtn}`}
          >
            <Upload className="h-3.5 w-3.5 text-sky-500" />
            <span className="hidden md:inline">导入 .glb/.gltf 模型</span>
            <span className="md:hidden">导入</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? '切换浅灰医学背景' : '切换深空暗黑背景'}
          aria-label={isDark ? '切换浅灰医学背景' : '切换深空暗黑背景'}
          className={`flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm backdrop-blur-xl transition-all active:scale-95 sm:h-10 sm:w-10 cursor-pointer ${glassBtn}`}
        >
          {isDark ? (
            <Sun className="h-4 w-4 text-amber-300 sm:h-4.5 sm:w-4.5" />
          ) : (
            <Moon className="h-4 w-4 text-slate-600 sm:h-4.5 sm:w-4.5" />
          )}
        </button>
      </div>
    </header>
  );
};
