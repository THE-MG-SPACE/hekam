import 'server-only';

import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scrypt as callbackScrypt,
  timingSafeEqual,
} from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { getSiteDataDirectory } from '@/lib/site-content';

const sessionCookieName = 'shreem_admin_session';
const sessionDurationSeconds = 60 * 60 * 8;
const passwordHashBytes = 64;

type StoredAdminCredentials = {
  username: string;
  passwordSalt: string;
  passwordHash: string;
  sessionVersion: string;
};

let credentialInitialization: Promise<void> | undefined;
let credentialUpdateQueue: Promise<void> = Promise.resolve();

function getSessionSecret() {
  const isProduction = process.env.NODE_ENV === 'production';
  const sessionSecret = process.env.ADMIN_SESSION_SECRET ?? (isProduction ? '' : 'local-development-session-secret-change-before-deploy');
  if (!sessionSecret || (isProduction && sessionSecret.length < 32)) {
    throw new Error('Set ADMIN_SESSION_SECRET to a secret of at least 32 characters before using the admin panel.');
  }
  return sessionSecret;
}

function getInitialCredentials() {
  const isProduction = process.env.NODE_ENV === 'production';
  const username = process.env.ADMIN_USERNAME ?? (isProduction ? '' : 'admin');
  const password = process.env.ADMIN_PASSWORD ?? (isProduction ? '' : 'SewingAdmin2026!');
  if (!username || !password) {
    throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD for initial admin setup.');
  }
  if (username.length > 120 || (isProduction && password.length < 12)) {
    throw new Error('Admin username must be at most 120 characters and production password at least 12 characters.');
  }
  return { username, password };
}

function credentialsPath() {
  return join(getSiteDataDirectory(), 'admin-credentials.json');
}

function hasErrorCode(error: unknown, code: string) {
  return error instanceof Error && 'code' in error && error.code === code;
}

function constantTimeEqual(left: string, right: string) {
  const leftHash = createHash('sha256').update(left).digest();
  const rightHash = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftHash, rightHash);
}

function derivePasswordHash(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    callbackScrypt(password, salt, passwordHashBytes, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

async function hashPassword(password: string, salt = randomBytes(16).toString('hex')) {
  const passwordHash = await derivePasswordHash(password, salt);
  return { passwordSalt: salt, passwordHash: passwordHash.toString('hex') };
}

function parseCredentials(contents: string): StoredAdminCredentials {
  let value: unknown;
  try {
    value = JSON.parse(contents);
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`The admin credentials file at ${credentialsPath()} contains invalid JSON.`, { cause: error });
    }
    throw error;
  }

  if (
    typeof value !== 'object' ||
    value === null ||
    Array.isArray(value) ||
    !('username' in value) ||
    typeof value.username !== 'string' ||
    !('passwordSalt' in value) ||
    typeof value.passwordSalt !== 'string' ||
    !/^[0-9a-f]{32}$/.test(value.passwordSalt) ||
    !('passwordHash' in value) ||
    typeof value.passwordHash !== 'string' ||
    !/^[0-9a-f]{128}$/.test(value.passwordHash) ||
    !('sessionVersion' in value) ||
    typeof value.sessionVersion !== 'string' ||
    !/^[0-9a-f-]{36}$/.test(value.sessionVersion)
  ) {
    throw new Error(`The admin credentials file at ${credentialsPath()} has an invalid format.`);
  }

  return {
    username: value.username,
    passwordSalt: value.passwordSalt,
    passwordHash: value.passwordHash,
    sessionVersion: value.sessionVersion,
  };
}

async function readStoredCredentials() {
  return parseCredentials(await readFile(credentialsPath(), 'utf8'));
}

async function saveStoredCredentials(credentials: StoredAdminCredentials) {
  const file = credentialsPath();
  const temporaryFile = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporaryFile, `${JSON.stringify(credentials, null, 2)}\n`, {
    encoding: 'utf8',
    flag: 'wx',
    mode: 0o600,
  });
  try {
    await rename(temporaryFile, file);
  } finally {
    await rm(temporaryFile, { force: true });
  }
}

