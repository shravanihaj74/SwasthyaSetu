import React, { createContext, useContext, useState, useCallback } from 'react';

export const AuthContext = createContext(null);

// Status values:
//   'approved'            – can log in normally
//   'pending_verification' – login blocked, show pending screen
//   'rejected'            – login blocked, show rejected message

// API Base URL
const API_URL = 'http://localhost:5000/api';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = sessionStorage.getItem('ss_user');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [authError, setAuthError] = useState('');

  // Login API request
  const login = useCallback(async (mobile, password) => {
    setAuthError('');

    // Hardcoded Admin Bypass
    if (mobile.toLowerCase() === 'admin@swasthyasetu.com') {
      if (password === 'admin123') {
        const adminUser = {
          _id: 'admin_static_1',
          name: 'System Admin',
          role: 'admin',
          email: 'admin@swasthyasetu.com',
          status: 'approved',
        };
        setUser(adminUser);
        sessionStorage.setItem('ss_user', JSON.stringify(adminUser));
        sessionStorage.setItem('ss_token', 'hardcoded_admin_token');
        return { ok: true, status: 'approved', role: 'admin' };
      } else {
        setAuthError('Invalid admin password.');
        return { ok: false };
      }
    }

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ mobile, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.message || 'Login failed. Please try again.');
        return { ok: false };
      }

      if (data.status === 'rejected') {
        setAuthError('Your registration has been rejected. Please contact support.');
        return { ok: false };
      }

      setUser(data);
      sessionStorage.setItem('ss_user', JSON.stringify(data));
      // Save token for authenticated requests
      sessionStorage.setItem('ss_token', data.token);

      return { ok: true, status: data.status, role: data.role };
    } catch (error) {
      console.error('Login error:', error);
      setAuthError('Unable to connect to the server.');
      return { ok: false };
    }
  }, []);

  // Register API request
  const register = useCallback(async (formData) => {
    setAuthError('');
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setAuthError(data.message || 'Registration failed. Please try again.');
        return false;
      }

      setUser(data);
      sessionStorage.setItem('ss_user', JSON.stringify(data));
      // Save token for authenticated requests
      sessionStorage.setItem('ss_token', data.token);

      return { ok: true, status: data.status };
    } catch (error) {
      console.error('Registration error:', error);
      setAuthError('Unable to connect to the server.');
      return false;
    }
  }, []);

  const approveUser = useCallback(async (userId) => {
    try {
      const res = await fetch(`${API_URL}/admin/approve/${userId}`, { method: 'PUT' });
      if (!res.ok) {
        console.error('Approve failed with status:', res.status);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Approve fetch error:', err);
      return false;
    }
  }, []);

  const rejectUser = useCallback(async (userId) => {
    try {
      const res = await fetch(`${API_URL}/admin/reject/${userId}`, { method: 'PUT' });
      if (!res.ok) {
        console.error('Reject failed with status:', res.status);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Reject fetch error:', err);
      return false;
    }
  }, []);

  const getPendingUsers = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/admin/pending`);
      if (res.ok) {
        const data = await res.json();
        return data.map(u => ({ ...u, id: u._id.toString() }));
      }
      return [];
    } catch { return []; }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/healthworker/patients`);
      if (res.ok) return await res.json();
      return [];
    } catch { return []; }
  }, []);

  const registerPatient = useCallback(async (patientData) => {
    try {
      const res = await fetch(`${API_URL}/healthworker/register-patient`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patientData)
      });
      return res.ok;
    } catch { return false; }
  }, []);

  const recordVitals = useCallback(async (patientId, vitalData) => {
    try {
      const res = await fetch(`${API_URL}/healthworker/vitals/${patientId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vitalData)
      });
      return res.ok;
    } catch { return false; }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    sessionStorage.removeItem('ss_user');
    sessionStorage.removeItem('ss_token');
  }, []);

  return (
    <AuthContext.Provider value={{
      user, login, register, logout, authError, setAuthError,
      approveUser, rejectUser, getPendingUsers,
      fetchPatients, registerPatient, recordVitals,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export const ROLE_HOME = {
  patient: '/patient/dashboard',
  healthworker: '/healthworker/dashboard',
  doctor: '/doctor/dashboard',
  pharmacy: '/pharmacy/dashboard',
  admin: '/admin/dashboard',
};
