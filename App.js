/** Complete LifeLedger v2 — standalone staging development app. */
import React from 'react';
import {V2ShellProviders} from './src/v2/app/V2ShellProviders';
import {StagingSetupScreen} from './src/v2/app/StagingSetupScreen';
const STAGING='https://gwblgxlzlchwvdqpnqao.supabase.co';
export default function App(){
 const url=(process.env.EXPO_PUBLIC_SUPABASE_URL||'').replace(/\/+$/,'');
 const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
 if(url!==STAGING||!key||key.startsWith('YOUR_'))return <StagingSetupScreen wrongUrl={!!url&&url!==STAGING}/>;
 const FullV2App=require('./src/v2/app/FullV2App').default;
 return <V2ShellProviders><FullV2App/></V2ShellProviders>;
}
