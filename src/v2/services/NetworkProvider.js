import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
const NetworkContext = createContext(null);
export function NetworkProvider({ children }) {
  const [state,setState] = useState({ online:null, details:null });
  useEffect(()=>{
    const unsubscribe = NetInfo.addEventListener(s => {
      const online = s.isConnected === false || s.isInternetReachable === false ? false
        : s.isConnected === true && s.isInternetReachable !== false ? true : null;
      setState({online, details:s.type});
    });
    return unsubscribe;
  },[]);
  const value = useMemo(()=>({...state, refresh:()=>NetInfo.refresh()}),[state]);
  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
}
export function useV2Network() {
  const value=useContext(NetworkContext);
  if (!value) throw new Error('useV2Network requires NetworkProvider');
  return value;
}
