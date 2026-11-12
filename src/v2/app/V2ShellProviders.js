import React,{useEffect,useRef} from 'react';
import { ThemeProvider } from '../design/ThemeProvider';
import { NetworkProvider, useV2Network } from '../services/NetworkProvider';
import { ToastProvider,useToast } from '../components/Toast';
import { V2ErrorBoundary } from './V2ErrorBoundary';

function ReconnectToast(){
 const {online}=useV2Network();const toast=useToast();const previous=useRef(null);
 useEffect(()=>{if(previous.current===false&&online===true)toast.show('Back online','success');previous.current=online;},[online,toast]);
 return null;
}
export function V2ShellProviders({ children }) {
  return <V2ErrorBoundary>
    <ThemeProvider>
      <NetworkProvider>
        <ToastProvider><ReconnectToast/>{children}</ToastProvider>
      </NetworkProvider>
    </ThemeProvider>
  </V2ErrorBoundary>;
}
