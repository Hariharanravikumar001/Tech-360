import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { AuthSessionPayload, AuthUser, Organization, RoleKey, TechnicianWorkload } from '../types/techcare';
import { apiRequest, clearAuthToken, getAuthToken, setAuthToken } from '../services/apiClient';

export interface ActiveUserView extends AuthUser {
  organizationName: string;
}

interface GoogleSignInResult {
  status: 'LOGGED_IN' | 'REGISTRATION_REQUIRED';
  reason?: string;
  prefill?: {
    email: string;
    fullName: string;
    authProvider?: 'google';
    requestedRole?: RoleKey;
  };
}

interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  roleKey: RoleKey;
  organizationName?: string;
  domain?: string;
  departmentId?: string;
  skills?: string[];
  authProvider?: 'local' | 'google';
  staffInviteCode?: string;
  selectedPlanCode?: string;
  billingCycle?: 'monthly' | 'annual';
}

interface AuthContextValue {
  currentUser: ActiveUserView | null;
  organization: Organization | null;
  department: { id: string; code: string; name: string } | null;
  technicianProfile: TechnicianWorkload | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  googleSignIn: (payload: {
    email: string;
    fullName?: string;
    googleIdToken?: string;
    requestedRole?: RoleKey;
  }) => Promise<GoogleSignInResult>;
  register: (payload: RegisterPayload) => Promise<{ email: string }>;
  updateProfile: (payload: {
    fullName?: string;
    departmentId?: string;
    availability?: string;
    skills?: string[];
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  currentUser: null,
  organization: null,
  department: null,
  technicianProfile: null,
  loading: true,
  login: async () => {},
  googleSignIn: async () => ({ status: 'REGISTRATION_REQUIRED' }),
  register: async () => ({ email: '' }),
  updateProfile: async () => {},
  logout: async () => {},
  refreshAuth: async () => {}
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<ActiveUserView | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [department, setDepartment] = useState<{ id: string; code: string; name: string } | null>(null);
  const [technicianProfile, setTechnicianProfile] = useState<TechnicianWorkload | null>(null);
  const [loading, setLoading] = useState(true);

  const applySession = (payload: AuthSessionPayload) => {
    setCurrentUser({
      ...payload.user,
      organizationName: payload.organization?.name || 'TechCare Internal Operations'
    });
    setOrganization(payload.organization);
    setDepartment(payload.department);
    setTechnicianProfile(payload.technicianProfile);
  };

  const clearSession = () => {
    clearAuthToken();
    setCurrentUser(null);
    setOrganization(null);
    setDepartment(null);
    setTechnicianProfile(null);
  };

  const refreshAuth = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const payload = await apiRequest<AuthSessionPayload>('/auth/me');
      applySession(payload);
    } catch (_err) {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = async (email: string, password: string) => {
    const res = await apiRequest<AuthSessionPayload & { token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    setAuthToken(res.token);
    applySession(res);
  };

  const googleSignIn = async (payload: {
    email: string;
    fullName?: string;
    googleIdToken?: string;
    requestedRole?: RoleKey;
  }): Promise<GoogleSignInResult> => {
    const res = await apiRequest<
      (AuthSessionPayload & { token: string; status: 'LOGGED_IN' }) | GoogleSignInResult
    >('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    if (res.status === 'LOGGED_IN' && 'token' in res) {
      setAuthToken(res.token);
      applySession(res);
      return { status: 'LOGGED_IN' };
    }
    return res as GoogleSignInResult;
  };

  const register = async (payload: RegisterPayload) => {
    const res = await apiRequest<{ registered: boolean; user: AuthUser }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return { email: res.user.email };
  };

  const updateProfile = async (payload: {
    fullName?: string;
    departmentId?: string;
    availability?: string;
    skills?: string[];
    currentPassword?: string;
    newPassword?: string;
  }) => {
    const res = await apiRequest<AuthSessionPayload>('/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload)
    });
    applySession(res);
  };

  const logout = async () => {
    try {
      if (getAuthToken()) {
        await apiRequest('/auth/logout', { method: 'POST', body: JSON.stringify({}) });
      }
    } catch (_err) {
      // Ignore network error on logout
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        organization,
        department,
        technicianProfile,
        loading,
        login,
        googleSignIn,
        register,
        updateProfile,
        logout,
        refreshAuth
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  return useContext(AuthContext);
}
