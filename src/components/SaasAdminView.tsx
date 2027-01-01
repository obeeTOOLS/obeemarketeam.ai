import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  FileDown,
  GitBranch,
  Globe,
  Loader2,
  Plus,
  Presentation,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Server,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  adminDeleteSubscriptionGrant,
  adminDeleteUserSubscription,
  adminSaveInfraLinks,
  adminSaveSaasBillingConfig,
  adminUpdateUserSubscription,
  adminUpsertSubscriptionGrant,
  fetchAdminInfraLinks,
  fetchAllSubscriptionGrantsAdmin,
  fetchAllSubscriptionsAdmin,
} from '../lib/subscriptionSync';
import {
  fetchAllWorkspaceMembershipsAdmin,
  isInviteExpired,
  type WorkspaceMembership,
} from '../lib/teamSync';
import {
  COHORT_PRESETS,
  DEFAULT_SAAS_INFRA_LINKS,
  evaluateSubscriptionAccess,
  formatIdr,
  formatPricingMetadataAdminNote,
  formatShortIdDate,
  getPlanDisplayName,
  normalizeEmail,
  parsePricingMetadata,
  PRICING_TIER_META,
  sanitizeHttpsInfraUrl,
  type PaidPlanId,
  type SaasBillingConfig,
  type SaasInfraLinksConfig,
  type SubscriptionBillingCycle,
  type SubscriptionGrantRecord,
  type SubscriptionPlanId,
  type SubscriptionPricingTier,
  type UserSubscriptionRecord,
} from '../shared/saasTypes';

interface SaasAdminViewProps {
  billingConfig: SaasBillingConfig;
  onNotify: (message: string) => void;
}

type AdminSubTab = 'users' | 'team' | 'grants' | 'billing' | 'infra';
type UserFilterMode = 'all' | 'paid' | 'trial' | 'locked' | 'binaan' | 'scholarship';

const PAID_PLAN_IDS: PaidPlanId[] = ['starter', 'pro', 'agency'];

