import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type TeleprompterScriptAlign = 'left' | 'center' | 'right' | 'justify';

export type TeleprompterRemoteCommandType =
  | 'none'
  | 'toggle_play'
  | 'play'
  | 'pause'
  | 'reset_top'
  | 'nudge_up'
  | 'nudge_down'
  | 'set_speed'
  | 'set_font'
  | 'set_align'
  | 'toggle_mirror'
  | 'toggle_cues'
  | 'toggle_countdown'
  | 'toggle_focus'
  | 'switch_script'
  | 'toggle_recorded';

export interface TeleprompterPlaylistSummary {
  id: string;
  title: string;
  subtitle: string;
  status: string;
}

export interface TeleprompterRemoteHostState {
  scriptTitle: string;
  activeScriptId: string;
  playlistItems: TeleprompterPlaylistSummary[];
  recordedIds: string[];
  isPlaying: boolean;
  countdown: number | null;
  speed: number;
  fontSize: number;
  textAlign: TeleprompterScriptAlign;
  isMirrored: boolean;
  hideCues: boolean;
  useCountdown: boolean;
  focusMode: boolean;
  progressPct: number;
}

export interface TeleprompterRemoteSession {
  id: string;
  ownerId: string;
  scriptTitle: string;
  activeScriptId: string;
  playlistItems: TeleprompterPlaylistSummary[];
  recordedIds: string[];
  active: boolean;
  isPlaying: boolean;
  countdown: number; // -1 means inactive
  speed: number;
  fontSize: number;
  textAlign: TeleprompterScriptAlign;
  isMirrored: boolean;
  hideCues: boolean;
  useCountdown: boolean;
  focusMode: boolean;
  progressPct: number;
  remoteConnected: boolean;
  remoteDeviceLabel: string;
  commandId: string;
  commandType: TeleprompterRemoteCommandType;
  commandValue: string;
  updatedAtMs: number;
}

export interface ParsedRemoteTarget {
  workspaceId: string;
  sessionId: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function clampNumber(value: number, min: number, max: number, decimals = 0): number {
  const safe = Number.isFinite(value) ? value : min;
  const clamped = Math.min(max, Math.max(min, safe));
  return decimals > 0 ? Number(clamped.toFixed(decimals)) : Math.round(clamped);
}

function normalizeAlign(value: unknown): TeleprompterScriptAlign {
  if (value === 'center' || value === 'right' || value === 'justify') return value;
  return 'left';
}

function normalizeCommandType(value: unknown): TeleprompterRemoteCommandType {
  const allowed: TeleprompterRemoteCommandType[] = [
    'none',
    'toggle_play',
    'play',
    'pause',
    'reset_top',
    'nudge_up',
    'nudge_down',
    'set_speed',
    'set_font',
    'set_align',
    'toggle_mirror',
    'toggle_cues',
    'toggle_countdown',
    'toggle_focus',
    'switch_script',
    'toggle_recorded',
  ];
  return allowed.includes(value as TeleprompterRemoteCommandType)
    ? (value as TeleprompterRemoteCommandType)
    : 'none';
}

function sanitizePlaylistItems(items: TeleprompterPlaylistSummary[] | undefined): TeleprompterPlaylistSummary[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && typeof item.id === 'string' && item.id.trim().length > 0)
    .slice(0, 30)
    .map((item) => ({
      id: item.id.trim().slice(0, 128),
      title: String(item.title ?? '').trim().slice(0, 140),
      subtitle: String(item.subtitle ?? '').trim().slice(0, 100),
      status: String(item.status ?? '').trim().slice(0, 32),
    }));
}

function sanitizeRecordedIds(ids: string[] | undefined): string[] {
  if (!Array.isArray(ids)) return [];
  const unique = new Set<string>();
  for (const id of ids) {
    if (typeof id === 'string' && id.trim().length > 0) {
      unique.add(id.trim().slice(0, 128));
      if (unique.size >= 30) break;
    }
  }
  return Array.from(unique);
}

export function isValidRemoteId(id: string): boolean {
  return VALID_ID_REGEX.test(id);
}

export function generateRemoteSessionId(): { sessionId: string; shortCode: string } {
  let code = '';
  const bytes = new Uint8Array(6);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i += 1) {
      code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
  }
  return {
    sessionId: `rmt_${code}`,
    shortCode: code,
  };
}

export function extractShortCode(sessionId: string): string {
  return sessionId.replace(/^rmt_/i, '').toUpperCase();
}

export function buildRemoteShareUrl(workspaceId: string, sessionId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';
  const params = new URLSearchParams();
  params.set('remoteWorkspace', workspaceId);
  params.set('remoteSession', sessionId);
  return `${origin}${pathname}?${params.toString()}`;
}

