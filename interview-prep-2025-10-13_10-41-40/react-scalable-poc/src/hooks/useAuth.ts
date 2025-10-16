import { useCallback, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { RootState, AppDispatch } from '../store';
import {
  login,
  logout,
  register,
  refreshToken,
  clearError,
} from '../store/slices/authSlice';
import { LoginCredentials, RegisterData } from '../types/auth';

export const useAuth = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const auth = useSelector((state: RootState) => state.auth);

  // Auto-refresh token before expiry
  useEffect(() => {
    if (!auth.token || !auth.refreshToken) return;

    const tokenData = JSON.parse(atob(auth.token.split('.')[1]));
    const expiryTime = tokenData.exp * 1000;
    const currentTime = Date.now();
    const timeUntilExpiry = expiryTime - currentTime;

    // Refresh token 5 minutes before expiry
    const refreshTimeout = timeUntilExpiry - 5 * 60 * 1000;

    if (refreshTimeout > 0) {
      const timeoutId = setTimeout(() => {
        dispatch(refreshToken());
      }, refreshTimeout);

      return () => clearTimeout(timeoutId);
    }
  }, [auth.token, auth.refreshToken, dispatch]);

  const handleLogin = useCallback(
    async (credentials: LoginCredentials) => {
      try {
        const result = await dispatch(login(credentials)).unwrap();
        navigate('/dashboard');
        return result;
      } catch (error) {
        console.error('Login failed:', error);
        throw error;
      }
    },
    [dispatch, navigate]
  );

  const handleRegister = useCallback(
    async (data: RegisterData) => {
      try {
        const result = await dispatch(register(data)).unwrap();
        navigate('/onboarding');
        return result;
      } catch (error) {
        console.error('Registration failed:', error);
        throw error;
      }
    },
    [dispatch, navigate]
  );

  const handleLogout = useCallback(async () => {
    await dispatch(logout());
    navigate('/login');
  }, [dispatch, navigate]);

  const handleClearError = useCallback(() => {
    dispatch(clearError());
  }, [dispatch]);

  return {
    user: auth.user,
    isAuthenticated: auth.isAuthenticated,
    isLoading: auth.isLoading,
    error: auth.error,
    login: handleLogin,
    register: handleRegister,
    logout: handleLogout,
    clearError: handleClearError,
  };
};

// Permission check hook
export const usePermission = (permission: string) => {
  const user = useSelector((state: RootState) => state.auth.user);
  
  if (!user) return false;
  
  return user.permissions?.includes(permission) || false;
};

// Role check hook
export const useRole = (role: string) => {
  const user = useSelector((state: RootState) => state.auth.user);
  
  if (!user) return false;
  
  return user.roles?.includes(role) || false;
};