export function SaasAdminView({ billingConfig, onNotify }: SaasAdminViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const [subscriptions, setSubscriptions] = useState<UserSubscriptionRecord[]>([]);
  const [teamMemberships, setTeamMemberships] = useState<WorkspaceMembership[]>([]);
  const [grants, setGrants] = useState<SubscriptionGrantRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // User list filters & inline editor
  const [searchQuery, setSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState<UserFilterMode>('all');
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const [editPlanId, setEditPlanId] = useState<SubscriptionPlanId>('starter');
  const [editCycle, setEditCycle] = useState<SubscriptionBillingCycle>('monthly');
  const [editCreditLimit, setEditCreditLimit] = useState(120);
  const [editCreditsUsed, setEditCreditsUsed] = useState(0);
  const [editMaxBrands, setEditMaxBrands] = useState(2);
  const [editMaxTeam, setEditMaxTeam] = useState(1);
  const [editDaysFromNow, setEditDaysFromNow] = useState(30);
  const [editNote, setEditNote] = useState('');
  const [editPricingTier, setEditPricingTier] = useState<SubscriptionPricingTier>('standard');
  const [editCohortName, setEditCohortName] = useState('');
  const [editSpecialPrice, setEditSpecialPrice] = useState('');
  const [editSpecialUntil, setEditSpecialUntil] = useState('');

  // Pre-login email grant form
  const [grantEmail, setGrantEmail] = useState('');
  const [grantPlanId, setGrantPlanId] = useState<PaidPlanId>('starter');
  const [grantCycle, setGrantCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [grantDays, setGrantDays] = useState(30);
  const [grantCredits, setGrantCredits] = useState(billingConfig.plans.starter.monthlyCreditLimit);
  const [grantMaxBrands, setGrantMaxBrands] = useState(billingConfig.plans.starter.maxBrands);
  const [grantMaxTeam, setGrantMaxTeam] = useState(billingConfig.plans.starter.maxTeamMembers);
  const [grantNote, setGrantNote] = useState('');
  const [grantPricingTier, setGrantPricingTier] = useState<SubscriptionPricingTier>('standard');
  const [grantCohortName, setGrantCohortName] = useState('');
  const [grantSpecialPrice, setGrantSpecialPrice] = useState('');
  const [grantSpecialUntil, setGrantSpecialUntil] = useState('');

  // Editable billing config draft
  const [configDraft, setConfigDraft] = useState<SaasBillingConfig>(billingConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [exportingPitchFormat, setExportingPitchFormat] = useState<'pptx' | 'pdf' | null>(null);

  // Super Admin-only Infrastructure shortcut links (Firestore Data/Rules, Vercel, GitHub)
  const [infraLinks, setInfraLinks] = useState<SaasInfraLinksConfig>(DEFAULT_SAAS_INFRA_LINKS);
  const [infraDraft, setInfraDraft] = useState<SaasInfraLinksConfig>(DEFAULT_SAAS_INFRA_LINKS);
  const [savingInfra, setSavingInfra] = useState(false);
  const [copiedInfraKey, setCopiedInfraKey] = useState<string | null>(null);

  useEffect(() => {
    setConfigDraft(billingConfig);
  }, [billingConfig]);

  async function handleExportSaasPitchDeck(format: 'pptx' | 'pdf') {
    if (exportingPitchFormat) return;
    setExportingPitchFormat(format);
    try {
      const mod = await import('../lib/marketeamSaasPitchDeckExporter');
      const appUrl =
        typeof window !== 'undefined' && window.location.origin.startsWith('http')
          ? window.location.origin
          : 'https://obeemarketeamai.vercel.app';
      const filename =
        format === 'pptx'
          ? await mod.exportMarketeamSaasPitchDeckPptx({ billingConfig: configDraft, appUrl })
          : await mod.exportMarketeamSaasPitchDeckPdf({ billingConfig: configDraft, appUrl });
      onNotify(`Pitch Deck SaaS (${format.toUpperCase()}) berhasil diunduh: ${filename}`);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Gagal menyusun MARKETEAM SaaS Commercial Pitch Deck.'
      );
    } finally {
      setExportingPitchFormat(null);
    }
  }

  const loadAdminData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const [subsList, grantsList, membershipsList, loadedInfra] = await Promise.all([
        fetchAllSubscriptionsAdmin(),
        fetchAllSubscriptionGrantsAdmin(),
        fetchAllWorkspaceMembershipsAdmin().catch(() => [] as WorkspaceMembership[]),
        fetchAdminInfraLinks().catch(() => ({ ...DEFAULT_SAAS_INFRA_LINKS })),
      ]);
      setSubscriptions(subsList);
      setGrants(grantsList);
      setTeamMemberships(membershipsList);
      setInfraLinks(loadedInfra);
      setInfraDraft(loadedInfra);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Gagal memuat daftar pelanggan dari Firestore.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Index team memberships by normalized email & memberUid so assistants are cleanly separated from SaaS clients
  const teamMembershipIndex = useMemo(() => {
    const byEmail = new Map<string, WorkspaceMembership[]>();
    const byUid = new Map<string, WorkspaceMembership[]>();

    for (const m of teamMemberships) {
      if (m.status === 'revoked') continue;
      const emailKey = normalizeEmail(m.memberEmail);
      if (emailKey) {
        const list = byEmail.get(emailKey) ?? [];
        list.push(m);
        byEmail.set(emailKey, list);
      }
      if (m.memberUid) {
        const list = byUid.get(m.memberUid) ?? [];
        list.push(m);
        byUid.set(m.memberUid, list);
      }
    }
    return { byEmail, byUid };
  }, [teamMemberships]);

  const subscriptionByUidOrEmail = useMemo(() => {
    const byUid = new Map<string, UserSubscriptionRecord>();
    const byEmail = new Map<string, UserSubscriptionRecord>();
    for (const sub of subscriptions) {
      byUid.set(sub.uid, sub);
      const emailKey = normalizeEmail(sub.email);
      if (emailKey) byEmail.set(emailKey, sub);
    }
    return { byUid, byEmail };
  }, [subscriptions]);

  const findMembershipsForSub = useCallback(
    (sub: UserSubscriptionRecord): WorkspaceMembership[] => {
      const matches = new Map<string, WorkspaceMembership>();
      for (const m of teamMembershipIndex.byUid.get(sub.uid) ?? []) {
        matches.set(m.id, m);
      }
      const emailKey = normalizeEmail(sub.email);
      if (emailKey) {
        for (const m of teamMembershipIndex.byEmail.get(emailKey) ?? []) {
          matches.set(m.id, m);
        }
      }
      return Array.from(matches.values());
    },
    [teamMembershipIndex]
  );

  // Genuine SaaS Clients: exclude trial-only team assistants so client metrics stay clean.
  // Paying SaaS clients who also collaborate on another workspace remain in Manajemen Pelanggan.
  const clientSubscriptions = useMemo(() => {
    return subscriptions.filter((sub) => {
      const memberships = findMembershipsForSub(sub);
      if (memberships.length > 0 && sub.planId === 'trial') {
        return false;
      }
      return true;
    });
  }, [subscriptions, findMembershipsForSub]);

  // Derived KPI metrics (strictly separating SaaS clients vs Team Assistants)
  const stats = useMemo(() => {
    const nowMs = Date.now();
    let paidActive = 0;
    let trialActive = 0;
    let lockedCount = 0;
    let binaanCount = 0;
    let scholarshipCount = 0;

    for (const sub of clientSubscriptions) {
      const evalRes = evaluateSubscriptionAccess(sub, false, nowMs);
      if (evalRes.isLocked) {
        lockedCount += 1;
      } else if (sub.planId === 'trial') {
        trialActive += 1;
      } else {
        paidActive += 1;
      }
      const meta = parsePricingMetadata(sub.adminNote);
      if (meta.pricingTier === 'binaan_alumni') binaanCount += 1;
      if (meta.pricingTier === 'b2b_scholarship') scholarshipCount += 1;
    }

    const activeTeamSeats = teamMemberships.filter((m) => m.status === 'active').length;
    const pendingTeamInvites = teamMemberships.filter((m) => m.status === 'pending').length;

    return {
      totalClients: clientSubscriptions.length,
      paidActive,
      trialActive,
      lockedCount,
      binaanCount,
      scholarshipCount,
      totalTeamSeats: teamMemberships.length,
      activeTeamSeats,
      pendingTeamInvites,
      pendingGrants: grants.filter((g) => !g.claimedByUid).length,
    };
  }, [clientSubscriptions, teamMemberships, grants]);

  const filteredSubscriptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const nowMs = Date.now();
    return clientSubscriptions.filter((sub) => {
      const evalRes = evaluateSubscriptionAccess(sub, false, nowMs);
      const pricingMeta = parsePricingMetadata(sub.adminNote);
      if (userFilter === 'paid' && (sub.planId === 'trial' || evalRes.isLocked)) return false;
      if (userFilter === 'trial' && (sub.planId !== 'trial' || evalRes.isLocked)) return false;
      if (userFilter === 'locked' && !evalRes.isLocked) return false;
      if (userFilter === 'binaan' && pricingMeta.pricingTier !== 'binaan_alumni') return false;
      if (userFilter === 'scholarship' && pricingMeta.pricingTier !== 'b2b_scholarship') return false;
      if (!q) return true;
      return (
        sub.email.toLowerCase().includes(q) ||
        sub.displayName.toLowerCase().includes(q) ||
        sub.planId.toLowerCase().includes(q) ||
        pricingMeta.cohortName.toLowerCase().includes(q) ||
        pricingMeta.note.toLowerCase().includes(q) ||
        sub.adminNote.toLowerCase().includes(q)
      );
    });
  }, [clientSubscriptions, searchQuery, userFilter]);

  const filteredTeamMemberships = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teamMemberships;
    return teamMemberships.filter(
      (m) =>
        m.memberEmail.toLowerCase().includes(q) ||
        m.memberName.toLowerCase().includes(q) ||
        m.workspaceName.toLowerCase().includes(q) ||
        m.ownerName.toLowerCase().includes(q)
    );
  }, [teamMemberships, searchQuery]);

  function openEditUserRow(sub: UserSubscriptionRecord) {
    const parsedMeta = parsePricingMetadata(sub.adminNote);
    setEditingUid(sub.uid);
    setEditPlanId(sub.planId);
    setEditCycle(sub.billingCycle);
    setEditCreditLimit(sub.monthlyCreditLimit);
    setEditCreditsUsed(sub.creditsUsed);
    setEditMaxBrands(sub.maxBrands);
    setEditMaxTeam(sub.maxTeamMembers);
    const evalRes = evaluateSubscriptionAccess(sub, false);
    setEditDaysFromNow(evalRes.daysRemaining > 0 ? evalRes.daysRemaining : 30);
    setEditPricingTier(parsedMeta.pricingTier);
    setEditCohortName(parsedMeta.cohortName);
    setEditSpecialPrice(
      parsedMeta.specialPriceIdr !== null ? String(parsedMeta.specialPriceIdr) : ''
    );
    setEditSpecialUntil(parsedMeta.specialPriceUntil);
    setEditNote(parsedMeta.note);
  }

  function applyPlanPresetToEdit(planId: SubscriptionPlanId, cycle: SubscriptionBillingCycle) {
    setEditPlanId(planId);
    setEditCycle(cycle);
    if (planId === 'trial') {
      setEditCreditLimit(10);
      setEditMaxBrands(1);
      setEditMaxTeam(0);
      setEditDaysFromNow(7);
      return;
    }
    const preset = billingConfig.plans[planId];
    setEditCreditLimit(preset.monthlyCreditLimit);
    setEditMaxBrands(preset.maxBrands);
    setEditMaxTeam(preset.maxTeamMembers);
    setEditDaysFromNow(cycle === 'yearly' ? 365 : 30);
  }

  async function handleSaveEditedUser(sub: UserSubscriptionRecord) {
    setBusyKey(`save-${sub.uid}`);
    try {
      const days = Math.max(1, Math.min(1825, Math.floor(editDaysFromNow || 30)));
      const parsedSpecialPrice =
        editSpecialPrice.trim() !== '' && Number.isFinite(Number(editSpecialPrice))
          ? Math.max(0, Math.round(Number(editSpecialPrice)))
          : null;
      const encodedNote = formatPricingMetadataAdminNote({
        pricingTier: editPricingTier,
        cohortName: editCohortName,
        specialPriceIdr: parsedSpecialPrice,
        specialPriceUntil: editSpecialUntil,
        note: editNote,
      });
      await adminUpdateUserSubscription(sub.uid, {
        planId: editPlanId,
        billingCycle: editPlanId === 'trial' ? 'trial' : editCycle === 'trial' ? 'monthly' : editCycle,
        status: 'active',
        monthlyCreditLimit: editCreditLimit,
        creditsUsed: editCreditsUsed,
        maxBrands: editMaxBrands,
        maxTeamMembers: editMaxTeam,
        expiresAtMs: Date.now() + days * 86_400_000,
        resetPeriodStart: true,
        adminNote: encodedNote,
      });
      setEditingUid(null);
      await loadAdminData();
      onNotify(`Paket ${sub.email || sub.displayName} berhasil diperbarui ke ${getPlanDisplayName(editPlanId)}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui paket pelanggan.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleQuickExtend(sub: UserSubscriptionRecord, addDays: number) {
    setBusyKey(`ext-${sub.uid}`);
    try {
      const baseMs = Math.max(Date.now(), Date.parse(sub.expiresAt) || Date.now());
      await adminUpdateUserSubscription(sub.uid, {
        status: 'active',
        creditsUsed: 0,
        expiresAtMs: baseMs + addDays * 86_400_000,
        resetPeriodStart: true,
      });
      await loadAdminData();
      onNotify(`Masa aktif ${sub.email} diperpanjang +${addDays} hari dan kredit AI direset ke 0.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperpanjang masa aktif.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleQuickResetCredits(sub: UserSubscriptionRecord) {
    setBusyKey(`rst-${sub.uid}`);
    try {
      await adminUpdateUserSubscription(sub.uid, {
        creditsUsed: 0,
      });
      await loadAdminData();
      onNotify(`Pemakaian kredit AI ${sub.email} direset ke 0/${sub.monthlyCreditLimit}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mereset kredit.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleToggleSuspend(sub: UserSubscriptionRecord) {
    const nextStatus = sub.status === 'suspended' ? 'active' : 'suspended';
    setBusyKey(`sus-${sub.uid}`);
    try {
      await adminUpdateUserSubscription(sub.uid, { status: nextStatus });
      await loadAdminData();
      onNotify(
        nextStatus === 'suspended'
          ? `Akun ${sub.email} ditangguhkan (Mode Baca & Ekspor).`
          : `Akun ${sub.email} diaktifkan kembali.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah status akun.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleCleanupAssistantTrial(sub: UserSubscriptionRecord) {
    setBusyKey(`del-sub-${sub.uid}`);
    try {
      await adminDeleteUserSubscription(sub.uid);
      await loadAdminData();
      onNotify(
        `Catatan Trial pribadi lama untuk ${sub.email} berhasil dibersihkan. Akses timnya tetap aktif mengikuti paket Pemilik Workspace.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membersihkan catatan trial asisten.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteCustomerSubscription(sub: UserSubscriptionRecord) {
    setBusyKey(`del-client-${sub.uid}`);
    try {
      await adminDeleteUserSubscription(sub.uid);
      setConfirmDeleteUid(null);
      if (editingUid === sub.uid) setEditingUid(null);
      await loadAdminData();
      onNotify(
        `Pelanggan ${sub.email || sub.displayName} dihapus dari daftar Manajemen Pelanggan. Jika email ini login lagi nanti, sistem akan menganggapnya pengguna baru (gunakan Suspend bila ingin mengunci akses).`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus catatan pelanggan.');
    } finally {
      setBusyKey(null);
    }
  }

  function handleGrantPlanSelect(planId: PaidPlanId, cycle: 'monthly' | 'yearly') {
    setGrantPlanId(planId);
    setGrantCycle(cycle);
    const preset = billingConfig.plans[planId];
    setGrantCredits(preset.monthlyCreditLimit);
    setGrantMaxBrands(preset.maxBrands);
    setGrantMaxTeam(preset.maxTeamMembers);
    setGrantDays(cycle === 'yearly' ? 365 : 30);
  }

  async function handleCreateGrant(e: React.FormEvent) {
    e.preventDefault();
    setBusyKey('create-grant');
    try {
      const parsedSpecialPrice =
        grantSpecialPrice.trim() !== '' && Number.isFinite(Number(grantSpecialPrice))
          ? Math.max(0, Math.round(Number(grantSpecialPrice)))
          : null;
      const encodedNote = formatPricingMetadataAdminNote({
        pricingTier: grantPricingTier,
        cohortName: grantCohortName,
        specialPriceIdr: parsedSpecialPrice,
        specialPriceUntil: grantSpecialUntil,
        note: grantNote,
      });
      await adminUpsertSubscriptionGrant({
        email: grantEmail,
        planId: grantPlanId,
        billingCycle: grantCycle,
        durationDays: grantDays,
        monthlyCreditLimit: grantCredits,
        maxBrands: grantMaxBrands,
        maxTeamMembers: grantMaxTeam,
        adminNote: encodedNote,
      });
      const savedEmail = grantEmail.trim().toLowerCase();
      setGrantEmail('');
      setGrantNote('');
      setGrantPricingTier('standard');
      setGrantCohortName('');
      setGrantSpecialPrice('');
      setGrantSpecialUntil('');
      await loadAdminData();
      onNotify(
        `Aktivasi prabayar ${getPlanDisplayName(grantPlanId)} untuk ${savedEmail} tersimpan. Saat pembeli login Google, paket langsung aktif otomatis.`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan aktivasi prabayar.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleDeleteGrant(email: string) {
    setBusyKey(`del-grant-${email}`);
    try {
      await adminDeleteSubscriptionGrant(email);
      await loadAdminData();
      onNotify(`Aktivasi prabayar untuk ${email} dihapus.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus grant.');
    } finally {
      setBusyKey(null);
    }
  }

  async function handleSaveBillingConfig(e: React.FormEvent) {
    e.preventDefault();
    setSavingConfig(true);
    try {
      await adminSaveSaasBillingConfig(configDraft);
      onNotify('Pengaturan harga, batas paket, link Mayar/Lynk.id & WhatsApp berhasil disimpan.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan billing.');
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleCopyInfraLink(key: string, url: string, label: string) {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedInfraKey(key);
      onNotify(`Link ${label} disalin ke clipboard.`);
      window.setTimeout(() => {
        setCopiedInfraKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      onNotify('Gagal menyalin link otomatis. Silakan salin dari kolom URL.');
    }
  }

  async function handleSaveInfraLinks(e: React.FormEvent) {
    e.preventDefault();
    setSavingInfra(true);
    try {
      const saved = await adminSaveInfraLinks(infraDraft);
      const merged: SaasInfraLinksConfig = {
        firestoreDataUrl: saved.firestoreDataUrl || DEFAULT_SAAS_INFRA_LINKS.firestoreDataUrl,
        firestoreRulesUrl: saved.firestoreRulesUrl || DEFAULT_SAAS_INFRA_LINKS.firestoreRulesUrl,
        vercelUrl: saved.vercelUrl || DEFAULT_SAAS_INFRA_LINKS.vercelUrl,
        githubUrl: saved.githubUrl || DEFAULT_SAAS_INFRA_LINKS.githubUrl,
        customNote: saved.customNote,
      };
      setInfraLinks(merged);
      setInfraDraft(merged);
      onNotify('Shortcut infrastruktur (Firebase, Vercel & GitHub) berhasil disimpan khusus Super Admin.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan link infrastruktur.');
    } finally {
      setSavingInfra(false);
    }
  }

  function handleResetInfraDefaults() {
    setInfraDraft({ ...DEFAULT_SAAS_INFRA_LINKS, customNote: infraDraft.customNote });
    onNotify('Form link dikembalikan ke alamat default. Klik Simpan untuk menyinkronkan ke Cloud.');
  }

  return (
    <div className="w-full space-y-5">
      {/* Main Container */}
      <section className="bg-white border border-[#E6DFD5] rounded-2xl overflow-hidden shadow-[0_2px_12px_rgba(22,42,71,0.05)]">
        {/* Header */}
        <div className="bg-[#162A47] px-4 sm:px-6 py-4 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white">
              Panel Super Admin SaaS — Paket, Kuota &amp; Aktivasi Klien
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Kelola langganan Starter · Pro · Agensi, aktifkan email pembeli prabayar, reset atau top-up kredit AI, serta atur link bayar Mayar, Lynk.id &amp; WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              disabled={exportingPitchFormat !== null}
              onClick={() => void handleExportSaasPitchDeck('pptx')}
              title="Unduh MARKETEAM SaaS Commercial Pitch Deck (14 Slide: 11 Utama + 3 Lampiran, harga live billing) format .PPTX"
              aria-label="Unduh Pitch Deck SaaS format PPTX"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#E87D1E] hover:bg-[#D26D14] rounded-lg whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              {exportingPitchFormat === 'pptx' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{exportingPitchFormat === 'pptx' ? 'Menyusun...' : 'Pitch Deck .PPTX'}</span>
            </button>
            <button
              type="button"
              disabled={exportingPitchFormat !== null}
              onClick={() => void handleExportSaasPitchDeck('pdf')}
              title="Unduh MARKETEAM SaaS Commercial Pitch Deck (14 Slide: 11 Utama + 3 Lampiran, harga live billing) format .PDF"
              aria-label="Unduh Pitch Deck SaaS format PDF"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              {exportingPitchFormat === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{exportingPitchFormat === 'pdf' ? 'Menyusun...' : 'Pitch Deck .PDF'}</span>
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void loadAdminData()}
              aria-label="Muat ulang data panel Super Admin"
              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold text-white bg-[#233D63] hover:bg-[#2C4B78] border border-[#355582] rounded-lg whitespace-nowrap disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Muat Ulang Data</span>
            </button>
          </div>
        </div>

        {/* 4-Column Flat Tabular KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-[#E6DFD5] border-b border-[#E6DFD5] bg-[#FAF6F0]/60">
          <div className="px-4 sm:px-6 py-3.5">
            <div className="text-xs text-[#64748B] font-medium">Pelanggan SaaS (Klien)</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#162A47]">
              {stats.totalClients}
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5">
            <div className="text-xs text-[#64748B] font-medium">Pelanggan Berbayar Aktif</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1A7A62]">
              {stats.paidActive}
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5">
            <div className="text-xs text-[#64748B] font-medium">Trial Klien Aktif</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#D97706]">
              {stats.trialActive}
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5">
            <div className="text-xs text-[#64748B] font-medium">Anggota Tim &amp; Asisten</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums text-[#1E3A8A]">
                {stats.totalTeamSeats}
              </span>
              <span className="text-[11px] text-[#64748B]">
                ({stats.activeTeamSeats} aktif · {stats.pendingTeamInvites} undangan)
              </span>
            </div>
          </div>
        </div>

        {/* Sub-Tabs */}
        <div className="px-3.5 sm:px-6 py-3 bg-white border-b border-[#E6DFD5] flex flex-wrap items-center justify-between gap-2">
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
            <button
              type="button"
              onClick={() => setSubTab('users')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === 'users'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Klien</span>
              <span className="hidden sm:inline">Manajemen Pelanggan</span>
              <span className="font-mono tabular-nums opacity-80">({clientSubscriptions.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('team')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === 'team'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Tim</span>
              <span className="hidden sm:inline">Tim &amp; Asisten</span>
              <span className="font-mono tabular-nums opacity-80">({teamMemberships.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('grants')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === 'grants'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Prabayar</span>
              <span className="hidden sm:inline">Aktivasi Prabayar Email</span>
              {stats.pendingGrants > 0 && (
                <span className="font-mono tabular-nums opacity-80">({stats.pendingGrants})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSubTab('billing')}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === 'billing'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span className="sm:hidden">Link Bayar</span>
              <span className="hidden sm:inline">Harga &amp; Link Bayar</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('infra')}
              className={`col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                subTab === 'infra'
                  ? 'bg-[#162A47] text-white'
                  : 'text-[#475569] hover:text-[#162A47]'
              }`}
            >
              <Server className="w-3.5 h-3.5 shrink-0" />
              <span>Infrastruktur</span>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-[#FEF2F0] border border-[#DF5B42]/40 rounded-lg text-xs text-[#991B1B] flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* TAB 1: Customer Subscriptions Table */}
        {subTab === 'users' && (
          <div className="p-3.5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari email, nama pengguna, paket, atau catatan..."
                  className="w-full h-9 pl-8 pr-3 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#FAF6F0] border border-[#E6DFD5] rounded-lg">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'paid', label: 'Berbayar Aktif' },
                    { id: 'trial', label: 'Trial' },
                    { id: 'locked', label: 'Terkunci' },
                    { id: 'binaan', label: `Binaan/Alumni (${stats.binaanCount})` },
                    { id: 'scholarship', label: `Beasiswa B2B (${stats.scholarshipCount})` },
                  ] as Array<{ id: UserFilterMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setUserFilter(opt.id)}
                    className={`h-7 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      userFilter === opt.id
                        ? 'bg-white text-[#162A47] shadow-xs'
                        : 'text-[#64748B] hover:text-[#162A47]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#1A7A62]" />
                <span>Memuat daftar akun pengguna...</span>
              </div>
            ) : filteredSubscriptions.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B] border border-dashed border-[#DDD4C7] rounded-xl">
                Belum ada akun pengguna yang cocok dengan filter saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2.5 px-3.5">Pengguna</th>
                      <th className="py-2.5 px-3">Paket &amp; Status</th>
                      <th className="py-2.5 px-3 text-right">Kredit AI</th>
                      <th className="py-2.5 px-3 text-right">Brand / Tim</th>
                      <th className="py-2.5 px-3">Berakhir</th>
                      <th className="py-2.5 px-3.5 text-right">Aksi Cepat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9E0] text-xs">
                    {filteredSubscriptions.map((sub) => {
                      const evalRes = evaluateSubscriptionAccess(sub, false);
                      const pricingMeta = parsePricingMetadata(sub.adminNote);
                      const tierMeta = PRICING_TIER_META[pricingMeta.pricingTier];
                      const isEditing = editingUid === sub.uid;
                      const isConfirmingDelete = confirmDeleteUid === sub.uid;
                      const isRowBusy =
                        busyKey === `ext-${sub.uid}` ||
                        busyKey === `rst-${sub.uid}` ||
                        busyKey === `sus-${sub.uid}` ||
                        busyKey === `save-${sub.uid}` ||
                        busyKey === `del-client-${sub.uid}`;

                      return (
                        <tr key={sub.uid} className="hover:bg-[#FAF6F0]/50 align-top">
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-[#162A47] flex flex-wrap items-center gap-1.5">
                              <span>{sub.displayName || 'Tanpa Nama'}</span>
                              {findMembershipsForSub(sub).length > 0 && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#EEF2FF] text-[#1E3A8A] border border-[#C7D2FE] rounded">
                                  Juga Anggota Tim
                                </span>
                              )}
                              {pricingMeta.pricingTier !== 'standard' && (
                                <span
                                  className={`px-1.5 py-0.5 text-[10px] font-semibold border rounded ${tierMeta.badgeClass}`}
                                >
                                  {tierMeta.shortLabel}
                                  {pricingMeta.cohortName ? ` · ${pricingMeta.cohortName}` : ''}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#64748B] font-mono">{sub.email}</div>
                            {(pricingMeta.specialPriceIdr !== null || pricingMeta.specialPriceUntil) && (
                              <div className="text-[11px] font-semibold text-[#B45309] mt-0.5">
                                {pricingMeta.specialPriceIdr !== null
                                  ? `Harga Khusus: ${formatIdr(pricingMeta.specialPriceIdr)}`
                                  : 'Harga Khusus'}
                                {pricingMeta.specialPriceUntil
                                  ? ` · s.d. ${pricingMeta.specialPriceUntil}`
                                  : ''}
                              </div>
                            )}
                            {pricingMeta.note && (
                              <div className="text-[11px] text-[#1A7A62] mt-0.5">
                                Catatan: {pricingMeta.note}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#162A47]">
                              {getPlanDisplayName(sub.planId)}
                            </div>
                            <div
                              className={`text-[11px] font-semibold mt-0.5 ${
                                sub.status === 'suspended'
                                  ? 'text-[#DC2626]'
                                  : evalRes.isLocked
                                  ? 'text-[#DC2626]'
                                  : evalRes.isLowCredit || evalRes.isExpiringSoon
                                  ? 'text-[#D97706]'
                                  : 'text-[#1A7A62]'
                              }`}
                            >
                              {sub.status === 'suspended'
                                ? 'Ditangguhkan'
                                : evalRes.lockReason === 'quota_exhausted'
                                ? 'Kuota Habis (Baca Saja)'
                                : evalRes.isLocked
                                ? 'Kedaluwarsa (Baca Saja)'
                                : 'Aktif'}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            <div className="font-semibold text-[#162A47]">
                              {sub.creditsUsed}/{sub.monthlyCreditLimit}
                            </div>
                            <div className="text-[11px] text-[#64748B]">
                              sisa {evalRes.remainingCredits}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-[#334155]">
                            {sub.maxBrands} / {sub.maxTeamMembers}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-[#334155]">
                            <div>{formatShortIdDate(sub.expiresAt)}</div>
                            <div className="text-[11px] text-[#64748B]">
                              {evalRes.daysRemaining} hari lagi
                            </div>
                          </td>
                          <td className="py-3 px-3.5 text-right">
                            {!isEditing ? (
                              isConfirmingDelete ? (
                                <div className="inline-flex flex-col items-end gap-1.5 p-2.5 bg-[#FEF2F0] border border-[#FECACA] rounded-lg text-right max-w-[280px]">
                                  <div className="text-[11px] text-[#991B1B] leading-snug">
                                    Hapus dari daftar? Jika login ulang nanti akan dianggap akun baru.
                                  </div>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isRowBusy}
                                      onClick={() => setConfirmDeleteUid(null)}
                                      className="h-7 px-2.5 text-[11px] font-semibold text-[#475569] bg-white border border-[#DDD4C7] rounded-md"
                                    >
                                      Batal
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isRowBusy}
                                      onClick={() => void handleDeleteCustomerSubscription(sub)}
                                      className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-bold text-white bg-[#DC2626] hover:bg-[#B91C1C] rounded-md disabled:opacity-60 whitespace-nowrap"
                                    >
                                      {busyKey === `del-client-${sub.uid}` ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Trash2 className="w-3 h-3" />
                                      )}
                                      <span>Konfirmasi Hapus</span>
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => {
                                      setConfirmDeleteUid(null);
                                      openEditUserRow(sub);
                                    }}
                                    className="h-7 px-2.5 text-[11px] font-semibold text-white bg-[#162A47] hover:bg-[#1E385D] rounded-md whitespace-nowrap"
                                  >
                                    Ubah Paket
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => void handleQuickExtend(sub, 30)}
                                    className="h-7 px-2 text-[11px] font-semibold text-[#1A7A62] bg-[#E6F4F0] hover:bg-[#D5ECE6] rounded-md whitespace-nowrap"
                                  >
                                    +30 Hr
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => void handleQuickResetCredits(sub)}
                                    className="h-7 px-2 text-[11px] font-semibold text-[#162A47] bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#DDD4C7] rounded-md whitespace-nowrap"
                                  >
                                    Reset Kredit
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => void handleToggleSuspend(sub)}
                                    className={`h-7 px-2 text-[11px] font-semibold rounded-md whitespace-nowrap ${
                                      sub.status === 'suspended'
                                        ? 'text-[#1A7A62] bg-[#E6F4F0]'
                                        : 'text-[#B91C1C] bg-[#FEF2F0] hover:bg-[#FDE4DF]'
                                    }`}
                                  >
                                    {sub.status === 'suspended' ? 'Aktifkan' : 'Suspend'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => setConfirmDeleteUid(sub.uid)}
                                    title="Hapus catatan pelanggan dari daftar (gunakan Suspend jika ingin mengunci akun agar tidak mendapat Trial ulang)"
                                    aria-label={`Hapus ${sub.email || sub.displayName}`}
                                    className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#991B1B] bg-white hover:bg-[#FEF2F0] border border-[#FECACA] rounded-md whitespace-nowrap"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              )
                            ) : (
                              <div className="text-left p-3 bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg space-y-2.5 min-w-[290px]">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Paket
                                    </label>
                                    <select
                                      value={editPlanId}
                                      onChange={(e) =>
                                        applyPlanPresetToEdit(
                                          e.target.value as SubscriptionPlanId,
                                          editCycle
                                        )
                                      }
                                      className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                    >
                                      <option value="trial">Trial Gratis</option>
                                      <option value="starter">Starter</option>
                                      <option value="pro">Pro</option>
                                      <option value="agency">Agensi</option>
                                    </select>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Siklus
                                    </label>
                                    <select
                                      value={editCycle}
                                      onChange={(e) =>
                                        applyPlanPresetToEdit(
                                          editPlanId,
                                          e.target.value as SubscriptionBillingCycle
                                        )
                                      }
                                      className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                    >
                                      <option value="monthly">Bulanan (30 hr)</option>
                                      <option value="yearly">Tahunan (365 hr)</option>
                                      <option value="trial">Trial (7 hr)</option>
                                    </select>
                                  </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Batas Kredit AI
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100000}
                                      value={editCreditLimit}
                                      onChange={(e) => setEditCreditLimit(Number(e.target.value))}
                                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Terpakai Saat Ini
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100000}
                                      value={editCreditsUsed}
                                      onChange={(e) => setEditCreditsUsed(Number(e.target.value))}
                                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Durasi (Hr)
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={1825}
                                      value={editDaysFromNow}
                                      onChange={(e) => setEditDaysFromNow(Number(e.target.value))}
                                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Maks Brand
                                    </label>
                                    <input
                                      type="number"
                                      min={1}
                                      max={500}
                                      value={editMaxBrands}
                                      onChange={(e) => setEditMaxBrands(Number(e.target.value))}
                                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Maks Tim
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={200}
                                      value={editMaxTeam}
                                      onChange={(e) => setEditMaxTeam(Number(e.target.value))}
                                      className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-[#E6DFD5] space-y-2">
                                  <div className="grid grid-cols-2 gap-2">
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                        Skema Harga
                                      </label>
                                      <select
                                        value={editPricingTier}
                                        onChange={(e) =>
                                          setEditPricingTier(
                                            e.target.value as SubscriptionPricingTier
                                          )
                                        }
                                        className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                      >
                                        <option value="standard">Standar (Publik)</option>
                                        <option value="binaan_alumni">UMKM Binaan / Alumni</option>
                                        <option value="b2b_scholarship">Beasiswa / CSR B2B</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                        Batch / Cohort
                                      </label>
                                      <input
                                        type="text"
                                        list="cohort-preset-list"
                                        value={editCohortName}
                                        onChange={(e) => setEditCohortName(e.target.value)}
                                        placeholder="Mis. Alumni MJC Jatim"
                                        className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                      />
                                    </div>
                                  </div>
                                  {editPricingTier !== 'standard' && (
                                    <div className="grid grid-cols-2 gap-2">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                          Harga Khusus (Rp)
                                        </label>
                                        <input
                                          type="number"
                                          min={0}
                                          step={1000}
                                          value={editSpecialPrice}
                                          onChange={(e) => setEditSpecialPrice(e.target.value)}
                                          placeholder="Mis. 99000"
                                          className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                          Berlaku s.d.
                                        </label>
                                        <input
                                          type="date"
                                          value={editSpecialUntil}
                                          onChange={(e) => setEditSpecialUntil(e.target.value)}
                                          className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                        />
                                      </div>
                                    </div>
                                  )}
                                  <div>
                                    <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                                      Catatan Pembayaran (Opsional)
                                    </label>
                                    <input
                                      type="text"
                                      value={editNote}
                                      onChange={(e) => setEditNote(e.target.value)}
                                      placeholder="Mis. Lunas Mayar #INV-204"
                                      className="w-full h-8 px-2 text-xs bg-white border border-[#DDD4C7] rounded-md"
                                    />
                                  </div>
                                </div>

                                <div className="flex items-center justify-end gap-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setEditingUid(null)}
                                    className="h-7 px-2.5 text-[11px] font-semibold text-[#475569] bg-white border border-[#DDD4C7] rounded-md"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => void handleSaveEditedUser(sub)}
                                    className="inline-flex items-center gap-1 h-7 px-3 text-[11px] font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-md disabled:opacity-60"
                                  >
                                    {isRowBusy && <Loader2 className="w-3 h-3 animate-spin" />}
                                    <span>Simpan</span>
                                  </button>
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Team Members & Assistants (Separated from SaaS Clients) */}
        {subTab === 'team' && (
          <div className="p-3.5 sm:p-6 space-y-4">
            <div className="p-3.5 bg-[#EEF7F4] border border-[#B6DDD2] rounded-xl text-xs text-[#14634F] leading-relaxed">
              <strong>Pemisahan Otomatis Tim vs Klien SaaS:</strong> Anggota tim &amp; asisten di bawah ini otomatis dipisahkan dari daftar <strong>Manajemen Pelanggan</strong> agar jumlah klien tetap bersih. Akses &amp; kuota AI asisten sepenuhnya mengikuti paket <strong>Pemilik Workspace</strong> tanpa batas tanggal Trial pribadi.
            </div>

            <div className="relative max-w-md">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama asisten, email, atau nama workspace..."
                className="w-full h-9 pl-8 pr-3 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
              />
            </div>

            {isLoading ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="w-4 h-4 animate-spin text-[#1A7A62]" />
                <span>Memuat daftar anggota tim &amp; asisten...</span>
              </div>
            ) : filteredTeamMemberships.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#64748B] border border-dashed border-[#DDD4C7] rounded-xl">
                Belum ada anggota tim atau asisten yang cocok dengan pencarian saat ini.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
                <table className="w-full text-left border-collapse min-w-[740px]">
                  <thead>
                    <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2.5 px-3.5">Anggota Tim / Asisten</th>
                      <th className="py-2.5 px-3">Workspace Tujuan</th>
                      <th className="py-2.5 px-3">Peran</th>
                      <th className="py-2.5 px-3">Status Akses</th>
                      <th className="py-2.5 px-3.5 text-right">Status Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9E0] text-xs">
                    {filteredTeamMemberships.map((m) => {
                      const expired = m.status === 'pending' && isInviteExpired(m);
                      const matchedSub =
                        (m.memberUid ? subscriptionByUidOrEmail.byUid.get(m.memberUid) : undefined) ??
                        subscriptionByUidOrEmail.byEmail.get(normalizeEmail(m.memberEmail));
                      const legacyTrialSub =
                        matchedSub && matchedSub.planId === 'trial' ? matchedSub : null;
                      const isCleaning = Boolean(legacyTrialSub && busyKey === `del-sub-${legacyTrialSub.uid}`);

                      return (
                        <tr key={m.id} className="hover:bg-[#FAF6F0]/50 align-top">
                          <td className="py-3 px-3.5">
                            <div className="font-semibold text-[#162A47]">
                              {m.memberName || m.memberEmail}
                            </div>
                            <div className="text-[11px] text-[#64748B] font-mono">
                              {m.memberEmail}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-[#162A47]">{m.workspaceName}</div>
                            <div className="text-[11px] text-[#64748B]">Milik {m.ownerName}</div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#EEF2FF] text-[#1E3A8A] border border-[#C7D2FE]">
                              {m.role === 'editor' ? 'Asisten / Editor' : 'Viewer (Baca Saja)'}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            {m.status === 'active' ? (
                              <div>
                                <div className="font-semibold text-[#1A7A62]">Aktif Terhubung</div>
                                <div className="text-[11px] text-[#64748B]">
                                  Mengikuti paket Pemilik · Tanpa batas tanggal
                                </div>
                              </div>
                            ) : (
                              <div>
                                <div
                                  className={`font-semibold ${
                                    expired ? 'text-[#DC2626]' : 'text-[#D97706]'
                                  }`}
                                >
                                  {expired ? 'Link Undangan Kedaluwarsa' : 'Menunggu Gabung'}
                                </div>
                                {m.expiresAt && (
                                  <div className="text-[11px] text-[#64748B] font-mono">
                                    Link undangan aktif s/d {formatShortIdDate(m.expiresAt)}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3.5 text-right">
                            {legacyTrialSub ? (
                              <div className="inline-flex flex-col items-end gap-1">
                                <span className="text-[11px] font-semibold text-[#C65F0E]">
                                  Ada catatan Trial lama
                                </span>
                                <button
                                  type="button"
                                  disabled={isCleaning}
                                  onClick={() => void handleCleanupAssistantTrial(legacyTrialSub)}
                                  className="inline-flex items-center gap-1 h-7 px-2.5 text-[11px] font-semibold text-[#B91C1C] bg-[#FEF2F0] hover:bg-[#FDE4DF] border border-[#FECACA] rounded-md whitespace-nowrap disabled:opacity-60"
                                >
                                  {isCleaning ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Trash2 className="w-3 h-3" />
                                  )}
                                  <span>Bersihkan Trial Lama</span>
                                </button>
                              </div>
                            ) : matchedSub ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#E6F4F0] text-[#1A7A62]">
                                Juga Klien {getPlanDisplayName(matchedSub.planId)}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A7A62]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Murni Anggota Tim</span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Pre-Login Email Activation Grants */}
        {subTab === 'grants' && (
          <div className="p-3.5 sm:p-6 space-y-5">
            <form
              onSubmit={(e) => void handleCreateGrant(e)}
              className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-3.5"
            >
              <div>
                <h2 className="text-sm font-bold text-[#162A47]">
                  Aktifkan Email Pembeli Sebelum Login (Pre-Login Grant)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Cocok untuk pembeli dari Mayar / Lynk.id / transfer manual. Begitu mereka login Google memakai email ini, paket berbayar otomatis aktif tanpa perlu menunggu.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#162A47] mb-1">
                    Email Google Pembeli
                  </label>
                  <input
                    type="email"
                    required
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    placeholder="klien@gmail.com"
                    className="w-full h-9 px-3 text-xs bg-white border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#162A47] mb-1">Paket</label>
                  <select
                    value={grantPlanId}
                    onChange={(e) =>
                      handleGrantPlanSelect(e.target.value as PaidPlanId, grantCycle)
                    }
                    className="w-full h-9 px-2.5 text-xs font-semibold bg-white border border-[#DDD4C7] rounded-lg"
                  >
                    <option value="starter">Starter</option>
                    <option value="pro">Pro</option>
                    <option value="agency">Agensi</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#162A47] mb-1">Siklus</label>
                  <select
                    value={grantCycle}
                    onChange={(e) =>
                      handleGrantPlanSelect(grantPlanId, e.target.value as 'monthly' | 'yearly')
                    }
                    className="w-full h-9 px-2.5 text-xs font-semibold bg-white border border-[#DDD4C7] rounded-lg"
                  >
                    <option value="monthly">Bulanan (30 Hari)</option>
                    <option value="yearly">Tahunan (365 Hari)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Durasi (Hari)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1825}
                    value={grantDays}
                    onChange={(e) => setGrantDays(Number(e.target.value))}
                    className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Kredit AI
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    value={grantCredits}
                    onChange={(e) => setGrantCredits(Number(e.target.value))}
                    className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Maks Brand
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={grantMaxBrands}
                    onChange={(e) => setGrantMaxBrands(Number(e.target.value))}
                    className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Maks Tim
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={grantMaxTeam}
                    onChange={(e) => setGrantMaxTeam(Number(e.target.value))}
                    className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#E6DFD5]">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Skema Harga
                  </label>
                  <select
                    value={grantPricingTier}
                    onChange={(e) =>
                      setGrantPricingTier(e.target.value as SubscriptionPricingTier)
                    }
                    className="w-full h-9 px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                  >
                    <option value="standard">Standar (Publik)</option>
                    <option value="binaan_alumni">UMKM Binaan / Alumni</option>
                    <option value="b2b_scholarship">Beasiswa / CSR B2B</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Batch / Cohort (Opsional)
                  </label>
                  <input
                    type="text"
                    list="cohort-preset-list"
                    value={grantCohortName}
                    onChange={(e) => setGrantCohortName(e.target.value)}
                    placeholder="Mis. Binaan obee"
                    className="w-full h-9 px-3 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Harga Khusus (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={grantSpecialPrice}
                    onChange={(e) => setGrantSpecialPrice(e.target.value)}
                    placeholder="Kosongkan jika standar"
                    className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Harga Khusus s.d.
                  </label>
                  <input
                    type="date"
                    value={grantSpecialUntil}
                    onChange={(e) => setGrantSpecialUntil(e.target.value)}
                    className="w-full h-9 px-3 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
              </div>
              <datalist id="cohort-preset-list">
                {COHORT_PRESETS.map((preset) => (
                  <option key={preset} value={preset} />
                ))}
              </datalist>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Catatan Pembayaran (Opsional)
                  </label>
                  <input
                    type="text"
                    value={grantNote}
                    onChange={(e) => setGrantNote(e.target.value)}
                    placeholder="Mis. Lunas Mayar #INV-108 · 07 Des 2026"
                    className="w-full h-9 px-3 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyKey === 'create-grant'}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {busyKey === 'create-grant' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  <span>Simpan Aktivasi Email</span>
                </button>
              </div>
            </form>

            {/* Grants Table */}
            {grants.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#64748B] border border-dashed border-[#DDD4C7] rounded-xl">
                Belum ada aktivasi prabayar berbasis email. Gunakan formulir di atas saat ada pembeli baru.
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#E6DFD5] rounded-xl">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="bg-[#FAF6F0] border-b border-[#E6DFD5] text-[11px] font-semibold text-[#64748B]">
                      <th className="py-2.5 px-3.5">Email Pembeli</th>
                      <th className="py-2.5 px-3">Paket &amp; Durasi</th>
                      <th className="py-2.5 px-3 text-right">Kredit / Brand / Tim</th>
                      <th className="py-2.5 px-3">Status Klaim</th>
                      <th className="py-2.5 px-3.5 text-right">Hapus</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE9E0] text-xs">
                    {grants.map((g) => {
                      const gMeta = parsePricingMetadata(g.adminNote);
                      const gTierMeta = PRICING_TIER_META[gMeta.pricingTier];
                      return (
                      <tr key={g.email} className="hover:bg-[#FAF6F0]/50">
                        <td className="py-2.5 px-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono font-semibold text-[#162A47]">{g.email}</span>
                            {gMeta.pricingTier !== 'standard' && (
                              <span
                                className={`px-1.5 py-0.5 text-[10px] font-semibold border rounded ${gTierMeta.badgeClass}`}
                              >
                                {gTierMeta.shortLabel}
                                {gMeta.cohortName ? ` · ${gMeta.cohortName}` : ''}
                              </span>
                            )}
                          </div>
                          {(gMeta.specialPriceIdr !== null || gMeta.specialPriceUntil) && (
                            <div className="text-[11px] font-semibold text-[#B45309] mt-0.5">
                              {gMeta.specialPriceIdr !== null
                                ? `Harga Khusus: ${formatIdr(gMeta.specialPriceIdr)}`
                                : 'Harga Khusus'}
                              {gMeta.specialPriceUntil ? ` · s.d. ${gMeta.specialPriceUntil}` : ''}
                            </div>
                          )}
                          {gMeta.note && (
                            <div className="text-[11px] text-[#64748B]">{gMeta.note}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#162A47]">
                            {getPlanDisplayName(g.planId)}
                          </span>{' '}
                          · <span className="font-mono tabular-nums">{g.durationDays} hari</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#334155]">
                          {g.monthlyCreditLimit} / {g.maxBrands} / {g.maxTeamMembers}
                        </td>
                        <td className="py-2.5 px-3">
                          {g.claimedByUid ? (
                            <span className="inline-flex items-center gap-1 text-[#1A7A62] font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Sudah Diklaim ({formatShortIdDate(g.claimedAt)})</span>
                            </span>
                          ) : (
                            <span className="text-[#D97706] font-semibold">
                              Menunggu Login Pembeli
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <button
                            type="button"
                            disabled={busyKey === `del-grant-${g.email}`}
                            onClick={() => void handleDeleteGrant(g.email)}
                            className="inline-flex items-center gap-1 h-7 px-2 text-[11px] font-semibold text-[#B91C1C] hover:bg-[#FEF2F0] rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Pricing, Mayar / Lynk.id URLs & WhatsApp Settings */}
        {subTab === 'billing' && (
          <form onSubmit={(e) => void handleSaveBillingConfig(e)} className="p-3.5 sm:p-6 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {PAID_PLAN_IDS.map((tierId) => {
                const plan = configDraft.plans[tierId];
                const updatePlan = (patch: Partial<typeof plan>) => {
                  setConfigDraft((prev) => ({
                    ...prev,
                    plans: {
                      ...prev.plans,
                      [tierId]: { ...prev.plans[tierId], ...patch },
                    },
                  }));
                };

                return (
                  <div
                    key={tierId}
                    className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-[#E6DFD5] pb-2">
                      <h3 className="text-sm font-bold text-[#162A47] flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-[#1A7A62]" />
                        <span>Paket {plan.name}</span>
                      </h3>
                      <span className="font-mono tabular-nums text-xs font-semibold text-[#1A7A62]">
                        {formatIdr(plan.monthlyPriceIdr)}/bln
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Harga Bulanan (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={plan.monthlyPriceIdr}
                          onChange={(e) => updatePlan({ monthlyPriceIdr: Number(e.target.value) })}
                          className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Harga Tahunan (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={plan.yearlyPriceIdr}
                          onChange={(e) => updatePlan({ yearlyPriceIdr: Number(e.target.value) })}
                          className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Kredit/Bln
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={plan.monthlyCreditLimit}
                          onChange={(e) =>
                            updatePlan({ monthlyCreditLimit: Number(e.target.value) })
                          }
                          className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Brand
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={plan.maxBrands}
                          onChange={(e) => updatePlan({ maxBrands: Number(e.target.value) })}
                          className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Tim
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={plan.maxTeamMembers}
                          onChange={(e) => updatePlan({ maxTeamMembers: Number(e.target.value) })}
                          className="w-full h-8 px-2 text-xs font-mono bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Link Mayar (Bulanan)
                        </label>
                        <input
                          type="url"
                          value={plan.mayarMonthlyUrl}
                          onChange={(e) => updatePlan({ mayarMonthlyUrl: e.target.value })}
                          placeholder="https://mayar.id/..."
                          className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Link Mayar (Tahunan)
                        </label>
                        <input
                          type="url"
                          value={plan.mayarYearlyUrl}
                          onChange={(e) => updatePlan({ mayarYearlyUrl: e.target.value })}
                          placeholder="https://mayar.id/..."
                          className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Link Lynk.id (Bulanan)
                        </label>
                        <input
                          type="url"
                          value={plan.lynkMonthlyUrl}
                          onChange={(e) => updatePlan({ lynkMonthlyUrl: e.target.value })}
                          placeholder="https://lynk.id/..."
                          className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                          Link Lynk.id (Tahunan)
                        </label>
                        <input
                          type="url"
                          value={plan.lynkYearlyUrl}
                          onChange={(e) => updatePlan({ lynkYearlyUrl: e.target.value })}
                          placeholder="https://lynk.id/..."
                          className="w-full h-8 px-2.5 text-xs bg-white border border-[#DDD4C7] rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* WhatsApp & Global Note */}
            <div className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#162A47] mb-1">
                  Nomor WhatsApp Konfirmasi Pembayaran
                </label>
                <input
                  type="text"
                  value={configDraft.whatsappNumber}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                  }
                  placeholder="6281234567890"
                  className="w-full h-9 px-3 text-xs font-mono bg-white border border-[#DDD4C7] rounded-lg"
                />
                <p className="text-[11px] text-[#64748B] mt-1">
                  Format internasional tanpa spasi (mis. 62812...). Otomatis mengisi email Google klien di pesan WA.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#162A47] mb-1">
                  Catatan Singkat di Modal Harga
                </label>
                <input
                  type="text"
                  value={configDraft.announcementNote}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, announcementNote: e.target.value }))
                  }
                  placeholder="Mis. Promo launching diskon 20% untuk tahunan."
                  className="w-full h-9 px-3 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#162A47] mb-1">
                  Template Pesan WhatsApp (gunakan {'{{PLAN}}'}, {'{{CYCLE}}'}, {'{{EMAIL}}'})
                </label>
                <textarea
                  rows={2}
                  value={configDraft.whatsappTemplate}
                  onChange={(e) =>
                    setConfigDraft((prev) => ({ ...prev, whatsappTemplate: e.target.value }))
                  }
                  className="w-full p-2.5 text-xs bg-white border border-[#DDD4C7] rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 h-9 px-5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60"
              >
                {savingConfig ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>Simpan Pengaturan Paket &amp; Link Bayar</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: Super Admin-Only Infrastructure Shortcuts (Firestore, Vercel, GitHub) */}
        {subTab === 'infra' && (
          <div className="p-3.5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E6DFD5]">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#162A47]">
                  Shortcut Infrastruktur &amp; Deployment (Khusus Super Admin)
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Akses cepat ke database Firestore, aturan keamanan, dashboard Vercel, dan repositori GitHub. Hanya terlihat oleh akun Super Admin dan tidak dapat diakses oleh asisten maupun klien.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-[#1A7A62] bg-[#EDF7F4] border border-[#1A7A62]/25 rounded-md whitespace-nowrap self-start sm:self-center">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>Privat · Super Admin Only</span>
              </span>
            </div>

            {/* 2x2 Quick-Launch Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  key: 'firestoreData',
                  title: 'Firebase Firestore — Data Database',
                  subtitle:
                    'Lihat & periksa koleksi Brand Brain, Content Queue, Campaign, Kalender, dan data tim secara langsung.',
                  url: sanitizeHttpsInfraUrl(infraLinks.firestoreDataUrl),
                  icon: Database,
                  accentClass: 'text-[#D97706] bg-[#FEF3C7] border-[#F59E0B]/30',
                },
                {
                  key: 'firestoreRules',
                  title: 'Firebase Firestore — Aturan Keamanan (Rules)',
                  subtitle:
                    'Tinjau dan audit aturan izin baca/tulis database serta riwayat publikasi rules keamanan.',
                  url: sanitizeHttpsInfraUrl(infraLinks.firestoreRulesUrl),
                  icon: ShieldCheck,
                  accentClass: 'text-[#1A7A62] bg-[#EDF7F4] border-[#1A7A62]/30',
                },
                {
                  key: 'vercel',
                  title: 'Vercel — Dashboard Hosting & Deployment',
                  subtitle:
                    'Pantau status build, log serverless API, domain produksi, Vercel Blob, dan Environment Variables.',
                  url: sanitizeHttpsInfraUrl(infraLinks.vercelUrl),
                  icon: Globe,
                  accentClass: 'text-[#162A47] bg-[#EEF2F7] border-[#162A47]/20',
                },
                {
                  key: 'github',
                  title: 'GitHub — Repositori Kode Sumber',
                  subtitle:
                    'Kelola riwayat commit, branch, dan sinkronisasi kode sumber utama obeemarketeam.ai.',
                  url: sanitizeHttpsInfraUrl(infraLinks.githubUrl),
                  icon: GitBranch,
                  accentClass: 'text-[#1E3A8A] bg-[#EFF6FF] border-[#1E3A8A]/25',
                },
              ].map((card) => {
                const Icon = card.icon;
                const isCopied = copiedInfraKey === card.key;
                return (
                  <div
                    key={card.key}
                    className="p-4 bg-[#FAF6F0] border border-[#E6DFD5] rounded-xl flex flex-col justify-between gap-3.5"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${card.accentClass}`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-[#162A47] leading-snug">
                            {card.title}
                          </h3>
                          <p className="text-[11px] text-[#64748B] mt-0.5 leading-relaxed">
                            {card.subtitle}
                          </p>
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 bg-white border border-[#E6DFD5] rounded-md text-[11px] font-mono text-[#475569] truncate">
                        {card.url || 'URL belum diatur'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {card.url ? (
                        <a
                          href={card.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold text-white bg-[#162A47] hover:bg-[#233D63] rounded-lg transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                          <span>Buka di Tab Baru</span>
                        </a>
                      ) : (
                        <span className="flex-1 inline-flex items-center justify-center h-8 px-3 text-xs font-semibold text-[#94A3B8] bg-[#F1ECE4] rounded-lg">
                          URL Kosong
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={!card.url}
                        onClick={() => void handleCopyInfraLink(card.key, card.url, card.title)}
                        className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#162A47] bg-white hover:bg-[#F3ECE2] border border-[#DDD4C7] rounded-lg transition-colors disabled:opacity-50"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1A7A62]" />
                            <span className="text-[#1A7A62]">Disalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Editable Cloud-Synced Infra Links Form */}
            <form
              onSubmit={(e) => void handleSaveInfraLinks(e)}
              className="p-4 bg-white border border-[#E6DFD5] rounded-xl space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#EFE9DF]">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-[#162A47]">
                    Ubah atau Perbarui Alamat Shortcut
                  </h3>
                  <p className="text-[11px] text-[#64748B]">
                    Semua link wajib menggunakan HTTPS dan tersimpan aman di Cloud khusus Super Admin.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleResetInfraDefaults}
                  className="inline-flex items-center gap-1.5 h-8 px-3 text-[11px] font-semibold text-[#475569] hover:text-[#162A47] bg-[#FAF6F0] hover:bg-[#F3ECE2] border border-[#DDD4C7] rounded-lg self-start sm:self-center"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Default</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    URL Firebase Firestore (Data)
                  </label>
                  <input
                    type="url"
                    value={infraDraft.firestoreDataUrl}
                    onChange={(e) =>
                      setInfraDraft((prev) => ({ ...prev, firestoreDataUrl: e.target.value }))
                    }
                    placeholder="https://console.firebase.google.com/..."
                    className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    URL Firebase Firestore (Rules)
                  </label>
                  <input
                    type="url"
                    value={infraDraft.firestoreRulesUrl}
                    onChange={(e) =>
                      setInfraDraft((prev) => ({ ...prev, firestoreRulesUrl: e.target.value }))
                    }
                    placeholder="https://console.firebase.google.com/..."
                    className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    URL Vercel Dashboard
                  </label>
                  <input
                    type="url"
                    value={infraDraft.vercelUrl}
                    onChange={(e) =>
                      setInfraDraft((prev) => ({ ...prev, vercelUrl: e.target.value }))
                    }
                    placeholder="https://vercel.com/..."
                    className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    URL GitHub Repository
                  </label>
                  <input
                    type="url"
                    value={infraDraft.githubUrl}
                    onChange={(e) =>
                      setInfraDraft((prev) => ({ ...prev, githubUrl: e.target.value }))
                    }
                    placeholder="https://github.com/..."
                    className="w-full h-9 px-3 text-xs font-mono text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#475569] mb-1">
                    Catatan Operasional Pribadi (Opsional — mis. akun email login, catatan deploy)
                  </label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={infraDraft.customNote}
                    onChange={(e) =>
                      setInfraDraft((prev) => ({ ...prev, customNote: e.target.value }))
                    }
                    placeholder="Mis. Login Firebase & Vercel pakai akun obeetools@gmail.com. Pastikan BLOB_READ_WRITE_TOKEN aktif di Vercel."
                    className="w-full p-2.5 text-xs text-[#162A47] bg-[#FAF6F0] border border-[#DDD4C7] rounded-lg focus:border-[#E87D1E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingInfra}
                  className="inline-flex items-center gap-1.5 h-9 px-5 text-xs font-semibold text-white bg-[#1A7A62] hover:bg-[#14634F] rounded-lg disabled:opacity-60"
                >
                  {savingInfra ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  <span>Simpan Shortcut Infrastruktur</span>
                </button>
              </div>
            </form>
          </div>
        )}
      </section>
    </div>
  );
}
