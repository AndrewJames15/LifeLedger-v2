import React,{useEffect,useState} from 'react';
import {V2ShellProviders} from './src/v2/app/V2ShellProviders';
import {StagingSetupScreen} from './src/v2/app/StagingSetupScreen';
import {useLanguage} from './src/language';
const STAGING='https://gwblgxlzlchwvdqpnqao.supabase.co';
const PRODUCTION='https://zwsztvujodjbnqlzffhh.supabase.co';

function ProductionGate({children}){
 const [state,setState]=useState('checking'),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  let current=true;
  const {supabase}=require('./src/lib/supabase');
  supabase.rpc('hoa_ops_schema_ready').then(({data,error})=>{
   if(current)setState(!error&&data===true?'ready':'blocked');
  }).catch(()=>{if(current)setState('blocked');});
  return ()=>{current=false;};
 },[attempt]);
 if(state==='ready')return children;
 return <StagingSetupScreen production databaseState={state} retry={()=>{
  setState('checking');setAttempt(value=>value+1);
 }}/>;
}

export default function App(){
 useLanguage(state=>state.choice);
 useEffect(()=>{void useLanguage.getState().hydrate();},[]);
 const production=process.env.EXPO_PUBLIC_LIFELEDGER_RELEASE==='production';
 const expected=production?PRODUCTION:STAGING;
 const url=(process.env.EXPO_PUBLIC_SUPABASE_URL||'').replace(/\/+$/,'');
 const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY||'';
 if(url!==expected||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)){
  return <StagingSetupScreen production={production} wrongUrl={!!url&&url!==expected}/>;
 }
 const FullV2App=require('./src/v2/app/FullV2App').default;
 const app=<V2ShellProviders><FullV2App/></V2ShellProviders>;
 return production?<ProductionGate>{app}</ProductionGate>:app;
}
