import { createContext, type ReactNode, useContext, useState } from 'react';
import {
  loginUser,
  logoutUser,
  setAuthToken,
  signupUser,
} from '../services/api';
import type { AuthUser } from '../types/foodlens';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<AuthUser>;
  signup: (fullName: string, username: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const applySession = (nextUser: AuthUser | null, nextToken: string | null) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (identifier: string, password: string): Promise<AuthUser> => {
    const res = await loginUser({ identifier, password });
    applySession(res.user, res.token);
    return res.user;
  };

  const signup = async (
    fullName: string,
    username: string,
    email: string,
    password: string
  ): Promise<AuthUser> => {
    const res = await signupUser({ fullName, username, email, password });
    applySession(res.user, res.token);
    return res.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await logoutUser();
    } catch {
      // Clear local session state regardless of network response
    }
    applySession(null, null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
