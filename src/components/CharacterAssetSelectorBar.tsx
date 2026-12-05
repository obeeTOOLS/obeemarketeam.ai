import { Check, Copy, Info, UserCheck, Users } from 'lucide-react';
import { useState } from 'react';
import type { BrandCharacterAsset } from '../shared/marketingTypes';

interface CharacterAssetSelectorBarProps {
  characters?: BrandCharacterAsset[];
  selectedCharacterId: string;
  onSelectCharacterId: (id: string) => void;
  contextHint?: 'photo' | 'broll' | 'photo-to-video';
  theme?: 'light' | 'dark';
}

export function CharacterAssetSelectorBar({
  characters,
  selectedCharacterId,
  onSelectCharacterId,
  contextHint = 'photo',
  theme = 'light',
}: CharacterAssetSelectorBarProps) {
  const [copiedDna, setCopiedDna] = useState(false);
  const isDark = theme === 'dark';
  const list = Array.isArray(characters) ? characters : [];
  const selected = list.find((c) => c.id === selectedCharacterId) ?? null;

  const hintText =
    contextHint === 'broll'
      ? 'Prompt B-Roll manusia akan mengunci wajah & gaya busana karakter ini.'
      : contextHint === 'photo-to-video'
        ? 'Gerakan kamera & ekspresi akan mengunci identitas wajah karakter ini agar tidak morphing.'
        : 'Prompt foto manusia akan otomatis menyertakan Character DNA & arahan lampiran foto referensi.';

  async function handleCopyDna() {
    if (!selected?.dnaPromptEn) return;
    try {
      await navigator.clipboard.writeText(selected.dnaPromptEn);
      setCopiedDna(true);
      setTimeout(() => setCopiedDna(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  }

  if (list.length === 0) {
    return (
      <div
        className={`flex items-start gap-2.5 px-3.5 py-2.5 border rounded-lg text-xs ${
          isDark
            ? 'bg-white/5 border-white/10 text-slate-300'
            : 'bg-[#FAF6F0] border-[#E6DFD5] text-[#64748B]'
        }`}
      >
        <Users
          className={`w-4 h-4 shrink-0 mt-0.5 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`}
        />
        <p className="leading-relaxed">
          <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#162A47]'}`}>
            Pengunci Karakter (Opsional):
          </span>{' '}
          Belum ada karakter tersimpan di Brand Brain ini. Tambahkan 1–3 foto diri/talenta di menu{' '}
          <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#162A47]'}`}>
            Brand Brain → Karakter / Talenta Tetap
          </span>{' '}
          agar wajah manusia konsisten di setiap prompt foto &amp; video.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`p-3.5 border rounded-xl space-y-2.5 ${
        isDark
          ? 'bg-white/[0.04] border-white/10'
          : 'bg-[#FAF6F0] border-[#E6DFD5]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <UserCheck
            className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`}
          />
          <span className={`text-xs font-bold ${isDark ? 'text-white' : 'text-[#162A47]'}`}>
            Pengunci Karakter (Character Asset)
          </span>
          {selected && (
            <span
              className={`text-[11px] font-semibold ${
                isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
              }`}
            >
              · Aktif: {selected.name}
            </span>
          )}
        </div>
        <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-[#64748B]'}`}>
          {hintText}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onSelectCharacterId('')}
          className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            !selected
              ? isDark
                ? 'bg-[#E87D1E] text-white border-[#E87D1E]'
                : 'bg-[#162A47] text-white border-[#162A47]'
              : isDark
                ? 'bg-white/5 text-slate-300 border-white/15 hover:bg-white/10'
                : 'bg-white text-[#475569] border-[#DDD4C7] hover:border-[#162A47]'
          }`}
        >
          Tanpa Karakter (Default)
        </button>

        {list.map((char) => {
          const isActive = char.id === selectedCharacterId;
          return (
            <button
              key={char.id}
              type="button"
              onClick={() => onSelectCharacterId(isActive ? '' : char.id)}
              className={`inline-flex items-center gap-2 min-h-[38px] pl-1.5 pr-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                isActive
                  ? 'bg-[#1A7A62] text-white border-[#1A7A62] shadow-xs'
                  : isDark
                    ? 'bg-white/5 text-slate-200 border-white/15 hover:border-[#5EEAD4]/60'
                    : 'bg-white text-[#162A47] border-[#DDD4C7] hover:border-[#1A7A62]'
              }`}
            >
              {char.thumbnailDataUrl ? (
                <img
                  src={char.thumbnailDataUrl}
                  alt={char.name}
                  className="w-6 h-6 rounded-md object-cover shrink-0 border border-black/15"
                />
              ) : (
                <span
                  className={`w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0 ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : isDark
                        ? 'bg-white/10 text-slate-200'
                        : 'bg-[#EFE8DC] text-[#162A47]'
                  }`}
                >
                  {char.name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="truncate max-w-[160px]">{char.name}</span>
              {char.roleLabel && (
                <span
                  className={`hidden sm:inline text-[10px] font-normal truncate max-w-[110px] ${
                    isActive
                      ? 'text-white/80'
                      : isDark
                        ? 'text-slate-400'
                        : 'text-[#64748B]'
                  }`}
                >
                  · {char.roleLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {selected && (
        <div
          className={`flex flex-col sm:flex-row sm:items-start justify-between gap-2.5 pt-2 border-t text-xs ${
            isDark ? 'border-white/10' : 'border-[#E6DFD5]'
          }`}
        >
          <div className={`min-w-0 space-y-1 ${isDark ? 'text-slate-300' : 'text-[#475569]'}`}>
            <p className="leading-relaxed">
              <span className={`font-semibold ${isDark ? 'text-white' : 'text-[#162A47]'}`}>
                DNA Terkunci:
              </span>{' '}
              {selected.dnaSummaryId || selected.dnaPromptEn}
            </p>
            <p
              className={`flex items-start gap-1.5 text-[11px] ${
                isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'
              }`}
            >
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {selected.flowIngredientTip}
                {selected.referenceHint ? ` (Folder/File referensi: ${selected.referenceHint})` : ''}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyDna}
            className={`inline-flex items-center justify-center gap-1.5 h-8 px-2.5 text-[11px] font-semibold border rounded-lg shrink-0 ${
              isDark
                ? 'text-white bg-white/10 border-white/15 hover:bg-white/15'
                : 'text-[#162A47] bg-white border-[#DDD4C7] hover:border-[#162A47]'
            }`}
          >
            {copiedDna ? (
              <>
                <Check className={`w-3.5 h-3.5 ${isDark ? 'text-[#5EEAD4]' : 'text-[#1A7A62]'}`} />
                <span>DNA Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin DNA (EN)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
