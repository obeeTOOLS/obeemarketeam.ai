import {
  Briefcase,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Eye,
  Link2,
  Loader2,
  LogOut,
  Mail,
  PenTool,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { getGoogleOAuthAudienceUrl } from '../lib/googleDriveAuth';
import {
  isInviteExpired,
  type BrandAccessScope,
  type TeamRole,
  type WorkspaceMembership,
  type WorkspaceRole,
} from '../lib/teamSync';

export interface OwnerBrandOption {
  id: string;
  brandName: string;
  industryNiche?: string;
}

interface TeamWorkspaceModalProps {
  currentUser: {
    uid: string;
    email: string;
    displayName: string;
  };
  ownWorkspaceName: string;
  activeWorkspaceId: string;
  activeWorkspaceRole: WorkspaceRole;
  isPureTeamAssistant?: boolean;
  ownerBrands?: OwnerBrandOption[];
  ownedMembers: WorkspaceMembership[];
  incomingMemberships: WorkspaceMembership[];
  initialError?: string | null;
  onSaveWorkspaceName: (name: string) => Promise<void>;
  onInviteMember: (params: {
    memberEmail: string;
    memberName: string;
    role: TeamRole;
    brandAccessScope?: BrandAccessScope;
    allowedBrandIds?: string[];
    strictEmailMatch?: boolean;
  }) => Promise<WorkspaceMembership | void>;
  onResendInvite?: (membership: WorkspaceMembership) => Promise<WorkspaceMembership | null>;
  onUpdateMemberRole: (membership: WorkspaceMembership, newRole: TeamRole) => Promise<void>;
  onUpdateMemberBrandAccess?: (
    membership: WorkspaceMembership,
    brandAccessScope: BrandAccessScope,
    allowedBrandIds: string[]
  ) => Promise<void>;
  onRevokeMember: (membership: WorkspaceMembership) => Promise<void>;
  onAcceptInvite: (membership: WorkspaceMembership) => Promise<void>;
  onJoinByInviteCode?: (rawInput: string) => Promise<void>;
  onSwitchWorkspace: (workspaceId: string) => void;
  onLeaveWorkspace: (membership: WorkspaceMembership) => Promise<void>;
  onRefreshAuth?: () => void;
  onSwitchGoogleAccount?: () => void;
  onNotify: (message: string) => void;
  onClose: () => void;
}

export function TeamWorkspaceModal({
  currentUser,
  ownWorkspaceName,
  activeWorkspaceId,
  activeWorkspaceRole,
  isPureTeamAssistant = false,
  ownerBrands = [],
  ownedMembers,
  incomingMemberships,
  initialError = null,
  onSaveWorkspaceName,
  onInviteMember,
  onResendInvite,
  onUpdateMemberRole,
  onUpdateMemberBrandAccess,
  onRevokeMember,
  onAcceptInvite,
  onJoinByInviteCode,
  onSwitchWorkspace,
  onLeaveWorkspace,
  onRefreshAuth,
  onSwitchGoogleAccount,
  onNotify,
  onClose,
}: TeamWorkspaceModalProps) {
  const [studioNameDraft, setStudioNameDraft] = useState(ownWorkspaceName);
  const [isSavingStudioName, setIsSavingStudioName] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<TeamRole>('editor');
  const [inviteBrandScope, setInviteBrandScope] = useState<BrandAccessScope>('all');
  const [inviteAllowedBrandIds, setInviteAllowedBrandIds] = useState<string[]>([]);
  const [inviteStrictEmail, setInviteStrictEmail] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [editingBrandMemberId, setEditingBrandMemberId] = useState<string | null>(null);
  const [editBrandScope, setEditBrandScope] = useState<BrandAccessScope>('all');
  const [editAllowedBrandIds, setEditAllowedBrandIds] = useState<string[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isJoiningByCode, setIsJoiningByCode] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialError);
  const [copiedInviteMsg, setCopiedInviteMsg] = useState(false);
  const [copiedActionKey, setCopiedActionKey] = useState<string | null>(null);

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    setStudioNameDraft(ownWorkspaceName);
  }, [ownWorkspaceName]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const pendingInvites = incomingMemberships.filter((m) => m.status === 'pending');
  const activeSharedWorkspaces = incomingMemberships.filter((m) => m.status === 'active');

  const brandNameById = new Map(ownerBrands.map((b) => [b.id, b.brandName]));

  function toggleBrandIdInList(list: string[], brandId: string): string[] {
    return list.includes(brandId) ? list.filter((id) => id !== brandId) : [...list, brandId];
  }

  function openMemberBrandEditor(member: WorkspaceMembership) {
    if (editingBrandMemberId === member.id) {
      setEditingBrandMemberId(null);
      return;
    }
    setEditingBrandMemberId(member.id);
    setEditBrandScope(member.brandAccessScope === 'selected' ? 'selected' : 'all');
    const validIds = (member.allowedBrandIds ?? []).filter((id) =>
      ownerBrands.some((b) => b.id === id)
    );
    setEditAllowedBrandIds(validIds);
    setError(null);
  }

  function summarizeMemberBrandAccess(member: WorkspaceMembership): string {
    if (member.brandAccessScope !== 'selected') {
      return 'Semua Brand (otomatis ikut brand baru)';
    }
    const matchedNames = (member.allowedBrandIds ?? [])
      .map((id) => brandNameById.get(id))
      .filter((name): name is string => Boolean(name));
    if (matchedNames.length === 0) {
      return member.allowedBrandIds.length > 0
        ? `${member.allowedBrandIds.length} Brand ditugaskan`
        : 'Belum ada brand dipilih';
    }
    const preview =
      matchedNames.length <= 3
        ? matchedNames.join(', ')
        : `${matchedNames.slice(0, 3).join(', ')} +${matchedNames.length - 3} lainnya`;
    return `${matchedNames.length} Brand: ${preview}`;
  }

  async function handleStudioNameSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = studioNameDraft.trim();
    if (!trimmed) return;
    setIsSavingStudioName(true);
    setError(null);
    try {
      await onSaveWorkspaceName(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan nama studio.');
    } finally {
      setIsSavingStudioName(false);
    }
  }

  async function handleInviteSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmedEmail = inviteEmail.trim();
    if (!trimmedEmail) {
      setError('Masukkan alamat email akun Google asisten atau klien terlebih dahulu.');
      return;
    }
    if (inviteBrandScope === 'selected' && inviteAllowedBrandIds.length === 0) {
      setError('Pilih minimal 1 Brand Brain untuk asisten ini, atau ubah cakupan ke "Semua Brand".');
      return;
    }
    setIsInviting(true);
    try {
      await onInviteMember({
        memberEmail: trimmedEmail,
        memberName: inviteName.trim(),
        role: inviteRole,
        brandAccessScope: inviteBrandScope,
        allowedBrandIds: inviteBrandScope === 'selected' ? inviteAllowedBrandIds : [],
        strictEmailMatch: inviteStrictEmail,
      });
      setInviteEmail('');
      setInviteName('');
      setInviteBrandScope('all');
      setInviteAllowedBrandIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengundang anggota tim.');
    } finally {
      setIsInviting(false);
    }
  }

  function getMemberDirectUrl(member?: WorkspaceMembership): string {
    const appUrl = window.location.origin;
    if (!member) return appUrl;
    if (member.status === 'pending' && member.id.startsWith('inv_')) {
      return `${appUrl}/?invite=${encodeURIComponent(member.id)}`;
    }
    const targetWorkspaceId = member.workspaceId || currentUser.uid;
    return `${appUrl}/?workspace=${encodeURIComponent(targetWorkspaceId)}`;
  }

  function markCopiedAction(key: string) {
    setCopiedActionKey(key);
    window.setTimeout(() => {
      setCopiedActionKey((prev) => (prev === key ? null : prev));
    }, 2400);
  }

  async function handleCopyDirectLink(member: WorkspaceMembership) {
    const joinUrl = getMemberDirectUrl(member);
    try {
      await navigator.clipboard.writeText(joinUrl);
      markCopiedAction(`link:${member.id}`);
      onNotify(
        member.status === 'active'
          ? `Link akses langsung workspace untuk ${member.memberEmail} berhasil disalin.`
          : `Link undangan 1-klik untuk ${member.memberEmail} berhasil disalin.`
      );
    } catch {
      onNotify(`Bagikan tautan ini ke ${member.memberEmail}: ${joinUrl}`);
    }
  }

  async function handleCopyWhatsAppInvite(member?: WorkspaceMembership) {
    const targetMember =
      member ??
      ownedMembers.find(
        (m) => m.status === 'pending' && m.id.startsWith('inv_') && !isInviteExpired(m)
      ) ??
      ownedMembers.find((m) => m.status === 'active');
    const joinUrl = getMemberDirectUrl(targetMember);
    const isActiveMember = targetMember?.status === 'active';
    const text = isActiveMember
      ? [
          `Halo! Ini link akses Workspace "${ownWorkspaceName}" di Marketeam.`,
          targetMember?.memberEmail ? `Login memakai akun Google: ${targetMember.memberEmail}` : '',
          '',
          `Cara membuka kembali workspace:`,
          `1. Buka link akses ini: ${joinUrl}`,
          `2. Klik "Sign in with Google" memakai email di atas.`,
          `3. Workspace "${ownWorkspaceName}" akan langsung terbuka otomatis (atau pilih lewat tombol "Mode Tim").`,
          '',
          'Semua jadwal Content Queue, Kalender Bulanan, & Visual Studio otomatis tersinkronisasi real-time!',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Halo! Aku sudah mengundangmu ke Workspace "${ownWorkspaceName}" di Marketeam.`,
          targetMember?.memberEmail ? `Email terdaftar: ${targetMember.memberEmail}` : '',
          '',
          `Cara bergabung:`,
          `1. Buka link undangan ini: ${joinUrl}`,
          `2. Klik "Sign in with Google" memakai akun Google kamu.`,
          `3. Klik "Terima & Buka Workspace" pada undangan yang langsung muncul (atau lewat tombol "Mode Tim").`,
          '',
          'Semua jadwal Content Queue, Kalender Bulanan, & Visual Studio otomatis tersinkronisasi real-time!',
        ]
          .filter(Boolean)
          .join('\n');

    try {
      await navigator.clipboard.writeText(text);
      if (member) {
        markCopiedAction(`wa:${member.id}`);
      } else {
        setCopiedInviteMsg(true);
        window.setTimeout(() => setCopiedInviteMsg(false), 2500);
      }
      onNotify(
        isActiveMember && targetMember
          ? `Pesan & link akses workspace untuk ${targetMember.memberEmail} berhasil disalin (siap kirim ke WA).`
          : targetMember && targetMember.id.startsWith('inv_')
            ? `Pesan & link undangan 1-klik untuk ${targetMember.memberEmail} berhasil disalin (siap kirim ke WA).`
            : 'Pesan undangan siap kirim ke WhatsApp berhasil disalin.'
      );
    } catch {
      onNotify(`Bagikan tautan ini ke asisten: ${joinUrl}`);
    }
  }

  async function handleResendInviteClick(member: WorkspaceMembership) {
    setBusyId(member.id);
    setError(null);
    try {
      let freshInvite: WorkspaceMembership | null | void = null;
      if (onResendInvite) {
        freshInvite = await onResendInvite(member);
      } else {
        await onRevokeMember(member);
        freshInvite = await onInviteMember({
          memberEmail: member.memberEmail,
          memberName: member.memberName,
          role: member.role,
          strictEmailMatch: member.strictEmailMatch !== false,
        });
      }
      if (freshInvite && freshInvite.id.startsWith('inv_')) {
        const freshUrl = `${window.location.origin}/?invite=${encodeURIComponent(freshInvite.id)}`;
        try {
          await navigator.clipboard.writeText(freshUrl);
          markCopiedAction(`link:${freshInvite.id}`);
          onNotify(
            `Link undangan baru untuk ${member.memberEmail} dibuat & langsung disalin ke clipboard!`
          );
        } catch {
          onNotify(`Link undangan baru untuk ${member.memberEmail}: ${freshUrl}`);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal membuat link undangan ulang.'
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1424]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Tim & Shared Workspace"
    >
      <div className="w-full max-w-3xl max-h-[90vh] bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        {/* Header */}
        <div className="bg-[#162A47] px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#5EEAD4]">
              <Users className="w-3.5 h-3.5" />
              <span>Mode Tim · Shared Workspace Real-Time</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-white mt-0.5">
              Kelola Akses Asisten &amp; Ruang Kerja Bersama
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog tim"
            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] rounded-lg shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Tutup</span>
          </button>
        </div>

        {error && (
          <div className="px-5 py-3 bg-[#FEF2F0] border-b border-[#DF5B42]/30 text-xs font-medium text-[#B91C1C] shrink-0 flex flex-wrap items-center justify-between gap-2.5 leading-relaxed">
            <span className="flex-1 min-w-[200px]">{error}</span>
            {(onSwitchGoogleAccount || onRefreshAuth) &&
              /email|google|ditolak|sesi/i.test(error) && (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    (onSwitchGoogleAccount ?? onRefreshAuth)?.();
                  }}
                  className="h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap shrink-0"
                >
                  Ganti Akun Google
                </button>
              )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#FAF6F0]/55">
          {!currentUser.email && (
            <section className="p-4 bg-[#FEF2F2] border border-[#FECACA] rounded-xl flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#991B1B] leading-relaxed">
                <strong>Email akun Google belum terbaca pada sesi ini.</strong> Undangan workspace
                membutuhkan alamat email Google Anda agar dapat dicocokkan otomatis.
              </div>
              {onRefreshAuth && (
                <button
                  type="button"
                  onClick={onRefreshAuth}
                  className="h-8 px-3.5 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg whitespace-nowrap"
                >
                  Segarkan Login Google
                </button>
              )}
            </section>
          )}

          {/* 1. Pending Incoming Invitations */}
          {pendingInvites.length > 0 && (
            <section className="p-4 bg-[#FFF7ED] border border-[#E87D1E]/45 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#9A3412]">
                <Mail className="w-4 h-4 text-[#E87D1E]" />
                <span>Undangan Workspace Masuk ({pendingInvites.length})</span>
              </div>
              <div className="space-y-2">
                {pendingInvites.map((inv) => {
                  const isBusy = busyId === inv.id;
                  return (
                    <div
                      key={inv.id}
                      className="p-3 bg-white border border-[#E87D1E]/30 rounded-lg flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#162A47] truncate">
                          {inv.workspaceName}
                        </div>
                        <div className="text-xs text-[#64748B]">
                          Diundang oleh <strong>{inv.ownerName}</strong> · Peran:{' '}
                          <span className="font-semibold text-[#1A7A62]">
                            {inv.role === 'editor' ? 'Asisten / Editor' : 'Klien / Viewer (Baca Saja)'}
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={async () => {
                          setBusyId(inv.id);
                          setError(null);
                          try {
                            await onAcceptInvite(inv);
                          } catch (err) {
                            setError(
                              err instanceof Error ? err.message : 'Gagal menerima undangan.'
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60 whitespace-nowrap"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        <span>Terima &amp; Buka Workspace</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. Workspace Switcher (Own Workspace + Joined Shared Workspaces) */}
          <section className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#162A47]">
                Pilih Ruang Kerja Aktif (Workspace Switcher)
              </h3>
              <span className="text-[11px] font-mono text-[#64748B]">
                Akun: {currentUser.email}
              </span>
            </div>

            <div className="space-y-2">
              {isPureTeamAssistant && (
                <div className="p-3 bg-[#EEF7F4] border border-[#B6DDD2] rounded-xl text-xs text-[#14634F] leading-relaxed">
                  <strong>Mode Asisten Terbatas:</strong> Akun Anda khusus bekerja di dalam Workspace Tim yang disediakan pemilik. Workspace pribadi &amp; pemakaian AI di luar workspace tim dinonaktifkan.
                </div>
              )}

              {/* Own Workspace (hidden for pure team assistants so they stay strictly inside assigned workspace) */}
              {!isPureTeamAssistant && (
                <div
                  className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                    activeWorkspaceId === currentUser.uid
                      ? 'bg-[#EEF7F4] border-[#1A7A62]/45'
                      : 'bg-[#FAF6F0] border-[#E6DFD5]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#162A47] text-[#F59E3F] flex items-center justify-center shrink-0">
                      <Crown className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#162A47] truncate">
                        {ownWorkspaceName}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {activeWorkspaceRole !== 'owner' ? (
                          <>
                            Workspace Pribadi Anda (Opsional · terpisah dari workspace tim)
                          </>
                        ) : (
                          <>
                            Workspace Utama Anda · Peran: <strong>Pemilik (Akses Penuh)</strong>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  {activeWorkspaceId === currentUser.uid ? (
                    <span className="px-2.5 py-1 rounded-md bg-[#1A7A62] text-white text-[11px] font-semibold">
                      Sedang Aktif
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchWorkspace(currentUser.uid);
                        onClose();
                      }}
                      className="h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                    >
                      Buka Workspace Saya
                    </button>
                  )}
                </div>
              )}

              {/* Joined Shared Workspaces */}
              {activeSharedWorkspaces.map((ws) => {
                const isActive = activeWorkspaceId === ws.workspaceId;
                const isBusy = busyId === ws.id;
                return (
                  <div
                    key={ws.id}
                    className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-[#EEF7F4] border-[#1A7A62]/45'
                        : 'bg-[#FAF6F0] border-[#E6DFD5]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#1A7A62]/15 text-[#1A7A62] flex items-center justify-center shrink-0">
                        {ws.role === 'editor' ? (
                          <PenTool className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#162A47] truncate">
                          {ws.workspaceName}
                        </div>
                        <div className="text-[11px] text-[#64748B]">
                          Milik {ws.ownerName} · Peran:{' '}
                          <strong>
                            {ws.role === 'editor' ? 'Asisten / Editor' : 'Klien / Viewer (Baca Saja)'}
                          </strong>
                          {' · '}
                          <span>
                            {ws.brandAccessScope === 'selected'
                              ? `Tugas khusus ${ws.allowedBrandIds.length} Brand`
                              : 'Semua Brand'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isActive ? (
                        <span className="px-2.5 py-1 rounded-md bg-[#1A7A62] text-white text-[11px] font-semibold">
                          Sedang Aktif
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            onSwitchWorkspace(ws.workspaceId);
                            onClose();
                          }}
                          className="h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-lg"
                        >
                          Buka Workspace Ini
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        title="Keluar dari workspace bersama ini"
                        onClick={async () => {
                          setBusyId(ws.id);
                          setError(null);
                          try {
                            await onLeaveWorkspace(ws);
                          } catch (err) {
                            setError(
                              err instanceof Error ? err.message : 'Gagal keluar dari workspace.'
                            );
                          } finally {
                            setBusyId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF] rounded-lg disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <LogOut className="w-3.5 h-3.5" />
                        )}
                        <span>Keluar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {onJoinByInviteCode && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!joinCodeInput.trim()) return;
                  setIsJoiningByCode(true);
                  setError(null);
                  try {
                    await onJoinByInviteCode(joinCodeInput);
                    setJoinCodeInput('');
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : 'Gagal bergabung menggunakan link/kode undangan.'
                    );
                  } finally {
                    setIsJoiningByCode(false);
                  }
                }}
                className="pt-3 border-t border-[#F0EAE1] flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Tempel link undangan (?invite=inv_...) atau link akses (?workspace=...) di sini..."
                  className="flex-1 h-9 px-3 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#1A7A62] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isJoiningByCode || !joinCodeInput.trim()}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50 whitespace-nowrap"
                >
                  {isJoiningByCode ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{isJoiningByCode ? 'Memproses...' : 'Gabung Workspace'}</span>
                </button>
              </form>
            )}
          </section>

          {/* 3. Team Management for Owner (hidden for pure team assistants) */}
          {!isPureTeamAssistant && (
          <section className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#162A47]">
                  Undang Asisten / Tim ke Workspace Anda
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Asisten cukup masuk dengan akun Google mereka sendiri — tanpa berbagi password.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyWhatsAppInvite()}
                className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg whitespace-nowrap"
              >
                {copiedInviteMsg ? (
                  <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedInviteMsg ? 'Pesan WA Disalin' : 'Salin Panduan Gabung (WA)'}</span>
              </button>
            </div>

            {activeWorkspaceRole !== 'owner' && (
              <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg text-xs text-[#475569]">
                Anda sedang membuka workspace bersama sebagai{' '}
                <strong>{activeWorkspaceRole === 'editor' ? 'Asisten / Editor' : 'Viewer'}</strong>.
                Pengaturan tim di bawah berlaku untuk <strong>Workspace Utama Anda sendiri</strong>.
              </div>
            )}

            {/* Studio / Workspace Name */}
            <form
              onSubmit={handleStudioNameSubmit}
              className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 pb-3 border-b border-[#F0EAE1]"
            >
              <div className="flex-1">
                <label
                  htmlFor="team-studio-name"
                  className="block text-xs font-semibold text-[#162A47] mb-1"
                >
                  Nama Studio / Workspace Anda (tampil di layar asisten)
                </label>
                <input
                  id="team-studio-name"
                  type="text"
                  maxLength={120}
                  value={studioNameDraft}
                  onChange={(e) => setStudioNameDraft(e.target.value)}
                  placeholder="Contoh: Obee Creative Studio"
                  className="w-full h-9 px-3 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isSavingStudioName || !studioNameDraft.trim()}
                className="h-9 px-4 text-xs font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-50 whitespace-nowrap"
              >
                {isSavingStudioName ? 'Menyimpan...' : 'Simpan Nama Studio'}
              </button>
            </form>

            {/* Invite Form */}
            <form onSubmit={handleInviteSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <div className="sm:col-span-5">
                  <label
                    htmlFor="invite-email"
                    className="block text-xs font-semibold text-[#162A47] mb-1"
                  >
                    Email Google Asisten / Klien
                  </label>
                  <input
                    id="invite-email"
                    type="email"
                    required
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="asisten@gmail.com"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label
                    htmlFor="invite-name"
                    className="block text-xs font-semibold text-[#162A47] mb-1"
                  >
                    Nama / Posisi (Opsional)
                  </label>
                  <input
                    id="invite-name"
                    type="text"
                    maxLength={120}
                    value={inviteName}
                    onChange={(e) => setInviteName(e.target.value)}
                    placeholder="Mis. Rina (Editor)"
                    className="w-full h-9 px-3 text-xs text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="invite-role"
                    className="block text-xs font-semibold text-[#162A47] mb-1"
                  >
                    Hak Akses (Role)
                  </label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as TeamRole)}
                    className="w-full h-9 px-2.5 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  >
                    <option value="editor">Asisten / Editor (Kelola Konten)</option>
                    <option value="viewer">Klien / Viewer (Baca Saja)</option>
                  </select>
                </div>
              </div>

              {/* Per-Brand Access Scope Picker */}
              {ownerBrands.length > 0 && (
                <div className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-[#162A47]">
                      <Briefcase className="w-3.5 h-3.5 text-[#1A7A62]" />
                      <span>Akses Brand Brain (Klien)</span>
                    </div>
                    <div className="inline-flex rounded-lg border border-[#DDD4C7] bg-white p-0.5 text-[11px] font-semibold">
                      <button
                        type="button"
                        onClick={() => setInviteBrandScope('all')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          inviteBrandScope === 'all'
                            ? 'bg-[#162A47] text-white'
                            : 'text-[#475569] hover:text-[#162A47]'
                        }`}
                      >
                        Semua Brand
                      </button>
                      <button
                        type="button"
                        onClick={() => setInviteBrandScope('selected')}
                        className={`px-2.5 py-1 rounded-md transition-colors ${
                          inviteBrandScope === 'selected'
                            ? 'bg-[#1A7A62] text-white'
                            : 'text-[#475569] hover:text-[#162A47]'
                        }`}
                      >
                        Brand Tertentu Saja
                      </button>
                    </div>
                  </div>

                  {inviteBrandScope === 'all' ? (
                    <p className="text-[11px] text-[#64748B]">
                      Asisten dapat melihat dan mengerjakan seluruh Brand Brain di workspace ini ({ownerBrands.length} brand), termasuk brand baru yang Anda buat nanti.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                        <span className="tabular-nums">
                          Dipilih: <strong className="text-[#162A47]">{inviteAllowedBrandIds.length}</strong> dari {ownerBrands.length} brand
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setInviteAllowedBrandIds(ownerBrands.map((b) => b.id))}
                            className="font-semibold text-[#1A7A62] hover:underline"
                          >
                            Pilih Semua
                          </button>
                          <span className="text-[#CBD5E1]">·</span>
                          <button
                            type="button"
                            onClick={() => setInviteAllowedBrandIds([])}
                            className="font-semibold text-[#64748B] hover:text-[#162A47] hover:underline"
                          >
                            Kosongkan
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
                        {ownerBrands.map((brand) => {
                          const checked = inviteAllowedBrandIds.includes(brand.id);
                          return (
                            <label
                              key={brand.id}
                              className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-[#EEF7F4] border-[#1A7A62]/45 text-[#162A47]'
                                  : 'bg-white border-[#E6DFD5] text-[#475569] hover:border-[#CBD5E1]'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setInviteAllowedBrandIds((prev) =>
                                    toggleBrandIdInList(prev, brand.id)
                                  )
                                }
                                className="mt-0.5 w-3.5 h-3.5 accent-[#1A7A62] rounded shrink-0"
                              />
                              <span className="min-w-0 leading-tight">
                                <span className="block font-semibold text-[#162A47] truncate">
                                  {brand.brandName}
                                </span>
                                {brand.industryNiche && (
                                  <span className="block text-[10px] text-[#64748B] truncate mt-0.5">
                                    {brand.industryNiche}
                                  </span>
                                )}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-[#64748B]">
                        Hanya Brand Brain yang dicentang (beserta Queue, Kalender, Kampanye &amp; Pustaka fotonya) yang terlihat oleh asisten ini.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-[#162A47] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inviteStrictEmail}
                  onChange={(e) => setInviteStrictEmail(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#1A7A62] rounded"
                />
                <span>
                  <strong>Kunci ketat hanya ke email Google di atas</strong> (opsional — biarkan tidak dicentang agar link 1-klik tetap lancar di HP yang memiliki banyak akun Gmail)
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1A7A62] shrink-0" />
                  <span>
                    <strong>Editor</strong> dapat edit Queue, Kalender &amp; Visual; profil inti Brand Brain &amp; Webhook terkunci khusus Pemilik.
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isInviting}
                  className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg disabled:opacity-60 whitespace-nowrap"
                >
                  {isInviting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5" />
                  )}
                  <span>{isInviting ? 'Mengundang...' : '+ Undang Anggota'}</span>
                </button>
              </div>
            </form>

            {/* Google OAuth Test Users Tip */}
            <div className="p-3 bg-[#FFFBEB] border border-[#FDE68A] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-[11px] text-[#78350F]">
              <p className="leading-relaxed">
                <strong>Jika asisten muncul &ldquo;Error 403: access_denied&rdquo; saat login Google:</strong>{' '}
                tambahkan email asisten ke daftar <strong>Test users</strong> (atau ubah status ke <strong>In production</strong>) di Google Auth Audience satu kali saja.
              </p>
              <a
                href={getGoogleOAuthAudienceUrl()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 bg-[#162A47] hover:bg-[#1E385D] text-white font-semibold rounded-lg whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka Google Audience</span>
              </a>
            </div>

            {/* Member List */}
            <div className="pt-2 border-t border-[#F0EAE1] space-y-2">
              <div className="text-xs font-bold text-[#162A47]">
                Daftar Anggota Tim ({ownedMembers.length})
              </div>
              {ownedMembers.length === 0 ? (
                <div className="p-4 bg-[#FAF6F0] border border-dashed border-[#DDD4C7] rounded-xl text-center text-xs text-[#64748B]">
                  Belum ada asisten atau klien yang diundang. Masukkan email Google mereka di atas untuk mulai kolaborasi real-time.
                </div>
              ) : (
                <div className="space-y-2">
                  {ownedMembers.map((member) => {
                    const isBusy = busyId === member.id;
                    const expired = member.status === 'pending' && isInviteExpired(member);
                    const hasValidInviteLink =
                      member.status === 'pending' && member.id.startsWith('inv_') && !expired;
                    const isLinkCopied = copiedActionKey === `link:${member.id}`;
                    const isWaCopied = copiedActionKey === `wa:${member.id}`;
                    const isEditingBrands = editingBrandMemberId === member.id;
                    return (
                      <div
                        key={member.id}
                        className="p-3 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-[#162A47] truncate">
                                {member.memberName || member.memberEmail}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold ${
                                  member.status === 'active'
                                    ? 'bg-[#EEF7F4] text-[#1A7A62] border border-[#1A7A62]/30'
                                    : expired
                                      ? 'bg-[#FEF2F0] text-[#DF5B42] border border-[#DF5B42]/30'
                                      : 'bg-[#FFF7ED] text-[#C65F0E] border border-[#E87D1E]/30'
                                }`}
                              >
                                {member.status === 'active'
                                  ? 'Aktif Terhubung'
                                  : expired
                                    ? 'Link Kedaluwarsa'
                                    : 'Menunggu Gabung'}
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-[#64748B] truncate mt-0.5">
                              {member.memberEmail}
                              {member.status === 'active' && (
                                <span className="ml-2 text-[#1A7A62]">
                                  · Mengikuti paket Pemilik
                                </span>
                              )}
                              {member.status === 'pending' && member.strictEmailMatch && (
                                <span className="ml-2 text-[#1A7A62]">· Email Terkunci</span>
                              )}
                              {member.status === 'pending' && member.expiresAt && (
                                <span className={`ml-2 ${expired ? 'text-[#DF5B42]' : 'text-[#9A3412]'}`}>
                                  · {expired ? 'Link kedaluwarsa' : 'Aktif s/d'}{' '}
                                  {new Date(member.expiresAt).toLocaleDateString('id-ID')}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-[11px] text-[#475569] mt-1">
                              <Briefcase className="w-3 h-3 text-[#1A7A62] shrink-0" />
                              <span className="truncate">
                                <strong className="text-[#162A47]">Akses Brand:</strong>{' '}
                                {summarizeMemberBrandAccess(member)}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <select
                              aria-label={`Ubah peran ${member.memberEmail}`}
                              disabled={Boolean(busyId)}
                              value={member.role}
                              onChange={async (e) => {
                                const nextRole = e.target.value as TeamRole;
                                setBusyId(member.id);
                                setError(null);
                                try {
                                  await onUpdateMemberRole(member, nextRole);
                                } catch (err) {
                                  setError(
                                    err instanceof Error ? err.message : 'Gagal memperbarui peran.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="h-8 px-2 text-xs font-semibold text-[#162A47] bg-white border border-[#DDD4C7] rounded-lg"
                            >
                              <option value="editor">Asisten / Editor</option>
                              <option value="viewer">Viewer (Baca Saja)</option>
                            </select>

                            {onUpdateMemberBrandAccess && ownerBrands.length > 0 && (
                              <button
                                type="button"
                                disabled={Boolean(busyId)}
                                onClick={() => openMemberBrandEditor(member)}
                                className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-60 ${
                                  isEditingBrands
                                    ? 'bg-[#162A47] text-white border-[#162A47]'
                                    : member.brandAccessScope === 'selected'
                                      ? 'bg-[#EEF7F4] text-[#1A7A62] border-[#1A7A62]/35 hover:bg-[#DCF0E9]'
                                      : 'bg-white text-[#162A47] border-[#DDD4C7] hover:bg-[#F2EAE0]'
                                }`}
                              >
                                <SlidersHorizontal className="w-3.5 h-3.5" />
                                <span>Atur Brand</span>
                              </button>
                            )}

                            {(member.status === 'active' || hasValidInviteLink) && (
                              <>
                                <button
                                  type="button"
                                  disabled={Boolean(busyId)}
                                  onClick={() => void handleCopyDirectLink(member)}
                                  title={
                                    member.status === 'active'
                                      ? 'Salin link akses langsung ke workspace (tanpa memutus akses aktif)'
                                      : 'Salin URL undangan 1-klik'
                                  }
                                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-lg disabled:opacity-60"
                                >
                                  {isLinkCopied ? (
                                    <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                                  ) : (
                                    <Link2 className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isLinkCopied ? 'Link Disalin' : 'Salin Link'}</span>
                                </button>

                                <button
                                  type="button"
                                  disabled={Boolean(busyId)}
                                  onClick={() => void handleCopyWhatsAppInvite(member)}
                                  title="Salin pesan panduan lengkap + link siap kirim ke WhatsApp"
                                  className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#1A7A62] bg-[#EEF7F4] hover:bg-[#DCF0E9] border border-[#1A7A62]/25 rounded-lg disabled:opacity-60"
                                >
                                  {isWaCopied ? (
                                    <Check className="w-3.5 h-3.5" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5" />
                                  )}
                                  <span>{isWaCopied ? 'WA Disalin' : 'Pesan WA'}</span>
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              disabled={Boolean(busyId)}
                              onClick={() => void handleResendInviteClick(member)}
                              title={
                                member.status === 'active'
                                  ? 'Reset & buat link undangan 1-klik baru (link aktif 30 hari) lalu langsung salin'
                                  : 'Buat link undangan 1-klik baru (link aktif 30 hari) lalu langsung salin'
                              }
                              className={`inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold rounded-lg disabled:opacity-60 ${
                                member.status === 'pending' && !hasValidInviteLink
                                  ? 'text-white bg-[#E87D1E] hover:bg-[#D26D14]'
                                  : 'text-[#9A3412] bg-[#FFF7ED] hover:bg-[#FFEDD5] border border-[#E87D1E]/30'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <RefreshCw className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {member.status === 'active'
                                  ? 'Undang Ulang'
                                  : hasValidInviteLink
                                    ? 'Link Baru'
                                    : 'Buat Link Baru'}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={Boolean(busyId)}
                              onClick={async () => {
                                setBusyId(member.id);
                                setError(null);
                                try {
                                  await onRevokeMember(member);
                                } catch (err) {
                                  setError(
                                    err instanceof Error ? err.message : 'Gagal mencabut akses.'
                                  );
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-semibold text-[#DF5B42] bg-[#FEF2F0] hover:bg-[#FDE4DF] rounded-lg disabled:opacity-60"
                            >
                              {isBusy ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="w-3.5 h-3.5" />
                              )}
                              <span>Cabut Akses</span>
                            </button>
                          </div>
                        </div>

                        {/* Inline Real-Time Brand Assignment Drawer */}
                        {isEditingBrands && onUpdateMemberBrandAccess && (
                          <div className="p-3 bg-white border border-[#DDD4C7] rounded-xl space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#162A47]">
                                Atur Brand Tugas untuk {member.memberName || member.memberEmail}
                              </span>
                              <div className="inline-flex rounded-lg border border-[#DDD4C7] bg-[#FAF6F0] p-0.5 text-[11px] font-semibold">
                                <button
                                  type="button"
                                  onClick={() => setEditBrandScope('all')}
                                  className={`px-2.5 py-1 rounded-md transition-colors ${
                                    editBrandScope === 'all'
                                      ? 'bg-[#162A47] text-white'
                                      : 'text-[#475569] hover:text-[#162A47]'
                                  }`}
                                >
                                  Semua Brand
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditBrandScope('selected')}
                                  className={`px-2.5 py-1 rounded-md transition-colors ${
                                    editBrandScope === 'selected'
                                      ? 'bg-[#1A7A62] text-white'
                                      : 'text-[#475569] hover:text-[#162A47]'
                                  }`}
                                >
                                  Brand Tertentu Saja
                                </button>
                              </div>
                            </div>

                            {editBrandScope === 'selected' ? (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#475569]">
                                  <span className="tabular-nums">
                                    Dipilih:{' '}
                                    <strong className="text-[#162A47]">
                                      {editAllowedBrandIds.length}
                                    </strong>{' '}
                                    dari {ownerBrands.length} brand
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditAllowedBrandIds(ownerBrands.map((b) => b.id))
                                      }
                                      className="font-semibold text-[#1A7A62] hover:underline"
                                    >
                                      Pilih Semua
                                    </button>
                                    <span className="text-[#CBD5E1]">·</span>
                                    <button
                                      type="button"
                                      onClick={() => setEditAllowedBrandIds([])}
                                      className="font-semibold text-[#64748B] hover:text-[#162A47] hover:underline"
                                    >
                                      Kosongkan
                                    </button>
                                  </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                                  {ownerBrands.map((brand) => {
                                    const checked = editAllowedBrandIds.includes(brand.id);
                                    return (
                                      <label
                                        key={brand.id}
                                        className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                          checked
                                            ? 'bg-[#EEF7F4] border-[#1A7A62]/45 text-[#162A47]'
                                            : 'bg-[#FAF6F0] border-[#E6DFD5] text-[#475569] hover:border-[#CBD5E1]'
                                        }`}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setEditAllowedBrandIds((prev) =>
                                              toggleBrandIdInList(prev, brand.id)
                                            )
                                          }
                                          className="mt-0.5 w-3.5 h-3.5 accent-[#1A7A62] rounded shrink-0"
                                        />
                                        <span className="min-w-0 leading-tight">
                                          <span className="block font-semibold text-[#162A47] truncate">
                                            {brand.brandName}
                                          </span>
                                          {brand.industryNiche && (
                                            <span className="block text-[10px] text-[#64748B] truncate mt-0.5">
                                              {brand.industryNiche}
                                            </span>
                                          )}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <p className="text-[11px] text-[#64748B]">
                                Anggota ini dapat mengakses seluruh Brand Brain Anda ({ownerBrands.length} brand) serta brand baru di masa depan.
                              </p>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-1.5 border-t border-[#F0EAE1]">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setEditingBrandMemberId(null)}
                                className="h-8 px-3 text-xs font-semibold text-[#475569] bg-[#FAF6F0] hover:bg-[#EFE8DD] rounded-lg"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={
                                  isBusy ||
                                  (editBrandScope === 'selected' && editAllowedBrandIds.length === 0)
                                }
                                onClick={async () => {
                                  setBusyId(member.id);
                                  setError(null);
                                  try {
                                    await onUpdateMemberBrandAccess(
                                      member,
                                      editBrandScope,
                                      editBrandScope === 'selected' ? editAllowedBrandIds : []
                                    );
                                    setEditingBrandMemberId(null);
                                  } catch (err) {
                                    setError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Gagal menyimpan pengaturan akses brand.'
                                    );
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 h-8 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                )}
                                <span>Simpan Akses Brand</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          )}
        </div>
      </div>
    </div>
  );
}