export function parseRemoteParamsFromSearch(search: string): ParsedRemoteTarget | null {
  try {
    const params = new URLSearchParams(search);
    const workspaceId = (params.get('remoteWorkspace') || '').trim();
    const sessionId = (params.get('remoteSession') || '').trim();
    if (isValidRemoteId(workspaceId) && isValidRemoteId(sessionId)) {
      return { workspaceId, sessionId };
    }
  } catch {
    // ignore malformed URL params
  }
  return null;
}

export function parseRemoteManualInput(
  rawInput: string,
  fallbackWorkspaceId: string
): ParsedRemoteTarget | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.includes('remoteWorkspace=') || trimmed.includes('remoteSession=')) {
    try {
      const parsedUrl = trimmed.startsWith('http')
        ? new URL(trimmed)
        : new URL(trimmed, 'https://remote.local');
      const target = parseRemoteParamsFromSearch(parsedUrl.search);
      if (target) return target;
    } catch {
      // fall through to code parsing
    }
  }

  const cleanCode = trimmed.replace(/\s+/g, '').replace(/^rmt_/i, '').toUpperCase();
  const sessionId = `rmt_${cleanCode}`;
  if (cleanCode.length >= 4 && isValidRemoteId(sessionId) && isValidRemoteId(fallbackWorkspaceId)) {
    return {
      workspaceId: fallbackWorkspaceId,
      sessionId,
    };
  }
  return null;
}

