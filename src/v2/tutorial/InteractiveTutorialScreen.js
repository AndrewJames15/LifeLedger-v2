import React,{useEffect,useMemo,useState} from 'react';
import {Text,TextInput,View,Pressable} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../../auth';
import {usePortalMode} from '../../hoa/portalState';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Badge,Button,EmptyState} from '../components';
import {modulesForRole,quickTourIds,tutorialKey} from './catalog';

function TutorialCard({children}) {
 const {spacing}=useV2Theme();return <Card style={{marginTop:spacing.md}}>{children}</Card>;
}
const short=(value='')=>String(value).toLowerCase().replace(/[^a-z0-9]+/g,'');
function firstMatch(modules,focus){
 const f=short(focus);if(!f)return null;
 return modules.find(m=>short(m.title)===f||short(m.id)===f)||modules.find(m=>short(m.title).includes(f)||f.includes(short(m.title)))||null;
}
export function InteractiveTutorialScreen({navigation,route}){
 const {colors,typography,spacing,radii}=useV2Theme();
 const userId=useAuth(s=>s.user?.id);
 const mode=usePortalMode(s=>s.mode);
 const member=useMembership();
 const role=mode==='guard'&&member.activeRole==='maintenance'?'maintenance':mode==='guard'?'guard':'resident';
 const modules=useMemo(()=>modulesForRole(role),[role]);
 const steps=useMemo(()=>quickTourIds(role).map(id=>modules.find(m=>m.id===id)).filter(Boolean),[role,modules]);
 const storageKey=userId?tutorialKey(userId,role):null;
 const [view,setView]=useState(route?.params?.autoStart?'tour':'library');
 const [search,setSearch]=useState('');
 const [selected,setSelected]=useState(null);
 const [tourIndex,setTourIndex]=useState(0);
 const [buttonIndex,setButtonIndex]=useState(null);
 const [quizChoice,setQuizChoice]=useState(null);
 const [completed,setCompleted]=useState([]);
 const [notice,setNotice]=useState('');
 const current=view==='tour'?steps[tourIndex]:modules.find(m=>m.id===selected);
 useEffect(()=>{
  let alive=true;setCompleted([]);
  if(!storageKey)return ()=>{alive=false;};
  AsyncStorage.getItem(storageKey).then(value=>{
   if(!alive||!value)return;
   try{const payload=JSON.parse(value);const active=new Set(modules.map(m=>m.id));setCompleted(Array.isArray(payload.completed)?payload.completed.filter(id=>active.has(id)):[]);}catch{}
  }).catch(()=>{});
  return ()=>{alive=false;};
 },[storageKey,modules]);
 useEffect(()=>{
  const found=firstMatch(modules,route.params?.focus);
  if(found){setView('module');setSelected(found.id);setButtonIndex(null);setQuizChoice(null);}
 },[route.params?.focus,modules]);
 const save=async (ids,finished=false)=>{
  if(!storageKey)return;
  try{await AsyncStorage.setItem(storageKey,JSON.stringify({completed:ids,seen:true,finished,updatedAt:Date.now()}));}
  catch{setNotice('Tutorial progress could not be saved on this device. You can still continue.');}
 };
 const mark=async module=>{
  if(!module)return;
  const ids=completed.includes(module.id)?completed:[...completed,module.id];setCompleted(ids);await save(ids);
 };
 const exit=async()=>{await save(completed,true);navigation.goBack();};
 const pickModule=(module)=>{setView('module');setSelected(module.id);setButtonIndex(null);setQuizChoice(null);setNotice('');};
 const next=async()=>{
  await mark(current);
  if(tourIndex>=steps.length-1){await save([...new Set([...completed,current?.id])].filter(Boolean),true);setView('library');setNotice('Guided tour complete. Explore any module or replay it whenever you want.');}
  else{setTourIndex(i=>i+1);setButtonIndex(null);setQuizChoice(null);}
 };
 const start=()=>{setTourIndex(0);setButtonIndex(null);setQuizChoice(null);setView('tour');setNotice('Tap a practice button to reveal its purpose. Practice never changes HOA records.');};
 const openReal=module=>{
  if(!module?.target)return;
  // Navigation only: never run a database write, open a payment, or verify a gate pass.
  if(module.target.route==='Tabs')navigation.navigate('Tabs',{screen:module.target.tab});
  else navigation.navigate(module.target.route,module.target.params||{});
 };
 const matching=modules.filter(m=>(`${m.title} ${m.description} ${m.where} ${m.buttons.map(b=>b.label).join(' ')}`).toLowerCase().includes(search.toLowerCase().trim()));
 return <Screen>
  <Header title="Interactive tutorial" subtitle={`${role==='maintenance'?'Maintenance staff':role==='guard'?'Security guard':'Resident'} · Learn each module`} help={false}/>
  <View style={{flexDirection:'row',gap:spacing.sm,flexWrap:'wrap',marginBottom:spacing.md}}>
    <Button title="All modules" variant={view==='library'?'primary':'secondary'} onPress={()=>{setView('library');setNotice('');}}/>
    <Button title="Guided tour" variant={view==='tour'?'primary':'secondary'} onPress={start}/>
    <Button title="Close" variant="secondary" onPress={exit}/>
  </View>
  {notice?<Text accessibilityRole="alert" style={[typography.caption,{color:colors.textSecondary,marginBottom:spacing.sm}]}>{notice}</Text>:null}
  {view==='library'?<>
   <TutorialCard>
    <Text style={[typography.sectionTitle,{color:colors.text}]}>Learn at your pace</Text>
    <Text style={[typography.body,{color:colors.textSecondary,marginTop:spacing.sm}]}>Select a module to understand what it does. Tap the practice buttons to reveal the result safely. Open the actual screen when you are ready.</Text>
    <Text style={[typography.caption,{color:colors.brand,marginTop:spacing.sm}]}>{completed.length} / {modules.length} modules explored on this account and role</Text>
    <View style={{marginTop:spacing.md}}><Button title="Start step-by-step guided tour" onPress={start}/></View>
   </TutorialCard>
   <TextInput accessibilityLabel="Search tutorial modules and buttons" value={search} onChangeText={setSearch} placeholder="Search a module or button…" placeholderTextColor={colors.textSecondary} style={[typography.body,{backgroundColor:colors.surface,borderRadius:radii.md,borderColor:colors.border,borderWidth:1,padding:spacing.md,marginTop:spacing.md,color:colors.text,minHeight:48}]}/>
   {!matching.length?<EmptyState title="No matching tutorial" description="Try a different module or button name."/>:matching.map(module=><Pressable key={module.id} accessibilityRole="button" accessibilityLabel={`Learn ${module.title}`} onPress={()=>pickModule(module)} style={{minHeight:62,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,padding:spacing.md,borderRadius:radii.md,marginTop:spacing.sm,flexDirection:'row',alignItems:'center',gap:spacing.sm}}>
    <View style={{flex:1}}><Text style={[typography.sectionTitle,{color:colors.text}]}>{module.title}</Text><Text style={[typography.caption,{color:colors.textSecondary}]} numberOfLines={2}>{module.description}</Text></View>
    {completed.includes(module.id)?<Ionicons name="checkmark-circle" color={colors.brand} size={22}/>:<Ionicons name="chevron-forward" color={colors.textSecondary} size={22}/>}
   </Pressable>)}
  </>:null}
  {(view==='tour'||view==='module')&&current?<>
   <TutorialCard>
    {view==='tour'?<Text style={[typography.caption,{color:colors.brand}]}>{`Guided step ${tourIndex+1} of ${steps.length}`}</Text>:<Text style={[typography.caption,{color:colors.brand}]}>MODULE EXPLAINER</Text>}
    <Text accessibilityRole="header" style={[typography.pageTitle,{color:colors.text,marginTop:spacing.sm}]}>{current.title}</Text>
    <Text style={[typography.body,{color:colors.textSecondary,marginTop:spacing.sm}]}>{current.description}</Text>
    <Text style={[typography.caption,{color:colors.brand,marginTop:spacing.sm}]}>Find it: {current.where} · {current.online?'Internet required':'May work offline'}</Text>
    <View style={{height:spacing.md}}/>
    <Text style={[typography.sectionTitle,{color:colors.text}]}>What do these buttons do?</Text>
    <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.sm}]}>Tap a practice button. This is an explanation only; no real operation is performed.</Text>
    {current.buttons.map((b,i)=><Pressable key={`${current.id}-${i}`} accessibilityRole="button" accessibilityLabel={`Practice ${b.label}`} onPress={()=>{setButtonIndex(i);setQuizChoice(null);}} style={{borderRadius:radii.md,borderWidth:1,borderColor:buttonIndex===i?colors.brand:colors.border,backgroundColor:buttonIndex===i?colors.surfaceAlt:colors.surface,minHeight:48,padding:spacing.md,marginBottom:spacing.sm,flexDirection:'row',alignItems:'center',gap:spacing.sm}}>
      <Ionicons name="hand-left-outline" color={colors.brand} size={19}/><Text style={[typography.button,{color:colors.text,flex:1}]}>{b.label}</Text><Ionicons name="information-circle-outline" color={colors.brand} size={18}/>
    </Pressable>)}
    {buttonIndex!==null&&current.buttons[buttonIndex]?<View accessibilityRole="summary" style={{backgroundColor:colors.surfaceAlt,padding:spacing.md,borderRadius:radii.md,borderLeftWidth:3,borderLeftColor:colors.brand}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{current.buttons[buttonIndex].label}</Text>
      <Text style={[typography.body,{color:colors.text,marginTop:spacing.sm}]}>{current.buttons[buttonIndex].effect}</Text>
      {current.buttons[buttonIndex].caution?<Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>Important: {current.buttons[buttonIndex].caution}</Text>:null}
    </View>:null}
    {current.buttons.length>1&&buttonIndex!==null?<View style={{marginTop:spacing.lg}}>
     <Text style={[typography.label,{color:colors.text}]}>Knowledge check: which button would you use for this?</Text>
     {current.buttons.map((b,i)=><Pressable key={i} accessibilityRole="button" accessibilityLabel={`Answer ${b.label}`} onPress={()=>setQuizChoice(i)} style={{minHeight:44,justifyContent:'center',paddingHorizontal:spacing.sm}}><Text style={[typography.body,{color:colors.brand}]}>{i===quizChoice?'● ':'○ '}{b.label}</Text></Pressable>)}
     {quizChoice!==null?<Text accessibilityRole="alert" style={[typography.caption,{color:quizChoice===buttonIndex?colors.brand:colors.textSecondary}]}>{quizChoice===buttonIndex?'Correct! You recognized the selected button.':'That is another action. Try choosing the button you practiced.'}</Text>:null}
    </View>:null}
   </TutorialCard>
   <View style={{marginTop:spacing.md}}><Button title="Open actual module (navigation only)" variant="secondary" onPress={()=>openReal(current)}/></View>
   {view==='tour'?<View style={{flexDirection:'row',gap:spacing.sm,marginTop:spacing.sm}}>
     <View style={{flex:1}}><Button title="Previous" variant="secondary" disabled={tourIndex===0} onPress={()=>{setTourIndex(i=>i-1);setButtonIndex(null);setQuizChoice(null);}}/></View>
     <View style={{flex:2}}><Button title={tourIndex===steps.length-1?'Finish tour':'Next module'} onPress={next}/></View>
    </View>:<View style={{marginTop:spacing.sm}}><Button title={completed.includes(current.id)?'Back to modules':'Mark learned & browse modules'} onPress={async()=>{await mark(current);setView('library');}}/></View>}
  </>:null}
  <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.xl}]}>Tutorial data is saved on this device for this account and active role. The tutorial does not bypass membership verification or execute any HOA action.</Text>
 </Screen>;
}
