import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { View, Text } from 'react-native';
import { useV2Theme } from '../design/ThemeProvider';
const ToastContext = createContext(null);
export function ToastProvider({children}) {
  const [toast, setToast] = useState(null);
  const idRef=useRef(0);
  const show=useCallback((message,kind='info')=>setToast({message:String(message),kind,id:++idRef.current}),[]);
  const dismiss=useCallback(()=>setToast(null),[]);
  useEffect(()=>{
    if (!toast) return;
    const timer=setTimeout(()=>setToast(prev=>prev?.id===toast.id?null:prev),3500);
    return ()=>clearTimeout(timer);
  },[toast]);
  const {colors,spacing,radii}=useV2Theme();
  return <ToastContext.Provider value={{show,dismiss}}>
    {children}
    <View pointerEvents="box-none" style={{position:'absolute',top:48,left:16,right:16,zIndex:9999,elevation:20,alignItems:'center'}}>
      {toast ? <View pointerEvents="none" accessibilityRole="alert" style={{padding:spacing.md,borderRadius:radii.md,backgroundColor:toast.kind==='error'?colors.noticeError.background:colors.notice.background,borderWidth:1,borderColor:toast.kind==='error'?colors.noticeError.border:colors.notice.border}}>
        <Text style={{color:toast.kind==='error'?colors.noticeError.text:colors.notice.text}}>{toast.message}</Text>
      </View>:null}
    </View>
  </ToastContext.Provider>;
}
export function useToast() {
  const value=useContext(ToastContext);
  if(!value) throw new Error('useToast requires ToastProvider');
  return value;
}
