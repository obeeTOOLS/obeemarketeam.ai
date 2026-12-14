import {
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  type User,
} from 'firebase/auth';
import { FIREBASE_PROJECT_ID, auth } from './firebase';

export const GOOGLE_DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
] as const;

export interface GoogleAuthErrorDetail {
  silent?: boolean;
  isUnauthorizedDomain?: boolean;
  hostname?: string;
  consoleUrl?: string;
  message: string;
}

export function getFirebaseAuthorizedDomainsUrl(): string {
  return `https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`;
}

export function parseGoogleAuthError(err: unknown): GoogleAuthErrorDetail {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const combined = `${code} ${raw}`;

  if (
    combined.includes('auth/popup-closed-by-user') ||
    combined.includes('auth/cancelled-popup-request')
  ) {
    return {
      silent: true,
      message: '',
    };
  }

  if (combined.includes('auth/unauthorized-domain')) {
    const hostname =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'domain ini';
    return {
      isUnauthorizedDomain: true,
      hostname,
      consoleUrl: getFirebaseAuthorizedDomainsUrl(),
      message: `Domain "${hostname}" belum terdaftar di Firebase Authorized Domains. Tambahkan domain ini sekali di Firebase Console agar login Google Drive & Cloud Sync bisa berjalan.`,
    };
  }

  if (combined.includes('auth/popup-blocked')) {
    return {
      message:
        'Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu klik Sign in with Google lagi.',
    };
  }

  if (combined.includes('auth/network-request-failed')) {
    return {
      message: 'Koneksi internet terputus saat menghubungi Google. Periksa jaringan lalu coba lagi.',
    };
  }

  return {
    message: raw || 'Login Google gagal. Silakan coba lagi.',
  };
}

export function getGoogleOAuthAudienceUrl(): string {
  return `https://console.cloud.google.com/auth/audience?project=${FIREBASE_PROJECT_ID}`;
}

export interface ResolvedUserIdentity {
  email: string | null;
  displayName: string | null;
  isVerified: boolean;
}

export function resolveUserIdentity(user: User | null): ResolvedUserIdentity {
  if (!user) {
    return { email: null, displayName: null, isVerified: false };
  }
  const googleProvider = user.providerData?.find((p) => p?.providerId === 'google.com');
  const anyEmailProvider = user.providerData?.find((p) => Boolean(p?.email));
  const resolvedEmail = (
    user.email ||
    googleProvider?.email ||
    anyEmailProvider?.email ||
    ''
  ).trim();
  const email = resolvedEmail.length >= 3 ? resolvedEmail : null;
  const displayName =
    user.displayName || googleProvider?.displayName || anyEmailProvider?.displayName || email;
  const isVerified = Boolean(
    email && (user.emailVerified || Boolean(googleProvider))
  );
  return { email, displayName, isVerified };
}

// Basic sign-in provider (explicit email + profile scopes — no restricted Drive scope)
// Used for Cloud Sync & Mode Tim so assistants/clients always receive email & email_verified claims.
const basicAuthProvider = new GoogleAuthProvider();
basicAuthProvider.addScope('email');
basicAuthProvider.addScope('profile');
basicAuthProvider.setCustomParameters({ prompt: 'select_account' });

// Consent-refresh provider used when an existing session is missing email/verification claims
const consentRefreshAuthProvider = new GoogleAuthProvider();
consentRefreshAuthProvider.addScope('email');
consentRefreshAuthProvider.addScope('profile');
consentRefreshAuthProvider.setCustomParameters({ prompt: 'consent select_account' });

// Elevated Google Drive provider (requests drive.readonly only when user explicitly opens Media Vault)
const driveAuthProvider = new GoogleAuthProvider();
driveAuthProvider.addScope('email');
driveAuthProvider.addScope('profile');
for (const scope of GOOGLE_DRIVE_SCOPES) {
  driveAuthProvider.addScope(scope);
}
driveAuthProvider.setCustomParameters({ prompt: 'consent select_account' });

let isSigningIn = false;
// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;

export function initGoogleDriveAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) {
  return onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.();
    }
  });
}

export async function signInGoogleDrive(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, driveAuthProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Gagal mendapatkan akses Google Drive dari akun Google. Coba masuk ulang.'
      );
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function signInForCloudSync(options?: {
  forceConsent?: boolean;
}): Promise<{ user: User; hasDriveAccess: boolean }> {
  try {
    isSigningIn = true;
    const activeProvider = options?.forceConsent
      ? consentRefreshAuthProvider
      : basicAuthProvider;
    const result = await signInWithPopup(auth, activeProvider);
    if (!result.user.email) {
      try {
        await result.user.reload();
      } catch {
        // Ignore reload error; resolveUserIdentity still inspects providerData
      }
    }
    return { user: result.user, hasDriveAccess: Boolean(cachedAccessToken) };
  } finally {
    isSigningIn = false;
  }
}

export async function signInForCloudSyncRedirect(options?: {
  forceConsent?: boolean;
}): Promise<void> {
  isSigningIn = true;
  try {
    const activeProvider = options?.forceConsent
      ? consentRefreshAuthProvider
      : basicAuthProvider;
    await signInWithRedirect(auth, activeProvider);
  } catch (err) {
    isSigningIn = false;
    throw err;
  }
}

export async function consumeGoogleRedirectResult(): Promise<{
  user: User;
  hasDriveAccess: boolean;
} | null> {
  try {
    const result = await getRedirectResult(auth);
    if (!result) return null;
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (credential?.accessToken) {
      cachedAccessToken = credential.accessToken;
    }
    return { user: result.user, hasDriveAccess: Boolean(credential?.accessToken) };
  } catch (err) {
    console.warn('Google redirect result warning:', err);
    return null;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function getGoogleDriveCurrentUser(): User | null {
  return auth.currentUser;
}

export function clearGoogleDriveToken(): void {
  cachedAccessToken = null;
}

export async function signOutGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
