import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'campus.safety.token';
const USER_KEY = 'campus.safety.user';

let cachedToken: string | null = null;
let cachedUser: string | null = null;
let loaded = false;

export async function loadSession(): Promise<{ token: string | null; user: string | null }> {
  if (!loaded) {
    [cachedToken, cachedUser] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY).catch(() => null),
      SecureStore.getItemAsync(USER_KEY).catch(() => null),
    ]);
    loaded = true;
  }
  return { token: cachedToken, user: cachedUser };
}

export function getToken(): string | null {
  return cachedToken;
}

export async function saveToken(token: string): Promise<void> {
  cachedToken = token;
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function saveUser(user: unknown): Promise<void> {
  const serialized = JSON.stringify(user);
  cachedUser = serialized;
  await SecureStore.setItemAsync(USER_KEY, serialized);
}

export async function clearSession(): Promise<void> {
  cachedToken = null;
  cachedUser = null;
  await Promise.all([
    SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined),
    SecureStore.deleteItemAsync(USER_KEY).catch(() => undefined),
  ]);
}
