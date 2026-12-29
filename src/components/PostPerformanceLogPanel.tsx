import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Flame,
  Info,
  Save,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  evaluatePostPerformanceLog,
  type BrandBrain,
  type ContentPostPerformanceLog,
  type ContentQueueItem,
  type PostPerformanceStatus,
} from '../shared/marketingTypes';

interface PostPerformanceLogPanelProps {
  activeBrand: BrandBrain;
  queueItems: ContentQueueItem[];
  canEdit?: boolean;
  onUpdateQueueItem?: (item: ContentQueueItem) => void;
  onNotify: (message: string) => void;
}

interface DraftKpiForm {
  views: string;
  holdRate3sPct: string;
  saveRatePct: string;
  commentRatePct: string;
  ctrPct: string;
  notes: string;
}

function parseOptionalNum(val: string): number | undefined {
  const cleaned = val.trim().replace(',', '.');
  if (!cleaned) return undefined;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return n;
}

function statusBadgeMeta(status: PostPerformanceStatus): {
  label: string;
  className: string;
  dotClass: string;
} {
  if (status === 'winning') {
    return {
      label: 'Winning Content',
      className: 'bg-[#E6F4F0] text-[#1A7A62] border-[#B7DFD3]',
      dotClass: 'bg-[#1A7A62]',
    };
  }
  if (status === 'underperform') {
    return {
      label: 'Underperform',
      className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
      dotClass: 'bg-[#DC2626]',
    };
  }
  return {
    label: 'Average',
    className: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    dotClass: 'bg-[#D97706]',
  };
}