async function initializeStoredCredentials() {
  await mkdir(getSiteDataDirectory(), { recursive: true });
  try {
    await readStoredCredentials();
    return;
  } catch (error) {
    if (!hasErrorCode(error, 'ENOENT')) throw error;
  }

  const initial = getInitialCredentials();
  const password = await hashPassword(initial.password);
  const credentials: StoredAdminCredentials = {
    username: initial.username,
    ...password,
    sessionVersion: randomUUID(),
  };

  try {
    await writeFile(credentialsPath(), `${JSON.stringify(credentials, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: 0o600,
    });
  } catch (error) {
    if (!hasErrorCode(error, 'EEXIST')) throw error;
    await readStoredCredentials();
  }
}

async function getStoredCredentials() {
  credentialInitialization ??= initializeStoredCredentials();
  await credentialInitialization;
  return readStoredCredentials();
}

async function passwordMatches(password: string, credentials: StoredAdminCredentials) {
  const expected = Buffer.from(credentials.passwordHash, 'hex');
  const actual = await derivePasswordHash(password, credentials.passwordSalt);
  return timingSafeEqual(actual, expected);
}

function getSessionToken(request: Request) {
  const cookieHeader = request.headers.get('cookie') ?? '';
  const prefix = `${sessionCookieName}=`;
  const cookie = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix));
  return cookie?.slice(prefix.length);
}

export async function verifyAdminCredentials(username: string, password: string) {
  const credentials = await getStoredCredentials();
  const usernameMatches = constantTimeEqual(username, credentials.username);
  const passwordMatchesResult = await passwordMatches(password, credentials);
  return usernameMatches && passwordMatchesResult;
}

export async function changeAdminPassword(currentPassword: string, newPassword: string) {
  const operation = credentialUpdateQueue.then(async () => {
    const current = await getStoredCredentials();
    if (!(await passwordMatches(currentPassword, current))) return false;

    const updated: StoredAdminCredentials = {
      username: current.username,
      ...(await hashPassword(newPassword)),
      sessionVersion: randomUUID(),
    };
    await saveStoredCredentials(updated);
    return true;
  });
  credentialUpdateQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

export async function createAdminSession() {
  const sessionSecret = getSessionSecret();
  const credentials = await getStoredCredentials();
  const expiresAt = Math.floor(Date.now() / 1000) + sessionDurationSeconds;
  const payload = `${expiresAt}.${credentials.sessionVersion}`;
  const signature = createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  return `${sessionCookieName}=${payload}.${signature}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDurationSeconds}${secure}`;
}

export function clearAdminSessionCookie() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${sessionCookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

export async function hasValidAdminSession(request: Request) {
  const sessionSecret = getSessionSecret();
  const credentials = await getStoredCredentials();
  const token = getSessionToken(request);
  if (!token) return false;

  const [expiresAt, sessionVersion, signature, extra] = token.split('.');
  if (!expiresAt || !sessionVersion || !signature || extra || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;
  if (!constantTimeEqual(sessionVersion, credentials.sessionVersion)) return false;

  const payload = `${expiresAt}.${sessionVersion}`;
  const expected = createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return constantTimeEqual(signature, expected);
}

export function isSameOriginRequest(request: Request) {
  const fetchSite = request.headers.get('sec-fetch-site');
  if (fetchSite === 'cross-site' || fetchSite === 'same-site') return false;
  if (fetchSite === 'same-origin') return true;

  const origin = request.headers.get('origin');
  if (!origin) return true;

  try {
    const originUrl = new URL(origin);
    if (originUrl.username || originUrl.password) return false;

    const requestUrl = new URL(request.url);
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
    const host = forwardedHost || request.headers.get('host')?.trim() || requestUrl.host;
    const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
    const protocol = forwardedProtocol
      ? `${forwardedProtocol.replace(/:$/, '')}:`
      : process.env.NODE_ENV === 'production'
        ? 'https:'
        : requestUrl.protocol;

    if (protocol !== 'http:' && protocol !== 'https:') return false;
    return originUrl.origin === new URL(`${protocol}//${host}`).origin;
  } catch {
    return false;
  }
}
