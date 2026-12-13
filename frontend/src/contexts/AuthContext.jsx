import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

axios.defaults.baseURL = (import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  const clearSession = useCallback(() => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  const applySession = useCallback((newToken, userData) => {
    localStorage.setItem('token', newToken);
    setToken(newToken);
    setUser(userData);
    axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
  }, []);

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      fetchUserProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const response = await axios.get('/api/auth/profile');
      setUser(response.data.data);
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      clearSession();
    } finally {
      setLoading(false);
    }
  };

  // Login khusus Admin
  const login = async (username, password) => {
    const response = await axios.post('/api/auth/login', { username, password });
    const { token: newToken, user: userData } = response.data.data;
    applySession(newToken, userData);
    return response.data;
  };

  // Login khusus Pelanggan
  const customerLogin = async (identifier, password) => {
    const response = await axios.post('/api/auth/customer/login', { identifier, password });
    const { token: newToken, user: userData } = response.data.data;
    applySession(newToken, userData);
    return response.data;
  };

  // Registrasi khusus Pelanggan
  const registerCustomer = async (payload) => {
    const response = await axios.post('/api/auth/register', payload);
    const { token: newToken, user: userData } = response.data.data;
    applySession(newToken, userData);
    return response.data;
  };

  const updateUserProfile = async (payload) => {
    const response = await axios.put('/api/auth/profile', payload);
    setUser(response.data.data);
    return response.data;
  };

  const logout = () => {
    clearSession();
  };

  const value = {
    user,
    token,
    loading,
    login,
    customerLogin,
    registerCustomer,
    updateUserProfile,
    logout,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'admin',
    isCustomer: user?.role === 'pelanggan'
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
