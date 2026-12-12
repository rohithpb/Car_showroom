import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';

const LOCAL_SESSION_KEY = 'nfs_garage_admin_session';
const DEFAULT_LOCAL_EMAIL = 'admin@gmail.com';
const DEFAULT_LOCAL_PASS = 'admin@123';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (isFirebaseConfigured && auth) {
      const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
        if (firebaseUser) {
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            mode: 'firebase',
          });
        } else {
          // Preserve local admin session if Firebase Auth user isn't created/enabled yet
          try {
            const saved = window.localStorage.getItem(LOCAL_SESSION_KEY);
            setUser(saved ? JSON.parse(saved) : null);
          } catch {
            setUser(null);
          }
        }
        setAuthLoading(false);
      });
      return () => unsubscribe();
    }

    // Local persistence session fallback when Firebase Web App keys are not yet configured
    try {
      const saved = window.localStorage.getItem(LOCAL_SESSION_KEY);
      if (saved) {
        setUser(JSON.parse(saved));
      }
    } catch {
      // Ignore invalid local session
    }
    setAuthLoading(false);
    return undefined;
  }, []);

  const login = async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error('Email and password are required.');
    }

    if (isFirebaseConfigured && auth) {
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const nextUser = {
          uid: cred.user.uid,
          email: cred.user.email,
          mode: 'firebase',
        };
        setUser(nextUser);
        return nextUser;
      } catch (err) {
        if (
          cleanEmail === DEFAULT_LOCAL_EMAIL &&
          password === DEFAULT_LOCAL_PASS
        ) {
          // If Firebase Email/Password is enabled and admin@gmail.com doesn't exist yet, auto-provision it once
          if (err?.code === 'auth/user-not-found' || err?.code === 'auth/invalid-credential') {
            try {
              const created = await createUserWithEmailAndPassword(auth, cleanEmail, password);
              const nextUser = {
                uid: created.user.uid,
                email: created.user.email,
                mode: 'firebase',
              };
              setUser(nextUser);
              return nextUser;
            } catch {
              // Fall back to local admin session if Firebase Auth isn't enabled or email already exists with another password
            }
          }

          const localUser = {
            uid: 'local-admin-1',
            email: cleanEmail,
            mode: 'local',
          };
          window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
          setUser(localUser);
          return localUser;
        }
        throw new Error('Invalid admin email or access passcode.');
      }
    }

    // Local mode verification
    if (
      cleanEmail === DEFAULT_LOCAL_EMAIL &&
      password === DEFAULT_LOCAL_PASS
    ) {
      const localUser = {
        uid: 'local-admin-1',
        email: cleanEmail,
        mode: 'local',
      };
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(localUser));
      setUser(localUser);
      return localUser;
    }

    throw new Error('Invalid admin email or access passcode.');
  };

  const logout = async () => {
    if (isFirebaseConfigured && auth) {
      await signOut(auth);
    }
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        isFirebaseConfigured,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
