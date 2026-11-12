/** Uses the existing auth store and legacy app without mounting a second auth listener. */
import React from 'react';
import LegacyApp from '../../../LegacyApp';
import { AuthProvider } from './AuthProvider';
export default function AuthenticatedLegacyShell() {
  return <AuthProvider><LegacyApp /></AuthProvider>;
}
