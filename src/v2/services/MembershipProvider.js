/** RLS-backed HOA membership. Never cache membership or HOA records offline. */
import React, {createContext,useCallback,useContext,useEffect,useMemo,useState} from 'react';
import {AppState} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useV2Network} from './NetworkProvider';
const MembershipContext=createContext(null);
export function MembershipProvider({user,role,children}) {
  const {online}=useV2Network();
  const [state,setState]=useState({loading:true,rows:[],error:null});
  const refresh=useCallback(async()=>{
    if(!user?.id||!['resident','guard'].includes(role)){
      setState({loading:false,rows:[],error:null});return;
    }
    if(online!==true){setState({loading:false,rows:[],error:'No connection. HOA access must be verified online.'});return;}
    setState(x=>({...x,loading:true,error:null}));
    try {
      const {data,error}=await supabase.from('hoa_memberships')
        .select('id,user_id,role,status,subdivision_id,property_id,full_name,created_at,reviewed_at')
        .eq('user_id',user.id).eq('role',role).order('created_at',{ascending:false});
      if(error)throw error;
      setState({loading:false,rows:data||[],error:null});
    } catch(e){setState({loading:false,rows:[],error:e?.message||'Could not verify membership.'});}
  },[online,role,user?.id]);
  useEffect(()=>{refresh();},[refresh]);
  useEffect(()=>{
    const sub=AppState.addEventListener('change',s=>{if(s==='active')refresh();});
    return ()=>sub.remove();
  },[refresh]);
  const active=state.rows.find(r=>r.status==='active')||null;
  const membership=active||state.rows[0]||null;
  const allowed=online===true&&!!active;
  const value=useMemo(()=>({...state,membership,active,allowed,online,refresh}),[state,active,membership,allowed,online,refresh]);
  return <MembershipContext.Provider value={value}>{children}</MembershipContext.Provider>;
}
export function useMembership(){const c=useContext(MembershipContext);if(!c)throw new Error('MembershipProvider missing');return c;}
