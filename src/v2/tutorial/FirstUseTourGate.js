import React,{useEffect} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from '../../auth';
import {useMembership} from '../services/MembershipProvider';
import {tutorialKey} from './catalog';
/** The introduction never blocks sign-in or forces a backend request. */
export function FirstUseTourGate({navigation,mode}){
 const userId=useAuth(s=>s.user?.id);
 const member=useMembership();
 const role=mode==='guard'&&member.activeRole==='maintenance'?'maintenance':mode==='guard'?'guard':'resident';
 useEffect(()=>{
  if(!userId||(mode==='guard'&&!member.allowed))return;
  let active=true;const key=tutorialKey(userId,role);
  (async()=>{
   try{
    if(await AsyncStorage.getItem(key))return;
    await AsyncStorage.setItem(key,JSON.stringify({seen:true,completed:[],finished:false}));
    if(active)navigation.navigate('Tutorial',{autoStart:true});
   }catch{ /* Optional help must not interrupt normal app operation. */ }
  })();
  return ()=>{active=false;};
 },[userId,role,mode,member.allowed,navigation]);
 return null;
}
