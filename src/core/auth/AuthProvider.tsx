import {
  createContext,
  type Dispatch,
  type PropsWithChildren,
  type SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { clearAuthTokens, getAccessToken } from '../api';
import { CurrentUser, sessionService } from '../services';

interface AuthContextValue {
  accessToken: string | null;
  user: CurrentUser | null;
  isAuthenticated: boolean;
  isRestoring: boolean;
  restoreSession: (force?: boolean) => Promise<CurrentUser | null>;
  logout: () => Promise<void>;
  updateUser: Dispatch<SetStateAction<CurrentUser | null>>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);
  const restorePromise = useRef<Promise<CurrentUser | null> | null>(null);

  const restoreSession = useCallback(async (force = false) => {
    if (!force && restorePromise.current) return restorePromise.current;

    setIsRestoring(true);
    const promise = sessionService
      .restore()
      .then(async restoredUser => {
        setUser(restoredUser);
        setAccessToken(await getAccessToken());
        return restoredUser;
      })
      .finally(() => {
        setIsRestoring(false);
      });

    restorePromise.current = promise;
    return promise;
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const logout = useCallback(async () => {
    await clearAuthTokens();
    restorePromise.current = null;
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      accessToken,
      user,
      isAuthenticated: Boolean(user && accessToken),
      isRestoring,
      restoreSession,
      logout,
      updateUser: setUser,
    }),
    [accessToken, isRestoring, logout, restoreSession, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  }
  return context;
}