export function PostPerformanceLogPanel({
  activeBrand,
  queueItems,
  canEdit = true,
  onUpdateQueueItem,
  onNotify,
}: PostPerformanceLogPanelProps) {
  const [scopeFilter, setScopeFilter] = useState<'published' | 'all'>('published');
  const [statusFilter, setStatusFilter] = useState<'all' | PostPerformanceStatus | 'unlogged'>(
    'all'
  );
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftKpiForm>({
    views: '',
    holdRate3sPct: '',
    saveRatePct: '',
    commentRatePct: '',
    ctrPct: '',
    notes: '',
  });

  const brandKey = activeBrand.brandName.trim().toLowerCase();

  const brandQueueItems = useMemo(() => {
    return queueItems
      .filter((q) => q.brandName.trim().toLowerCase() === brandKey)
      .sort((a, b) => {
        const aLogged = a.postPerformance?.loggedAt || '';
        const bLogged = b.postPerformance?.loggedAt || '';
        if (aLogged && !bLogged) return -1;
        if (!aLogged && bLogged) return 1;
        if (a.status === 'Published' && b.status !== 'Published') return -1;
        if (a.status !== 'Published' && b.status === 'Published') return 1;
        return (b.publishedAt || b.scheduledFor || b.updatedAt).localeCompare(
          a.publishedAt || a.scheduledFor || a.updatedAt
        );
      });
  }, [queueItems, brandKey]);

  const publishedCount = useMemo(
    () => brandQueueItems.filter((q) => q.status === 'Published').length,
    [brandQueueItems]
  );

  // Auto-switch to "all" view if brand has no Published items yet so users can still log immediately
  const effectiveScope = publishedCount === 0 ? 'all' : scopeFilter;

  const scopedItems = useMemo(() => {
    const base =
      effectiveScope === 'published'
        ? brandQueueItems.filter((q) => q.status === 'Published' || Boolean(q.postPerformance))
        : brandQueueItems;
    if (statusFilter === 'all') return base;
    if (statusFilter === 'unlogged') return base.filter((q) => !q.postPerformance);
    return base.filter((q) => q.postPerformance?.status === statusFilter);
  }, [brandQueueItems, effectiveScope, statusFilter]);

  const stats = useMemo(() => {
    let logged = 0;
    let winning = 0;
    let average = 0;
    let underperform = 0;
    for (const item of brandQueueItems) {
      if (!item.postPerformance) continue;
      logged += 1;
      if (item.postPerformance.status === 'winning') winning += 1;
      else if (item.postPerformance.status === 'underperform') underperform += 1;
      else average += 1;
    }
    return { logged, winning, average, underperform };
  }, [brandQueueItems]);

  const liveEvaluation = useMemo(
    () =>
      evaluatePostPerformanceLog({
        views: parseOptionalNum(draft.views),
        holdRate3sPct: parseOptionalNum(draft.holdRate3sPct),
        saveRatePct: parseOptionalNum(draft.saveRatePct),
        commentRatePct: parseOptionalNum(draft.commentRatePct),
        ctrPct: parseOptionalNum(draft.ctrPct),
      }),
    [draft]
  );

  function openEditor(item: ContentQueueItem) {
    const pp = item.postPerformance;
    setEditingItemId(item.id);
    setDraft({
      views: pp?.views !== undefined ? String(pp.views) : '',
      holdRate3sPct: pp?.holdRate3sPct !== undefined ? String(pp.holdRate3sPct) : '',
      saveRatePct: pp?.saveRatePct !== undefined ? String(pp.saveRatePct) : '',
      commentRatePct: pp?.commentRatePct !== undefined ? String(pp.commentRatePct) : '',
      ctrPct: pp?.ctrPct !== undefined ? String(pp.ctrPct) : '',
      notes: pp?.notes || '',
    });
  }

  function handleSaveLog(item: ContentQueueItem) {
    if (!onUpdateQueueItem) return;
    const views = parseOptionalNum(draft.views);
    const holdRate3sPct = parseOptionalNum(draft.holdRate3sPct);
    const saveRatePct = parseOptionalNum(draft.saveRatePct);
    const commentRatePct = parseOptionalNum(draft.commentRatePct);
    const ctrPct = parseOptionalNum(draft.ctrPct);

    if (
      views === undefined &&
      holdRate3sPct === undefined &&
      saveRatePct === undefined &&
      commentRatePct === undefined &&
      ctrPct === undefined
    ) {
      onNotify('Isi minimal 1 angka KPI (misalnya 3s Hold Rate, Save Rate, Comment Rate, atau CTR).');
      return;
    }

    const evaluation = evaluatePostPerformanceLog({
      views,
      holdRate3sPct,
      saveRatePct,
      commentRatePct,
      ctrPct,
    });

    const postPerformance: ContentPostPerformanceLog = {
      ...(views !== undefined ? { views: Math.round(views) } : {}),
      ...(holdRate3sPct !== undefined ? { holdRate3sPct: Number(holdRate3sPct.toFixed(2)) } : {}),
      ...(saveRatePct !== undefined ? { saveRatePct: Number(saveRatePct.toFixed(2)) } : {}),
      ...(commentRatePct !== undefined
        ? { commentRatePct: Number(commentRatePct.toFixed(2)) }
        : {}),
      ...(ctrPct !== undefined ? { ctrPct: Number(ctrPct.toFixed(2)) } : {}),
      status: evaluation.status,
      autoEvaluatedReason: evaluation.reason,
      ...(draft.notes.trim() ? { notes: draft.notes.trim().slice(0, 500) } : {}),
      loggedAt: new Date().toISOString(),
    };

    onUpdateQueueItem({
      ...item,
      postPerformance,
      updatedAt: new Date().toISOString(),
    });
    setEditingItemId(null);
    onNotify(
      `Log KPI "${item.title.slice(0, 42)}" tersimpan (${statusBadgeMeta(evaluation.status).label}) — otomatis masuk Memori Feedback Loop ke Agen 02 & Agen 03.`
    );
  }

  function handleClearLog(item: ContentQueueItem) {
    if (!onUpdateQueueItem) return;
    const { postPerformance: _removed, ...rest } = item;
    onUpdateQueueItem({
      ...rest,
      updatedAt: new Date().toISOString(),
    });
    if (editingItemId === item.id) setEditingItemId(null);
    onNotify('Log KPI konten dihapus.');
  }

  return (
    <div className="space-y-4">
      {/* Header & FLSR Loop Explanation */}
      <div className="bg-white border border-[#DDD4C7] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#1A7A62]">
              <ClipboardList className="w-3.5 h-3.5" />
              <span>FLSR Post-Publish Feedback Loop · {activeBrand.brandName}</span>
            </div>
            <h3 className="text-base font-bold text-[#162A47] mt-1">
              Log Riset &amp; Evaluasi Performa Konten Pasca-Tayang
            </h3>
            <p className="text-xs text-[#475569] mt-1 max-w-2xl leading-relaxed">
              Catat KPI nyata konten yang sudah tayang (<strong>3s Hold Rate</strong>,{' '}
              <strong>Save Rate</strong>, <strong>Comment Rate</strong>, <strong>CTR</strong>).
              Sistem otomatis menandai <strong>Winning Content</strong> vs{' '}
              <strong>Underperform</strong>, lalu menyuplai polanya langsung ke{' '}
              <strong>Market Researcher (Agen 02)</strong>, <strong>Copywriter (Agen 03)</strong>,
              dan <strong>Research Radar</strong> saat membuat kampanye baru.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E6F4F0] border border-[#B7DFD3] text-[11px] font-semibold text-[#1A7A62]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>
              {stats.winning > 0 || stats.underperform > 0
                ? `Feedback Loop Aktif (${stats.winning} Winning · ${stats.underperform} Underperform)`
                : 'Catat 1+ konten untuk aktifkan Feedback Loop'}
            </span>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5]">
            <p className="text-[11px] font-semibold text-[#64748B]">Konten Terlog</p>
            <p className="text-xl font-bold text-[#162A47] mt-0.5 tabular-nums">{stats.logged}</p>
            <p className="text-[10px] text-[#64748B]">dari {brandQueueItems.length} item antrean</p>
          </div>
          <div className="p-3 rounded-lg bg-[#E6F4F0]/60 border border-[#B7DFD3]">
            <p className="text-[11px] font-semibold text-[#1A7A62] flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              <span>Winning Content</span>
            </p>
            <p className="text-xl font-bold text-[#1A7A62] mt-0.5 tabular-nums">{stats.winning}</p>
            <p className="text-[10px] text-[#1A7A62]/80">Pola hook direplikasi AI</p>
          </div>
          <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FDE68A]">
            <p className="text-[11px] font-semibold text-[#B45309] flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Average</span>
            </p>
            <p className="text-xl font-bold text-[#B45309] mt-0.5 tabular-nums">{stats.average}</p>
            <p className="text-[10px] text-[#B45309]/80">Stabil, bisa dipoles</p>
          </div>
          <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA]">
            <p className="text-[11px] font-semibold text-[#B91C1C] flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>Underperform</span>
            </p>
            <p className="text-xl font-bold text-[#B91C1C] mt-0.5 tabular-nums">
              {stats.underperform}
            </p>
            <p className="text-[10px] text-[#B91C1C]/80">Hook lemah dihindari AI</p>
          </div>
        </div>

        {/* Auto-Classification Threshold Reference */}
        <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5] text-[11px] text-[#475569]">
          <Info className="w-3.5 h-3.5 text-[#162A47] shrink-0" />
          <span className="font-semibold text-[#162A47]">Ambang Target Otomatis:</span>
          <span>3s Hold ≥ 55%</span>
          <span>·</span>
          <span>Save Rate ≥ 3%</span>
          <span>·</span>
          <span>Comment Rate ≥ 1%</span>
          <span>·</span>
          <span>CTR ≥ 2%</span>
          <span className="text-[#64748B]">
            (≥2 target tembus = Winning · Hold &lt;35% tanpa target tembus = Underperform)
          </span>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="inline-flex p-0.5 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
            <button
              type="button"
              onClick={() => setScopeFilter('published')}
              disabled={publishedCount === 0}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors disabled:opacity-50 ${
                effectiveScope === 'published'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              Sudah Tayang ({publishedCount})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                effectiveScope === 'all'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              Semua Konten ({brandQueueItems.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'winning', label: 'Winning' },
                { id: 'average', label: 'Average' },
                { id: 'underperform', label: 'Underperform' },
                { id: 'unlogged', label: 'Belum Dilog' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md border transition-colors ${
                  statusFilter === f.id
                    ? 'bg-[#1A7A62] text-white border-[#1A7A62]'
                    : 'bg-white text-[#475569] border-[#DDD4C7] hover:bg-[#FAF6F0]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Performance Table / Cards */}
      {scopedItems.length === 0 ? (
        <div className="bg-white border border-[#DDD4C7] rounded-xl p-8 text-center text-xs text-[#64748B]">
          Belum ada konten yang cocok dengan filter ini untuk brand{' '}
          <strong className="text-[#162A47]">{activeBrand.brandName}</strong>.
        </div>
      ) : (
        <div className="space-y-3">
          {scopedItems.slice(0, 40).map((item) => {
            const pp = item.postPerformance;
            const isEditing = editingItemId === item.id;
            const badge = pp ? statusBadgeMeta(pp.status) : null;
            const liveBadge = isEditing ? statusBadgeMeta(liveEvaluation.status) : null;

            return (
              <div
                key={item.id}
                className="bg-white border border-[#DDD4C7] rounded-xl p-4 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-[#FAF6F0] text-[#162A47] border border-[#E6DFD5]">
                        {item.channel}
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-600">
                        {item.status}
                      </span>
                      {badge ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded border ${badge.className}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dotClass}`} />
                          {badge.label}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded bg-slate-50 text-slate-400 border border-slate-200">
                          Belum Dilog
                        </span>
                      )}
                      <span className="text-[11px] text-[#64748B] font-mono">
                        {item.publishedAt
                          ? `Tayang ${item.publishedAt.slice(0, 10)}`
                          : item.scheduledFor}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#162A47] leading-snug">{item.title}</h4>
                    {pp && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                        {pp.views !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] font-mono text-[#162A47]">
                            Views: <strong>{pp.views.toLocaleString('id-ID')}</strong>
                          </span>
                        )}
                        {pp.holdRate3sPct !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] font-mono text-[#162A47]">
                            3s Hold: <strong>{pp.holdRate3sPct}%</strong>
                          </span>
                        )}
                        {pp.saveRatePct !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] font-mono text-[#162A47]">
                            Save: <strong>{pp.saveRatePct}%</strong>
                          </span>
                        )}
                        {pp.commentRatePct !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] font-mono text-[#162A47]">
                            Comment: <strong>{pp.commentRatePct}%</strong>
                          </span>
                        )}
                        {pp.ctrPct !== undefined && (
                          <span className="px-2 py-0.5 rounded bg-[#FAF6F0] border border-[#E6DFD5] font-mono text-[#162A47]">
                            CTR: <strong>{pp.ctrPct}%</strong>
                          </span>
                        )}
                      </div>
                    )}
                    {pp?.autoEvaluatedReason && (
                      <p className="text-[11px] text-[#475569]">{pp.autoEvaluatedReason}</p>
                    )}
                    {pp?.notes && (
                      <p className="text-[11px] text-[#64748B] italic">Catatan: {pp.notes}</p>
                    )}
                  </div>

                  {canEdit && onUpdateQueueItem && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => openEditor(item)}
                          className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-[#162A47] hover:bg-[#1E3A63] text-white transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{pp ? 'Edit KPI' : 'Catat KPI'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingItemId(null)}
                          className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold rounded-lg border border-[#DDD4C7] text-[#475569] hover:bg-[#FAF6F0]"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Tutup</span>
                        </button>
                      )}
                      {pp && !isEditing && (
                        <button
                          type="button"
                          onClick={() => handleClearLog(item)}
                          title="Hapus Log KPI konten ini"
                          className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#E6DFD5] text-[#64748B] hover:text-[#B91C1C] hover:border-[#FECACA]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Inline KPI Input Form */}
                {isEditing && (
                  <div className="pt-3 border-t border-[#E6DFD5] space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Views
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder="cth: 12500"
                          value={draft.views}
                          onChange={(e) => setDraft((prev) => ({ ...prev, views: e.target.value }))}
                          className="w-full h-9 px-2.5 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          3s Hold Rate (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          placeholder="Target ≥ 55"
                          value={draft.holdRate3sPct}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, holdRate3sPct: e.target.value }))
                          }
                          className="w-full h-9 px-2.5 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Save Rate (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          placeholder="Target ≥ 3"
                          value={draft.saveRatePct}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, saveRatePct: e.target.value }))
                          }
                          className="w-full h-9 px-2.5 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Comment Rate (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          placeholder="Target ≥ 1"
                          value={draft.commentRatePct}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, commentRatePct: e.target.value }))
                          }
                          className="w-full h-9 px-2.5 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          CTR (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          max="100"
                          placeholder="Target ≥ 2"
                          value={draft.ctrPct}
                          onChange={(e) =>
                            setDraft((prev) => ({ ...prev, ctrPct: e.target.value }))
                          }
                          className="w-full h-9 px-2.5 text-xs font-mono text-[#162A47] bg-[#FAF6F0]/60 border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                        Catatan Pelajaran / Pola Hook (Opsional — ikut dibaca Agen 02 &amp; Agen 03)
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        placeholder="cth: Hook masalah langsung + teks besar di detik 1 menahan penonton, komentar ramai nanya harga"
                        value={draft.notes}
                        onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                        className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                      />
                    </div>

                    {/* Live Auto-Classification Preview */}
                    {liveBadge && (
                      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#FAF6F0] border border-[#E6DFD5]">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-semibold text-[#475569]">Prediksi Status:</span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded border ${liveBadge.className}`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {liveBadge.label}
                          </span>
                          <span className="text-[11px] text-[#475569]">
                            {liveEvaluation.reason}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSaveLog(item)}
                          className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-bold rounded-lg bg-[#1A7A62] hover:bg-[#14634F] text-white transition-colors"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>Simpan Log KPI</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
