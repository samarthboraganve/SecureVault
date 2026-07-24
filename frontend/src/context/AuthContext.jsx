import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const accessToken = tokenStore.getAccessToken();
    if (storedUser && accessToken) {
      setUser(JSON.parse(storedUser));
    }
    setLoading(false);
  }, []);

  const applySession = (authResponse) => {
    const { token, refreshToken, email, name, userId, role } = authResponse;
    const userData = { email, name, userId, role };
    tokenStore.setTokens(token, refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const login = async (credentials) => {
    const { data } = await authAPI.login(credentials);
    return applySession(data.data);
  };

  const register = async (details) => {
    const { data } = await authAPI.register(details);
    return applySession(data.data);
  };

  const logout = async () => {
    const refreshToken = tokenStore.getRefreshToken();
    try {
      if (refreshToken) await authAPI.logout(refreshToken);
    } catch {
      // best-effort revoke; proceed with local logout regardless
    }
    tokenStore.clear();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      login,
      register,
      logout,
      loading,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'ADMIN',
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
