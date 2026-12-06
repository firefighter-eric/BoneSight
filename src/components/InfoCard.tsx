import React from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Compass,
  MapPin,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { ANATOMY_MAP, REGION_META } from '../data/anatomyData';
import type { AnatomyStructure, SceneTheme, SelectedMeshFallback } from '../types/anatomy';
import { speakText } from '../utils/speech';

const SPINE_STEP_ORDER = [
  'T11',
  'T12',
  'L1',
  'L2',
  'L3',
  'L4',
  'L5',
  'S1',
  'S2',
  'S3',
  'S4',
  'S5',
  'coccyx',
];

interface InfoCardProps {
  structure: AnatomyStructure | null;
  customMesh: SelectedMeshFallback | null;
  theme: SceneTheme;
  onClose: () => void;
  onSelectBone: (id: string) => void;
}

export const InfoCard: React.FC<InfoCardProps> = ({
  structure,
  customMesh,
  theme,
  onClose,
  onSelectBone,
}) => {
  const isDark = theme === 'dark';

  if (!structure && !customMesh) return null;

  if (customMesh && !structure) {
    return (
      <aside
        className={`fixed right-4 top-[68px] z-20 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border p-4 shadow-2xl backdrop-blur-2xl sm:right-5 ${
          isDark
            ? 'border-white/12 bg-slate-900/82 text-slate-100'
            : 'border-slate-200/90 bg-white/88 text-slate-800'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-sky-500">
              GLB MESH
            </span>
            <h3 className="mt-1.5 break-all text-base font-bold">{customMesh.meshName}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
              isDark ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className={`mt-3 text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          已选中外部高精度模型中的独立网格节点。若将网格命名为标准解剖代码（如{' '}
          <code className="font-mono text-sky-500">L1–L5</code>、
          <code className="font-mono text-sky-500">S1–S5</code>、
          <code className="font-mono text-sky-500">Sacrum</code>、
          <code className="font-mono text-sky-500">Ilium_L</code>），系统会自动关联中文读音与科普卡片。
        </p>
      </aside>
    );
  }

  if (!structure) return null;

  const regionMeta = REGION_META[structure.region];
  const stepIdx = SPINE_STEP_ORDER.indexOf(structure.id);
  const prevId = stepIdx > 0 ? SPINE_STEP_ORDER[stepIdx - 1] : null;
  const nextId =
    stepIdx >= 0 && stepIdx < SPINE_STEP_ORDER.length - 1
      ? SPINE_STEP_ORDER[stepIdx + 1]
      : null;

  return (
    <aside
      className={`fixed right-4 top-[68px] z-20 flex max-h-[calc(100vh-190px)] w-[336px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-2xl sm:right-5 ${
        isDark
          ? 'border-white/14 bg-slate-900/84 text-slate-100 shadow-black/50'
          : 'border-slate-200/90 bg-white/88 text-slate-800 shadow-slate-900/10'
      }`}
    >
      {/* Top Hero Header */}
      <div
        className={`relative border-b px-4 pt-4 pb-3.5 ${
          isDark ? 'border-white/10 bg-gradient-to-br from-sky-500/12 to-transparent' : 'border-slate-200/80 bg-gradient-to-br from-sky-50/90 to-transparent'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded-lg bg-sky-500 px-2 py-0.5 font-mono text-xs font-bold text-white shadow-sm shadow-sky-500/30">
              {structure.code}
            </span>
            <span
              className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[10.5px] font-medium ${regionMeta.badgeColor}`}
            >
              {structure.shortTag}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="关闭信息卡片"
            className={`rounded-lg p-1 transition-colors cursor-pointer ${
              isDark ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-200/70 text-slate-500'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Chinese Name + Pinyin Pronunciation Box */}
        <div className="mt-2.5 flex items-end justify-between gap-2">
          <div>
            <h3 className="text-xl font-bold tracking-tight">{structure.nameZh}</h3>
            <p
              className={`mt-0.5 font-mono text-[13px] font-medium tracking-wide ${
                isDark ? 'text-sky-300' : 'text-sky-700'
              }`}
            >
              {structure.pinyin}
            </p>
          </div>

          <button
            type="button"
            onClick={() => speakText(structure.nameZh.replace(/\(.*?\)/g, ''), 'zh-CN')}
            title="点击朗读中文读音"
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-all cursor-pointer active:scale-95 ${
              isDark
                ? 'border-sky-400/35 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                : 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
            }`}
          >
            <Volume2 className="h-3.5 w-3.5" />
            读音
          </button>
        </div>

        {/* Tricky Medical Character Pronunciation Pill */}
        {structure.keyPronunciation && (
          <div
            className={`mt-2.5 flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] ${
              isDark
                ? 'bg-amber-500/12 text-amber-200 border border-amber-400/25'
                : 'bg-amber-50 text-amber-800 border border-amber-200/90'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
            <span className="font-medium">重点正音：{structure.keyPronunciation}</span>
          </div>
        )}

        {/* English & Latin */}
        <div className={`mt-2.5 flex flex-col text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          <span className="font-medium">{structure.nameEn}</span>
          <span className="italic opacity-80">{structure.latin}</span>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="bonesight-scroll flex-1 space-y-3.5 overflow-y-auto px-4 py-3.5 text-xs leading-relaxed">
        {/* Location */}
        <div>
          <div
            className={`mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <MapPin className="h-3.5 w-3.5 text-sky-500" />
            解剖定位
          </div>
          <p className={isDark ? 'text-slate-200' : 'text-slate-700'}>{structure.location}</p>
        </div>

        {/* Biomechanics & Function */}
        <div>
          <div
            className={`mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            <Compass className="h-3.5 w-3.5 text-emerald-500" />
            承重与生物力学功能
          </div>
          <p className={isDark ? 'text-slate-200' : 'text-slate-700'}>{structure.function}</p>
        </div>

        {/* Key Landmarks */}
        <div>
          <div
            className={`mb-1.5 text-[11px] font-semibold uppercase tracking-wide ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            关键骨性标志
          </div>
          <div className="flex flex-wrap gap-1.5">
            {structure.keyLandmarks.map((mark) => (
              <span
                key={mark}
                className={`rounded-lg border px-2 py-0.5 text-[11px] ${
                  isDark
                    ? 'border-white/10 bg-white/5 text-slate-200'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {mark}
              </span>
            ))}
          </div>
        </div>

        {/* Clinical Note */}
        <div
          className={`rounded-xl border p-3 ${
            isDark
              ? 'border-rose-400/20 bg-rose-500/10 text-rose-100'
              : 'border-rose-200/80 bg-rose-50/75 text-rose-950'
          }`}
        >
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-rose-500">
            <Activity className="h-3.5 w-3.5" />
            临床与疼痛关联
          </div>
          <p className="text-[11.5px] leading-relaxed opacity-90">{structure.clinicalNote}</p>
        </div>
      </div>

      {/* Footer Adjacent Spine Segment Stepper */}
      {(prevId || nextId) && (
        <div
          className={`grid grid-cols-2 gap-2 border-t px-3.5 py-2.5 ${
            isDark ? 'border-white/10 bg-slate-950/40' : 'border-slate-200/80 bg-slate-50/70'
          }`}
        >
          <button
            type="button"
            disabled={!prevId}
            onClick={() => prevId && onSelectBone(prevId)}
            className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-medium transition-all ${
              prevId
                ? isDark
                  ? 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 cursor-pointer'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer'
                : 'border-transparent opacity-35 cursor-not-allowed'
            }`}
          >
            <ChevronUp className="h-3.5 w-3.5" />
            {prevId ? `上节 ${ANATOMY_MAP[prevId]?.code}` : '已到最上节'}
          </button>

          <button
            type="button"
            disabled={!nextId}
            onClick={() => nextId && onSelectBone(nextId)}
            className={`flex items-center justify-center gap-1 rounded-xl border py-1.5 text-[11px] font-medium transition-all ${
              nextId
                ? isDark
                  ? 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 cursor-pointer'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer'
                : 'border-transparent opacity-35 cursor-not-allowed'
            }`}
          >
            {nextId ? `下节 ${ANATOMY_MAP[nextId]?.code}` : '已到最下节'}
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </aside>
  );
};
