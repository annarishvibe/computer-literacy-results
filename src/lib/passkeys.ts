import { supabase } from './supabase';

/**
 * Вход по Face ID / Touch ID через WebAuthn (Passkeys).
 *
 * Как это работает:
 *  1. Пользователь один раз входит по email и паролю и включает Face ID.
 *  2. Устройство создаёт passkey-ключ (биометрия не покидает устройство).
 *  3. В localStorage сохраняется идентификатор ключа и refresh-токен текущей сессии.
 *  4. При входе устройство требует биометрию (userVerification: 'required'),
 *     после чего сессия Supabase восстанавливается по refresh-токену.
 *
 * Биометрические данные не передаются в приложение и не хранятся в Supabase.
 * Токен сессии обновляется автоматически при каждом обновлении сессии Supabase.
 */

const ID_KEY = 'cla.passkey.id';
const EMAIL_KEY = 'cla.passkey.email';
const TOKEN_KEY = 'cla.passkey.token';
const CREATED_KEY = 'cla.passkey.created';
const RP_NAME = 'Компьютерная азбука. Итоги';

const encoder = new TextEncoder();

export interface SavedPasskey {
  email: string;
  createdAt: number;
}

function toBase64Url(bytes: Uint8Array | ArrayBuffer): string {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = '';
  view.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

export function passkeysSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials !== 'undefined'
  );
}

export async function platformAuthenticatorAvailable(): Promise<boolean> {
  if (!passkeysSupported()) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export function getSavedPasskey(): SavedPasskey | null {
  try {
    const id = localStorage.getItem(ID_KEY);
    if (!id) return null;
    return {
      email: localStorage.getItem(EMAIL_KEY) ?? '',
      createdAt: Number(localStorage.getItem(CREATED_KEY) ?? 0),
    };
  } catch {
    return null;
  }
}

export function removeSavedPasskey(): void {
  for (const key of [ID_KEY, EMAIL_KEY, TOKEN_KEY, CREATED_KEY]) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* localStorage может быть недоступен */
    }
  }
}

/** Держит сохранённый токен актуальным, чтобы Face ID работал и после ротации сессии. */
export function syncStoredPasskeyToken(refreshToken: string | null | undefined): void {
  if (!refreshToken) return;
  try {
    if (localStorage.getItem(ID_KEY)) localStorage.setItem(TOKEN_KEY, refreshToken);
  } catch {
    /* ignore */
  }
}

function isCancelled(error: unknown): boolean {
  return (
    error instanceof DOMException &&
    (error.name === 'NotAllowedError' || error.name === 'AbortError')
  );
}

/** Создаёт passkey на устройстве. Вызывать после успешного входа по email и паролю. */
export async function registerPasskey(email: string, refreshToken: string): Promise<void> {
  if (!passkeysSupported()) {
    throw new Error('Этот браузер не поддерживает вход по Face ID / отпечатку пальца.');
  }

  let credential: PublicKeyCredential | null = null;
  try {
    credential = (await navigator.credentials.create({
      publicKey: {
        challenge: randomBytes(32),
        rp: { id: window.location.hostname, name: RP_NAME },
        user: {
          id: encoder.encode(email.toLowerCase()),
          name: email,
          displayName: email,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        timeout: 90_000,
        attestation: 'none',
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          residentKey: 'preferred',
          userVerification: 'required',
        },
      },
    })) as PublicKeyCredential | null;
  } catch (error) {
    if (isCancelled(error)) throw new Error('Настройка Face ID отменена.');
    throw new Error('Не удалось создать ключ доступа. Возможно, на устройстве не настроена биометрия.');
  }

  if (!credential) throw new Error('Устройство не вернуло ключ доступа.');

  try {
    localStorage.setItem(ID_KEY, toBase64Url(credential.rawId));
    localStorage.setItem(EMAIL_KEY, email);
    localStorage.setItem(TOKEN_KEY, refreshToken);
    localStorage.setItem(CREATED_KEY, String(Date.now()));
  } catch {
    throw new Error('Не удалось сохранить ключ доступа на этом устройстве.');
  }
}

/** Биометрическая проверка и восстановление сессии Supabase. */
export async function unlockWithPasskey(): Promise<void> {
  const credentialId = localStorage.getItem(ID_KEY);
  const refreshToken = localStorage.getItem(TOKEN_KEY);

  if (!credentialId) {
    throw new Error('На этом устройстве Face ID ещё не настроен. Войдите по email и паролю.');
  }
  if (!refreshToken) {
    throw new Error('Нет сохранённой сессии. Войдите по email и паролю.');
  }

  try {
    const assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: randomBytes(32),
        allowCredentials: [{ type: 'public-key', id: fromBase64Url(credentialId) }],
        userVerification: 'required',
        timeout: 90_000,
      },
    })) as PublicKeyCredential | null;
    if (!assertion) throw new Error('Устройство не подтвердило вход.');
  } catch (error) {
    if (isCancelled(error)) throw new Error('Вход по Face ID отменён.');
    if (error instanceof Error && error.message === 'Устройство не подтвердило вход.') throw error;
    throw new Error('Не удалось подтвердить Face ID. Попробуйте ещё раз или войдите по паролю.');
  }

  const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data.session) {
    removeSavedPasskey();
    throw new Error('Срок действия входа по Face ID истёк. Войдите по email и паролю заново.');
  }

  syncStoredPasskeyToken(data.session.refresh_token);
}
