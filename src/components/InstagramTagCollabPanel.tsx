import React, { useState } from 'react';
import { AtSign, ChevronDown, ChevronUp, Code2, Plus, Sparkles, Tag, Users, X } from 'lucide-react';
import {
  ContentQueueItem,
  InstagramUserTag,
  normalizeInstagramHandle,
} from '../shared/marketingTypes';

interface InstagramTagCollabPanelProps {
  item: ContentQueueItem;
  onChangeTags: (tags: InstagramUserTag[]) => void;
  onChangeCollaborators: (collaborators: string[]) => void;
  onInsertMentionsToCaption: (handles: string[]) => void;
}

const DEFAULT_TAG_COORDS: Array<{ x: number; y: number }> = [
  { x: 0.25, y: 0.72 },
  { x: 0.5, y: 0.72 },
  { x: 0.75, y: 0.72 },
  { x: 0.32, y: 0.54 },
  { x: 0.68, y: 0.54 },
  { x: 0.5, y: 0.36 },
  { x: 0.25, y: 0.36 },
  { x: 0.75, y: 0.36 },
  { x: 0.38, y: 0.82 },
  { x: 0.62, y: 0.82 },
];

export const InstagramTagCollabPanel: React.FC<InstagramTagCollabPanelProps> = ({
  item,
  onChangeTags,
  onChangeCollaborators,
  onInsertMentionsToCaption,
}) => {
  const userTags = item.instagramUserTags ?? [];
  const collaborators = item.instagramCollaborators ?? [];

  const [tagInput, setTagInput] = useState('');
  const [collabInput, setCollabInput] = useState('');
  const [showJsonPreview, setShowJsonPreview] = useState(false);

  const handleAddTags = () => {
    const rawParts = tagInput
      .split(/[\s,;\n]+/)
      .map((part) => normalizeInstagramHandle(part))
      .filter(Boolean);
    if (rawParts.length === 0) return;

    const existingSet = new Set(userTags.map((t) => t.username.toLowerCase()));
    const next = [...userTags];
    for (const username of rawParts) {
      if (next.length >= 20) break;
      const key = username.toLowerCase();
      if (existingSet.has(key)) continue;
      existingSet.add(key);
      const coord = DEFAULT_TAG_COORDS[next.length % DEFAULT_TAG_COORDS.length];
      next.push({ username, x: coord.x, y: coord.y });
    }
    onChangeTags(next);
    setTagInput('');
  };

  const handleRemoveTag = (username: string) => {
    onChangeTags(userTags.filter((t) => t.username.toLowerCase() !== username.toLowerCase()));
  };

  const handleAddCollaborators = () => {
    const rawParts = collabInput
      .split(/[\s,;\n]+/)
      .map((part) => normalizeInstagramHandle(part))
      .filter(Boolean);
    if (rawParts.length === 0) return;

    const existingSet = new Set(collaborators.map((c) => c.toLowerCase()));
    const next = [...collaborators];
    for (const handle of rawParts) {
      if (next.length >= 3) break;
      const key = handle.toLowerCase();
      if (existingSet.has(key)) continue;
      existingSet.add(key);
      next.push(handle);
    }
    onChangeCollaborators(next);
    setCollabInput('');
  };

  const handleRemoveCollaborator = (handle: string) => {
    onChangeCollaborators(
      collaborators.filter((c) => c.toLowerCase() !== handle.toLowerCase())
    );
  };

  const allHandles = Array.from(
    new Set([
      ...collaborators.map((c) => c.toLowerCase()),
      ...userTags.map((t) => t.username.toLowerCase()),
    ])
  ).map(
    (lower) =>
      collaborators.find((c) => c.toLowerCase() === lower) ||
      userTags.find((t) => t.username.toLowerCase() === lower)?.username ||
      lower
  );

  const missingInCaption = allHandles.filter(
    (handle) => !new RegExp(`@${handle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(item.body)
  );

  return (
    <div className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FFF4E8] border border-[#F59E3F]/40 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 text-[#E87D1E]" />
          </div>
          <div>
            <div className="text-xs font-bold text-[#162A47]">
              Tag Foto, Mention &amp; Undang Kolaborator (Instagram)
            </div>
            <p className="text-[11px] text-[#64748B]">
              Otomatis terkirim dalam JSON Webhook (<code className="font-mono text-[#162A47]">userTags</code> &amp;{' '}
              <code className="font-mono text-[#162A47]">collaborators</code>) untuk Make.com / Meta API.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missingInCaption.length > 0 && (
            <button
              type="button"
              onClick={() => onInsertMentionsToCaption(missingInCaption)}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#E87D1E]" />
              <span>Sisipkan {missingInCaption.length} @mention ke Caption</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowJsonPreview((prev) => !prev)}
            className="inline-flex items-center gap-1 h-8 px-2.5 text-[11px] font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg whitespace-nowrap"
          >
            <Code2 className="w-3.5 h-3.5 text-[#1A7A62]" />
            <span>Preview JSON</span>
            {showJsonPreview ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Column 1: Photo User Tags */}
        <div className="p-3.5 bg-[#FAF6F0]/70 border border-[#E6DFD5] rounded-lg space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ig-tag-people-input"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]"
            >
              <Tag className="w-3.5 h-3.5 text-[#E87D1E]" />
              <span>Tag Akun di Foto (Tag People)</span>
            </label>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              {userTags.length}/20
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <AtSign className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ig-tag-people-input"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTags();
                  }
                }}
                disabled={userTags.length >= 20}
                placeholder="saberspungli, desajunrejo..."
                className="w-full h-9 pl-8 pr-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none disabled:opacity-50"
              />
            </div>
            <button
              type="button"
              onClick={handleAddTags}
              disabled={!tagInput.trim() || userTags.length >= 20}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E3A63] rounded-lg disabled:opacity-45 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah</span>
            </button>
          </div>

          {userTags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {userTags.map((tag) => (
                <span
                  key={tag.username}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-md"
                >
                  <span>@{tag.username}</span>
                  <span className="font-mono text-[10px] text-[#64748B]">
                    ({tag.x.toFixed(2)},{tag.y.toFixed(2)})
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(tag.username)}
                    aria-label={`Hapus tag ${tag.username}`}
                    className="p-0.5 text-[#94A3B8] hover:text-[#DF5B42] rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Ketik username (boleh pisahkan koma atau tempel link profil IG). Posisi titik tag di foto diatur menyebar otomatis.
            </p>
          )}
        </div>

        {/* Column 2: Instagram Collaborators (Max 3) */}
        <div className="p-3.5 bg-[#F2FBF8]/70 border border-[#1A7A62]/25 rounded-lg space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ig-collab-input"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#162A47]"
            >
              <Users className="w-3.5 h-3.5 text-[#1A7A62]" />
              <span>Undang Kolaborator (Collab Post)</span>
            </label>
            <span className="font-mono text-[11px] text-[#1A7A62] font-semibold tabular-nums">
              {collaborators.length}/3
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <AtSign className="w-3.5 h-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="ig-collab-input"
                type="text"
                value={collabInput}
                onChange={(e) => setCollabInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCollaborators();
                  }
                }}
                disabled={collaborators.length >= 3}
                placeholder="maks. 3 akun publik..."
                className="w-full h-9 pl-8 pr-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none disabled:opacity-50"
              />
            </div>
            <button
              type="button"
              onClick={handleAddCollaborators}
              disabled={!collabInput.trim() || collaborators.length >= 3}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-45 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Undang</span>
            </button>
          </div>

          {collaborators.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {collaborators.map((handle) => (
                <span
                  key={handle}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-semibold text-[#1A7A62] bg-white border border-[#1A7A62]/35 rounded-md"
                >
                  <span>@{handle}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveCollaborator(handle)}
                    aria-label={`Hapus kolaborator ${handle}`}
                    className="p-0.5 text-[#94A3B8] hover:text-[#DF5B42] rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-[#475569] leading-relaxed">
              Batas resmi Meta: <strong>maks. 3 akun publik</strong>. Undangan Collab wajib dikirim saat publish (tidak bisa ditambah setelah post tayang).
            </p>
          )}
        </div>
      </div>

      {showJsonPreview && (
        <div className="p-3 bg-[#0F1E34] text-[#E2E8F0] rounded-lg text-[11px] font-mono overflow-x-auto leading-relaxed">
          <div className="text-[#5EEAD4] mb-1">
            // Field otomatis di setiap item Webhook (Iterator Make.com: 2. userTags &amp; 2. collaborators)
          </div>
          <pre>
            {JSON.stringify(
              {
                userTags,
                userTagsJson: userTags.length > 0 ? JSON.stringify(userTags) : '',
                collaborators,
                collaboratorsJson: collaborators.length > 0 ? JSON.stringify(collaborators) : '',
                hasCollaborators: collaborators.length > 0,
              },
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
};
