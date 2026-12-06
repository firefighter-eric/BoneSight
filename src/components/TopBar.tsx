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
    ? 'border-white/12 bg-slate-900/72 text-slate-100 hover:bg-slate-800/85 hover:border-white/25'
    : 'border-slate-200/90 bg-white/78 text-slate-700 hover:bg-white hover:border-slate-300';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
      {/* Left: Brand & Sidebar Toggle */}
      <div className="pointer-events-auto flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleSidebar}
          title={sidebarOpen ? '收起骨骼目录' : '展开骨骼目录'}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm backdrop-blur-xl transition-all cursor-pointer ${
            sidebarOpen
              ? isDark
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                : 'border-sky-500/40 bg-sky-50/90 text-sky-600'
              : glassBtn
          }`}
        >
          <PanelLeft className="h-4.5 w-4.5" />
        </button>

        <div
          className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2 shadow-sm backdrop-blur-xl ${
            isDark
              ? 'border-white/12 bg-slate-900/72 text-slate-100'
              : 'border-slate-200/90 bg-white/80 text-slate-800'
          }`}
        >
          {/* BoneSight Minimalist Bone Icon (synced with favicon) */}
          <img
            src="/favicon.svg?v=3"
            alt="骨见 BoneSight 图标"
            className="h-8 w-8 rounded-lg shadow-sm shadow-sky-500/25"
          />

          <div className="flex flex-col leading-none">
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold tracking-tight">骨见</span>
              <span
                className={`text-xs font-semibold tracking-wide ${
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
      <div className="pointer-events-auto flex items-center gap-2">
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
            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs shadow-sm backdrop-blur-xl ${
              isDark
                ? 'border-sky-400/35 bg-sky-950/70 text-sky-100'
                : 'border-sky-300 bg-sky-50/90 text-sky-900'
            }`}
          >
            <Box className="h-3.5 w-3.5 text-sky-500 shrink-0" />
            <span className="max-w-[130px] truncate font-medium sm:max-w-[180px]">
              {importedModel.fileName}
            </span>
            <button
              type="button"
              onClick={onClearImportedModel}
              className={`ml-1 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/10 text-white hover:bg-white/20'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              内置骨骼
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex h-10 items-center gap-2 rounded-xl border px-3.5 text-xs font-medium shadow-sm backdrop-blur-xl transition-all cursor-pointer ${glassBtn}`}
          >
            <Upload className="h-3.5 w-3.5 text-sky-500" />
            <span className="hidden sm:inline">导入 .glb/.gltf 模型</span>
            <span className="sm:hidden">导入模型</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleTheme}
          title={isDark ? '切换浅灰医学背景' : '切换深空暗黑背景'}
          className={`flex h-10 w-10 items-center justify-center rounded-xl border shadow-sm backdrop-blur-xl transition-all cursor-pointer ${glassBtn}`}
        >
          {isDark ? (
            <Sun className="h-4.5 w-4.5 text-amber-300" />
          ) : (
            <Moon className="h-4.5 w-4.5 text-slate-600" />
          )}
        </button>
      </div>
    </header>
  );
};
