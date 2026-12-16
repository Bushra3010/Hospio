import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { api, loadToken, setToken } from './api';
import { colors } from './theme';
import type { Org, Role, SeekerProfile, User } from './types';

interface MeResponse { user: User; profile?: SeekerProfile; org?: Org }
export interface RegisterInput {
  role: Exclude<Role, 'admin'>; name: string; email: string; phone?: string; password: string; orgName?: string; city?: string;
}

interface AuthState {
  ready: boolean;
  user: User | null;
  profile: SeekerProfile | null;
  org: Org | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const Ctx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<MeResponse | null>(null);

  const refresh = useCallback(async () => {
    try {
      setMe(await api.get<MeResponse>('/me'));
    } catch (e: any) {
      if (e?.status === 401) { await setToken(null); setMe(null); }
    }
  }, []);

  useEffect(() => {
    (async () => {
      if (await loadToken()) await refresh();
      setReady(true);
    })();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const r = await api.post<{ token: string }>('/auth/login', { email, password });
    await setToken(r.token);
    await refresh();
  };
  const register = async (input: RegisterInput) => {
    const r = await api.post<{ token: string }>('/auth/register', input);
    await setToken(r.token);
    await refresh();
  };
  const logout = async () => { await setToken(null); setMe(null); };

  return (
    <Ctx.Provider value={{
      ready, user: me?.user ?? null, profile: me?.profile ?? null, org: me?.org ?? null, login, register, logout, refresh,
    }}>
      {/* Hold screens until the saved token is loaded, so their first requests are authenticated. */}
      {ready ? children : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      )}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
