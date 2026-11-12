import { useCallback, useRef, useState } from 'react';
/** Synchronous ref lock prevents double taps, finally always releases it. */
export function useAsyncAction(action, onError) {
  const [loading,setLoading]=useState(false);
  const lock=useRef(false);
  const actionRef=useRef(action);
  const onErrorRef=useRef(onError);
  actionRef.current=action;
  onErrorRef.current=onError;
  const run=useCallback(async (...args)=>{
    if(lock.current) return undefined;
    lock.current=true; setLoading(true);
    try { return await actionRef.current?.(...args); }
    catch(error) {
      if(onErrorRef.current) onErrorRef.current(error);
      else console.warn('[LifeLedger V2] Action failed',error?.message||String(error));
      return undefined;
    } finally { lock.current=false; setLoading(false); }
  },[]);
  return { run, loading };
}
