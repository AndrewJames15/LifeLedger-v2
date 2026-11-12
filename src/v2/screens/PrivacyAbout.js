import React from 'react';
import {Text} from 'react-native';
import {Screen,Header,Card,SectionHeader} from '../components';
import {useV2Theme} from '../design/ThemeProvider';
export function PrivacyScreen(){const {colors,typography,spacing}=useV2Theme();return <Screen><Header title="Privacy information"/>
 <Card><Text style={[typography.body,{color:colors.text}]}>Personal finance records are stored on your device and may sync with your signed-in LifeLedger account. HOA services require internet access and are restricted by membership, server-side authorization, and private document access.</Text>
 <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.md}]}>This is an application data-handling summary, not a substitute for your HOA's published legal privacy notice. Ask your HOA office for its official policy and contact information.</Text></Card></Screen>}
export function AboutScreen(){const {colors,typography,spacing}=useV2Theme();return <Screen><Header title="About LifeLedger"/>
 <Card><Text style={[typography.sectionTitle,{color:colors.text}]}>LifeLedger v2</Text><Text style={[typography.body,{color:colors.textSecondary,marginTop:spacing.sm}]}>Your personal finance and Business Manager tools work offline. Resident and Guard HOA operations require online verification and approval by the HOA office.</Text>
 <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.lg}]}>Development build · Supabase staging only. HOA Admin web access is separate.</Text></Card></Screen>}
