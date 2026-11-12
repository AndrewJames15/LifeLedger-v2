import React, { createContext, useContext, useMemo } from 'react';
import { useAuth } from '../../auth';

const AuthContext = createContext(null);
/** Facade only. The legacy Root owns the single useAuth.init subscription for Phase 1. */
export function AuthProvider({ children }) {
  const session = useAuth(s => s.session);
  const user = useAuth(s => s.user);
  const initializing = useAuth(s => s.initializing);
  const recovering = useAuth(s => s.recovering);
  const value = useMemo(() => ({
    status: initializing ? 'loading' : session ? 'signed-in' : 'signed-out',
    session, user, recovering,
    signIn: (...args) => useAuth.getState().signIn(...args),
    signOut: (...args) => useAuth.getState().signOut(...args),
    signUp: (...args) => useAuth.getState().signUp(...args),
  }), [initializing, session, user, recovering]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useV2Auth() {
  const state = useContext(AuthContext);
  if (!state) throw new Error('useV2Auth requires AuthProvider');
  return state;
}
