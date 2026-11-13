import React from 'react';
import {Text} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,SectionHeader,Button} from '../components';
const SECTIONS=[
 ['Resident sign-in','Select Subdivision Resident, sign in or register, and wait for address approval. Your approved property controls which HOA records you can see.'],
 ['Reports and progress','In HOA, open Report tracking. Submit a category, title, description and suggested urgency. Save the tracking number; your HOA office assigns the final priority and worker.'],
 ['Personal finance','Your resident Finance tab contains six focused tools: accounts, budgets, savings goals, insights, affordability and life cost. Official HOA dues and receipts are under HOA → Finance. Personal tools work offline.'],
 ['Online voting','In HOA → Community, open Online Voting to see your own eligibility and any authorized ballot. Voting requires a verified second factor and Election Committee approval; official voting is disabled by default and online ballots cannot be changed after submission.'],
 ['Visitor passes','An approved resident may issue a visitor QR for authorized visits. A guard must validate every pass online before allowing entry.'],
 ['Field staff and guards','Select Guard / field staff at sign-in. An administrator issues a one-time email-bound invitation for Guard or Maintenance. A maintenance worker sees only assigned work.'],
 ['Secure completion photos','Maintenance personnel upload a JPEG or PNG after-photo. The server verifies it before allowing completion submission; an HOA administrator or secretary reviews the result.'],
 ['Help and safety','All HOA actions need internet access. For emergencies contact local emergency services rather than waiting for a report response.'],
];
export function HOAHelpScreen({navigation}){const {colors,typography,spacing}=useV2Theme();return <Screen><Header title="Help and tutorials" subtitle="Resident and field staff guide"/><Button title="Start interactive tutorial" onPress={()=>navigation.navigate('Tutorial')}/>
 {SECTIONS.map(([heading,body])=><Card key={heading} style={{marginTop:spacing.md}}><Text style={[typography.sectionTitle,{color:colors.text,marginBottom:spacing.sm}]}>{heading}</Text><Text style={[typography.body,{color:colors.textSecondary}]}>{body}</Text></Card>)}
 </Screen>}