export function resolveActiveWorkspaceIdForUser(uid: string | null | undefined): string | null {
  if (!uid || !isValidRemoteId(uid)) return null;
  try {
    const stored = window.localStorage.getItem(`marketeam_active_workspace_v1_${uid}`)?.trim();
    if (stored && isValidRemoteId(stored)) {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return uid;
}

function detectRemoteDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'HP Remote';
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone Remote';
  if (/iPad/i.test(ua)) return 'iPad Remote';
  if (/Android/i.test(ua)) return 'Android Remote';
  return 'Browser Remote';
}

function mapSnapshotData(id: string, raw: Record<string, unknown>): TeleprompterRemoteSession {
  const updatedAtField = raw.updatedAt as { toMillis?: () => number } | undefined;
  const rawPlaylist = Array.isArray(raw.playlistItems) ? raw.playlistItems : [];
  const playlistItems: TeleprompterPlaylistSummary[] = rawPlaylist
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
    .slice(0, 30)
    .map((entry) => ({
      id: String(entry.id ?? ''),
      title: String(entry.title ?? ''),
      subtitle: String(entry.subtitle ?? ''),
      status: String(entry.status ?? ''),
    }))
    .filter((entry) => entry.id.length > 0);

  const rawRecorded = Array.isArray(raw.recordedIds) ? raw.recordedIds : [];
  const recordedIds = rawRecorded
    .filter((entry): entry is string => typeof entry === 'string' && entry.length > 0)
    .slice(0, 30);

  return {
    id,
    ownerId: String(raw.ownerId ?? ''),
    scriptTitle: String(raw.scriptTitle ?? ''),
    activeScriptId: String(raw.activeScriptId ?? ''),
    playlistItems,
    recordedIds,
    active: Boolean(raw.active),
    isPlaying: Boolean(raw.isPlaying),
    countdown: typeof raw.countdown === 'number' ? raw.countdown : -1,
    speed: typeof raw.speed === 'number' ? raw.speed : 1.6,
    fontSize: typeof raw.fontSize === 'number' ? raw.fontSize : 44,
    textAlign: normalizeAlign(raw.textAlign),
    isMirrored: Boolean(raw.isMirrored),
    hideCues: Boolean(raw.hideCues),
    useCountdown: Boolean(raw.useCountdown),
    focusMode: Boolean(raw.focusMode),
    progressPct: typeof raw.progressPct === 'number' ? raw.progressPct : 0,
    remoteConnected: Boolean(raw.remoteConnected),
    remoteDeviceLabel: String(raw.remoteDeviceLabel ?? ''),
    commandId: String(raw.commandId ?? ''),
    commandType: normalizeCommandType(raw.commandType),
    commandValue: String(raw.commandValue ?? ''),
    updatedAtMs: typeof updatedAtField?.toMillis === 'function' ? updatedAtField.toMillis() : Date.now(),
  };
}

export async function createRemoteSession(
  workspaceId: string,
  initialHostState: TeleprompterRemoteHostState
): Promise<{ sessionId: string; shortCode: string; shareUrl: string }> {
  const { sessionId, shortCode } = generateRemoteSessionId();
  const path = `workspaces/${workspaceId}/teleprompterRemotes/${sessionId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);

  try {
    await setDoc(ref, {
      id: sessionId,
      ownerId: workspaceId,
      scriptTitle: initialHostState.scriptTitle.trim().slice(0, 300),
      activeScriptId: initialHostState.activeScriptId.trim().slice(0, 128),
      playlistItems: sanitizePlaylistItems(initialHostState.playlistItems),
      recordedIds: sanitizeRecordedIds(initialHostState.recordedIds),
      active: true,
      isPlaying: Boolean(initialHostState.isPlaying),
      countdown:
        initialHostState.countdown === null
          ? -1
          : clampNumber(initialHostState.countdown, 0, 10),
      speed: clampNumber(initialHostState.speed, 0.4, 10.0, 1),
      fontSize: clampNumber(initialHostState.fontSize, 26, 68),
      textAlign: normalizeAlign(initialHostState.textAlign),
      isMirrored: Boolean(initialHostState.isMirrored),
      hideCues: Boolean(initialHostState.hideCues),
      useCountdown: Boolean(initialHostState.useCountdown),
      focusMode: Boolean(initialHostState.focusMode),
      progressPct: clampNumber(initialHostState.progressPct, 0, 100),
      remoteConnected: false,
      remoteDeviceLabel: '',
      commandId: '',
      commandType: 'none',
      commandValue: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    sessionId,
    shortCode,
    shareUrl: buildRemoteShareUrl(workspaceId, sessionId),
  };
}

export async function updateRemoteHostState(
  workspaceId: string,
  sessionId: string,
  hostState: TeleprompterRemoteHostState
): Promise<void> {
  const path = `workspaces/${workspaceId}/teleprompterRemotes/${sessionId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);
  try {
    await updateDoc(ref, {
      scriptTitle: hostState.scriptTitle.trim().slice(0, 300),
      activeScriptId: hostState.activeScriptId.trim().slice(0, 128),
      playlistItems: sanitizePlaylistItems(hostState.playlistItems),
      recordedIds: sanitizeRecordedIds(hostState.recordedIds),
      active: true,
      isPlaying: Boolean(hostState.isPlaying),
      countdown:
        hostState.countdown === null ? -1 : clampNumber(hostState.countdown, 0, 10),
      speed: clampNumber(hostState.speed, 0.4, 10.0, 1),
      fontSize: clampNumber(hostState.fontSize, 26, 68),
      textAlign: normalizeAlign(hostState.textAlign),
      isMirrored: Boolean(hostState.isMirrored),
      hideCues: Boolean(hostState.hideCues),
      useCountdown: Boolean(hostState.useCountdown),
      focusMode: Boolean(hostState.focusMode),
      progressPct: clampNumber(hostState.progressPct, 0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function connectRemoteController(
  workspaceId: string,
  sessionId: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/teleprompterRemotes/${sessionId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);
  try {
    await updateDoc(ref, {
      remoteConnected: true,
      remoteDeviceLabel: detectRemoteDeviceLabel().slice(0, 80),
      commandId: `hello_${Date.now().toString(36)}`,
      commandType: 'none',
      commandValue: '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function sendRemoteCommand(
  workspaceId: string,
  sessionId: string,
  commandType: TeleprompterRemoteCommandType,
  commandValue = ''
): Promise<void> {
  const path = `workspaces/${workspaceId}/teleprompterRemotes/${sessionId}`;
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);
  const rand = Math.random().toString(36).slice(2, 8);
  const commandId = `cmd_${Date.now().toString(36)}_${rand}`.slice(0, 64);
  try {
    await updateDoc(ref, {
      remoteConnected: true,
      remoteDeviceLabel: detectRemoteDeviceLabel().slice(0, 80),
      commandId,
      commandType,
      commandValue: String(commandValue).slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function closeRemoteSession(workspaceId: string, sessionId: string): Promise<void> {
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);
  try {
    await updateDoc(ref, {
      active: false,
      isPlaying: false,
      countdown: -1,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Ignore if already closed or deleted
  }
  try {
    await deleteDoc(ref);
  } catch {
    // Best-effort cleanup
  }
}

export function subscribeRemoteSession(
  workspaceId: string,
  sessionId: string,
  onData: (session: TeleprompterRemoteSession | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const ref = doc(db, 'workspaces', workspaceId, 'teleprompterRemotes', sessionId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapSnapshotData(snap.id, snap.data() as Record<string, unknown>));
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function listActiveRemoteSessions(
  workspaceId: string
): Promise<TeleprompterRemoteSession[]> {
  const colRef = collection(db, 'workspaces', workspaceId, 'teleprompterRemotes');
  const q = query(colRef, where('ownerId', '==', workspaceId));
  const snap = await getDocs(q);
  const results: TeleprompterRemoteSession[] = [];
  snap.forEach((docSnap) => {
    const mapped = mapSnapshotData(docSnap.id, docSnap.data() as Record<string, unknown>);
    if (mapped.active) {
      results.push(mapped);
    }
  });
  return results.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
}
