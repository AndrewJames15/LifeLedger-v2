import React from 'react';
import {Text,View} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,SectionHeader,QuickActionTile,OfflineBanner,Card} from '../components';
import {useStore} from '../../store';
const MODULES=[
 {title:'Accounts & transactions',icon:'wallet-outline',route:'Money'},
 {title:'Bills & payments',icon:'receipt-outline',route:'Bills'},
 {title:'Budgets',icon:'pie-chart-outline',route:'Budget'},
 {title:'Goals & savings',icon:'flag-outline',route:'Savings'},
 {title:'Grocery lists',icon:'cart-outline',route:'Grocery'},
 {title:'Subscriptions',icon:'repeat-outline',route:'Subscriptions'},
 {title:'Debts & loans',icon:'card-outline',route:'Debts'},
 {title:'Household supplies',icon:'home-outline',route:'Household'},
 {title:'Checklists',icon:'checkbox-outline',route:'Checklists'},
 {title:'Apartment',icon:'business-outline',route:'Apartment'},
 {title:'Insights',icon:'analytics-outline',route:'Insights'},
 {title:'Planner',icon:'calendar-outline',route:'Planner'},
 {title:'Life assistant',icon:'sparkles-outline',route:'Assistant'},
 {title:'Can I afford this?',icon:'calculator-outline',route:'Afford'},
 {title:'Life cost',icon:'trending-up-outline',route:'LifeCost'},
 ];
export function FinanceHub({navigation}){
 const {colors,spacing,typography}=useV2Theme();
 const {accounts=[],txns=[]}=useStore();
 const balance=accounts.reduce((n,a)=>n+(Number(a.balance)||0),0);
 return <Screen><Header title="Finance" subtitle="Available offline"/><OfflineBanner/>
   <Card><Text style={[typography.caption,{color:colors.textSecondary}]}>Across {accounts.length} accounts</Text>
    <Text style={[typography.pageTitle,{color:colors.text,marginVertical:spacing.xs}]}>{'₱'+balance.toLocaleString('en-PH',{maximumFractionDigits:2})}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>{txns.length} recorded transactions</Text></Card>
   <SectionHeader title="Your money tools"/>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>{MODULES.map(x=><QuickActionTile key={x.route} icon={x.icon} title={x.title} onPress={()=>navigation.navigate(x.route)}/>)}</View>
  </Screen>;
}
