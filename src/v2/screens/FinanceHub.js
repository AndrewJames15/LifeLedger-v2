import React from 'react';
import {Text,View} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,SectionHeader,QuickActionTile,OfflineBanner,Card,Button} from '../components';
import {useStore} from '../../store';

// Deliberately small: personal finance is a supporting feature, not a second
// generic banking/productivity app. HOA dues and receipts stay in the HOA tab.
export const FINANCE_MODULES=Object.freeze([
 {title:'Accounts & transactions',icon:'wallet-outline',route:'Money'},
 {title:'Budgets',icon:'pie-chart-outline',route:'Budget'},
 {title:'Savings goals',icon:'flag-outline',route:'Savings'},
 {title:'Spending insights',icon:'analytics-outline',route:'Insights'},
 {title:'Can I afford this?',icon:'calculator-outline',route:'Afford'},
 {title:'Life cost',icon:'trending-up-outline',route:'LifeCost'},
]);

export function FinanceHub({navigation}){
 const {colors,spacing,typography}=useV2Theme();
 const {accounts=[],txns=[]}=useStore();
 const balance=accounts.reduce((n,a)=>n+(Number(a.balance)||0),0);
 return <Screen>
  <Header title="Personal finance" subtitle="Six focused tools · Available offline"/>
  <OfflineBanner/>
  <Card>
   <Text style={[typography.caption,{color:colors.textSecondary}]}>Your personal accounts · Not your HOA balance</Text>
   <Text style={[typography.pageTitle,{color:colors.text,marginVertical:spacing.xs}]}>{'₱'+balance.toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}</Text>
   <Text style={[typography.caption,{color:colors.textSecondary}]}>{txns.length} recorded personal transactions</Text>
  </Card>
  <SectionHeader title="Your money tools"/>
  <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>
   {FINANCE_MODULES.map(x=><QuickActionTile key={x.route} icon={x.icon} title={x.title} onPress={()=>navigation.navigate(x.route)}/>)}
  </View>
  <View style={{height:spacing.lg}}/>
  <Card>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>HOA dues and payment receipts</Text>
   <Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.sm}]}>
    Official HOA charges, transfers, proof uploads and receipts are managed only in the HOA section. They require online verification and are not mixed with your personal accounts.
   </Text>
   <Button variant="secondary" title="Open HOA services" onPress={()=>navigation.navigate('HOA')}/>
  </Card>
 </Screen>;
}
