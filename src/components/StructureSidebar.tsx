import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Search, X } from 'lucide-react';
import { ANATOMY_STRUCTURES, REGION_META } from '../data/anatomyData';
import type { AnatomyRegion, ImportedModelInfo, SceneTheme } from '../types/anatomy';

interface StructureSidebarProps {
  open: boolean;
  onClose: () => void;
  theme: SceneTheme;
  selectedId: string | null;
  onSelectBone: (id: string) => void;
  importedModel: ImportedModelInfo | null;
  selectedMeshName: string | null;
  onSelectMeshName: (meshName: string) => void;
  showThoracicExtension: boolean;
}

const REGION_ORDER: AnatomyRegion[] = [
  'lumbar',
  'sacrum',
  'disc',
  'thoracic',
  'coccyx',
  'joint',
  'pelvis',
];

export const StructureSidebar: React.FC<StructureSidebarProps> = ({
  open,
  onClose,
  theme,
  selectedId,
  onSelectBone,
  importedModel,
  selectedMeshName,
  onSelectMeshName,
  showThoracicExtension,
}) => {
  const [query, setQuery] = useState('');
  const [collapsed, setCollapsed] = useState<Partial<Record<AnatomyRegion, boolean>>>({
    pelvis: false,
    disc: false,
  });

  const isDark = theme === 'dark';

  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    return REGION_ORDER.map((region) => {
      const items = ANATOMY_STRUCTURES.filter((item) => {
        if (item.region !== region) return false;
        if (region === 'thoracic' && !showThoracicExtension) return false;
        if (!q) return true;
        return (
          item.code.toLowerCase().includes(q) ||
          item.nameZh.toLowerCase().includes(q) ||
          item.pinyin.toLowerCase().includes(q) ||
          item.nameEn.toLowerCase().includes(q)
        );
      });
      return { region, items };
    }).filter((g) => g.items.length > 0);
  }, [query, showThoracicExtension]);

  const filteredMeshes = useMemo(() => {
    if (!importedModel) return [];
    const q = query.trim().toLowerCase();
    if (!q) return importedModel.meshNames;
    return importedModel.meshNames.filter((m) => m.toLowerCase().includes(q));
  }, [importedModel, query]);

  if (!open) return null;

  const handlePickBone = (id: string) => {
    onSelectBone(id);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose();
    }
  };

  const handlePickMesh = (name: string) => {
    onSelectMeshName(name);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile / iPad Portrait tap-outside backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-30 bg-slate-950/35 backdrop-blur-[2px] lg:hidden"
      />

      <aside
        className={`fixed left-3 top-[calc(3.55rem+env(safe-area-inset-top))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex w-[272px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-2xl transition-all sm:left-4 sm:top-[calc(4.15rem+env(safe-area-inset-top))] lg:z-20 lg:left-5 lg:top-[68px] lg:bottom-[106px] lg:w-[264px] lg:shadow-xl ${
          isDark
            ? 'border-white/14 bg-slate-900/90 text-slate-100 shadow-black/50 lg:bg-slate-900/78'
            : 'border-slate-200/90 bg-white/94 text-slate-800 shadow-slate-900/14 lg:bg-white/84'
        }`}
      >
      {/* Header & Search */}
      <div
        className={`border-b px-3.5 py-3 ${
          isDark ? 'border-white/10' : 'border-slate-200/80'
        }`}
      >
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-semibold tracking-wide uppercase">
              {importedModel ? '模型网格列表' : '解剖结构导航'}
            </h2>
            <p className={`text-[10.5px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              {importedModel
                ? `共识别 ${importedModel.meshNames.length} 个独立网格`
                : '点击任意骨骼聚焦并查看读音'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1 transition-colors cursor-pointer ${
              isDark ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
            }`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative">
          <Search
            className={`pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${
              isDark ? 'text-slate-400' : 'text-slate-400'
            }`}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={importedModel ? '搜索 Mesh 名称...' : '搜 L1–L5、S1–S5、骶、髂...'}
            className={`w-full rounded-xl border py-1.5 pl-8 pr-3 text-xs outline-none transition-colors ${
              isDark
                ? 'border-white/10 bg-slate-950/60 text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60'
                : 'border-slate-200 bg-slate-50/80 text-slate-800 placeholder:text-slate-400 focus:border-sky-500/60'
            }`}
          />
        </div>
      </div>

      {/* Scrollable List */}
      <div className="bonesight-scroll flex-1 overflow-y-auto px-2.5 py-2.5">
        {importedModel ? (
          <div className="space-y-1">
            {filteredMeshes.map((name) => {
              const active = selectedMeshName === name;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => handlePickMesh(name)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                    active
                      ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                      : isDark
                        ? 'text-slate-200 hover:bg-white/8'
                        : 'text-slate-700 hover:bg-slate-100/90'
                  }`}
                >
                  <span className="truncate font-mono text-[11px]">{name}</span>
                </button>
              );
            })}
            {filteredMeshes.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-400">未找到匹配的网格</p>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {grouped.map(({ region, items }) => {
              const meta = REGION_META[region];
              const isCollapsed = !!collapsed[region] && !query.trim();
              const isCore = region === 'lumbar' || region === 'sacrum';

              return (
                <div key={region}>
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsed((prev) => ({ ...prev, [region]: !prev[region] }))
                    }
                    className={`mb-1 flex w-full items-center justify-between rounded-lg px-2 py-1 text-left transition-colors cursor-pointer ${
                      isDark ? 'hover:bg-white/6' : 'hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      <span
                        className={`text-[11px] font-semibold ${
                          isCore
                            ? isDark
                              ? 'text-white'
                              : 'text-slate-900'
                            : isDark
                              ? 'text-slate-300'
                              : 'text-slate-600'
                        }`}
                      >
                        {meta.labelZh}
                      </span>
                    </div>
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </button>

                  {!isCollapsed && (
                    <div
                      className={
                        isCore
                          ? 'grid grid-cols-5 gap-1 px-1 pb-1'
                          : 'space-y-0.5 pl-1'
                      }
                    >
                      {items.map((item) => {
                        const active = selectedId === item.id;
                        if (isCore) {
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => handlePickBone(item.id)}
                              title={`${item.nameZh} (${item.pinyin})`}
                              className={`flex flex-col items-center justify-center rounded-xl border py-2 text-center transition-all cursor-pointer ${
                                active
                                  ? 'border-sky-400 bg-sky-500 text-white shadow-md shadow-sky-500/30 scale-[1.03]'
                                  : isDark
                                    ? 'border-white/10 bg-white/5 text-slate-200 hover:border-sky-400/50 hover:bg-sky-500/15'
                                    : 'border-slate-200/90 bg-slate-50/90 text-slate-700 hover:border-sky-400 hover:bg-sky-50'
                              }`}
                            >
                              <span className="font-mono text-xs font-bold">{item.code}</span>
                              <span
                                className={`mt-0.5 text-[9px] leading-none ${
                                  active
                                    ? 'text-sky-100'
                                    : isDark
                                      ? 'text-slate-400'
                                      : 'text-slate-500'
                                }`}
                              >
                                {region === 'lumbar' ? '腰椎' : '骶椎'}
                              </span>
                            </button>
                          );
                        }

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => handlePickBone(item.id)}
                            className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-all cursor-pointer ${
                              active
                                ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                                : isDark
                                  ? 'text-slate-200 hover:bg-white/8'
                                  : 'text-slate-700 hover:bg-slate-100/90'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`font-mono text-[10.5px] font-semibold shrink-0 ${
                                  active
                                    ? 'text-sky-100'
                                    : isDark
                                      ? 'text-sky-400'
                                      : 'text-sky-600'
                                }`}
                              >
                                {item.code}
                              </span>
                              <span className="truncate">{item.nameZh}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
      </aside>
    </>
  );
};
