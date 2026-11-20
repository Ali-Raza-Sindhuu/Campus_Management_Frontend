import type { AdminRole } from './adminAccess';

const USERS_KEY = 'northbridge-admin-users-v1';
const SESSION_KEY = 'northbridge-admin-user-session-v1';

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
  passwordHash: string;
  passwordSalt: string;
}

export type PublicAdminAccount = Omit<AdminAccount, 'passwordHash' | 'passwordSalt'>;

function readUsers(): AdminAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const value = JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

function toPublic(user: AdminAccount): PublicAdminAccount {
  const { passwordHash: _hash, passwordSalt: _salt, ...safe } = user;
  return safe;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  if (!globalThis.crypto?.subtle) throw new Error('Secure password hashing is unavailable in this browser. Use HTTPS or localhost.');
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 210000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function listAdminAccounts(): PublicAdminAccount[] {
  return readUsers().map(toPublic).sort((a, b) => a.name.localeCompare(b.name));
}

export async function createAdminAccount(input: { name: string; email: string; password: string; role: AdminRole }): Promise<PublicAdminAccount> {
  const users = readUsers();
  const email = input.email.trim().toLowerCase();
  if (email === 'admin@northbridge-university.edu') throw new Error('This reserved demo Super Administrator email cannot be assigned to another staff account.');
  if (users.some((user) => user.email === email)) throw new Error('An account with this email already exists.');
  if (input.password.length < 10 || !/[A-Z]/.test(input.password) || !/[a-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
    throw new Error('Use at least 10 characters with uppercase, lowercase and a number.');
  }
  const salt = crypto.randomUUID();
  const user: AdminAccount = {
    id: crypto.randomUUID(), name: input.name.trim(), email, role: input.role, active: true,
    createdAt: new Date().toISOString(), passwordSalt: salt, passwordHash: await hashPassword(input.password, salt),
  };
  users.push(user);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return toPublic(user);
}

export async function authenticateAdminAccount(emailInput: string, password: string): Promise<PublicAdminAccount | null> {
  const email = emailInput.trim().toLowerCase();
  const user = readUsers().find((item) => item.email === email);
  if (!user || !user.active) return null;
  const hash = await hashPassword(password, user.passwordSalt);
  if (hash !== user.passwordHash) return null;
  const safe = toPublic(user);
  localStorage.setItem(SESSION_KEY, JSON.stringify(safe));
  return safe;
}

export function getAdminAccountSession(): PublicAdminAccount | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null') as PublicAdminAccount | null;
    return value && value.active ? value : null;
  } catch { return null; }
}

export function clearAdminAccountSession(): void {
  if (typeof window !== 'undefined') localStorage.removeItem(SESSION_KEY);
}

export function setAdminAccountActive(id: string, active: boolean): void {
  const users = readUsers();
  const user = users.find((item) => item.id === id);
  if (!user) throw new Error('Account not found.');
  user.active = active;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  const session = getAdminAccountSession();
  if (session?.id === id && !active) clearAdminAccountSession();
}

export async function resetAdminAccountPassword(id: string, password: string): Promise<void> {
  if (password.length < 10 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error('Use at least 10 characters with uppercase, lowercase and a number.');
  }
  const users = readUsers();
  const user = users.find((item) => item.id === id);
  if (!user) throw new Error('Account not found.');
  user.passwordSalt = crypto.randomUUID();
  user.passwordHash = await hashPassword(password, user.passwordSalt);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}
