import { translate } from '../../language';
import {QuickStartCard} from '../../uiPolish';
import React from 'react';
import {Text,View} from 'react-native';
import {useStore} from '../../store';
import {useAuth} from '../../auth';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Badge,SectionHeader,QuickActionTile,OfflineBanner} from '../components';
const TASKS=[['Add transaction','add-circle-outline','Money'],['Add bill','receipt-outline','Bills'],['Grocery list','cart-outline','Grocery'],['Budget','pie-chart-outline','Budget']];
export function PersonalHome({navigation}){
 const {colors,typography,spacing}=useV2Theme();
 const {accounts=[],txns=[],bills=[],goals=[]}=useStore();
 const user=useAuth(s=>s.user);
 const balance=accounts.reduce((v,a)=>v+(Number(a.balance)||0),0);
 const month=new Date().toISOString().slice(0,7);
 const spending=txns.filter(t=>t.type==='expense'&&String(t.date||'').startsWith(month)).reduce((s,t)=>s+(Number(t.amount)||0),0);
 const due=bills.filter(b=>b.status!=='paid');
 const display=user?.user_metadata?.full_name||user?.email?.split('@')[0]||'there';
 return <Screen><Header title={'Hi, '+display} subtitle="Your money, clearly organized"/>
  <OfflineBanner/><QuickStartCard context="v2-personal-home" title="Welcome to LifeLedger"
  steps={['Add your first account and transaction.', 'Set upcoming bills and a simple budget.', 'Track your goals and Business Manager tools.']}/>
  <Card><Text style={[typography.caption,{color:colors.textSecondary}]}>All accounts</Text><Text style={[typography.display,{color:colors.text,marginVertical:spacing.xs}]}>{'₱'+balance.toLocaleString('en-PH',{maximumFractionDigits:2})}</Text>
   <View style={{flexDirection:'row',gap:spacing.md,flexWrap:'wrap'}}><Badge label={'₱'+spending.toLocaleString('en-PH')+' spent this month'} tone="neutral"/><Badge label={due.length+' bills to review'} tone={due.length?'pending':'success'}/></View></Card>
  <SectionHeader title={translate("Quick actions")}/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>{TASKS.map(([title,icon,route])=><QuickActionTile key={route} icon={icon} title={title} onPress={()=>navigation.navigate(route)}/>)}</View>
  <SectionHeader title="Your next steps"/>
  <Card><Text style={[typography.body,{color:colors.text}]}>Track transactions, manage bills, and keep your goals on course.</Text><Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>{goals.length||0} savings goals · Finance and Business stay available offline.</Text></Card>
 </Screen>;
}
