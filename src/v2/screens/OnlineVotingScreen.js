import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Text,TextInput,View} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,Badge,Skeleton,EmptyState,ErrorState,OnlineOnlyNotice} from '../components';

const readable=d=>d?new Date(d).toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'})+' PHT':'—';
const safeMessage=e=>e?.message||'Unable to contact election service. Please retry.';
export function OnlineVotingScreen(){
 const {allowed,online,loading:membershipLoading,refresh}=useMembership();
 const {colors,spacing,typography}=useV2Theme();
 const [elections,setElections]=useState([]),[chosen,setChosen]=useState(null),[ballot,setBallot]=useState(null);
 const [selected,setSelected]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [receipt,setReceipt]=useState(''),[verifyCode,setVerifyCode]=useState(''),[verified,setVerified]=useState(null);
 const [factor,setFactor]=useState(null),[enrollment,setEnrollment]=useState(null),[otp,setOtp]=useState('');
 const inFlight=useRef(false);
 const loadElections=useCallback(async()=>{
  if(!online||!allowed){setElections([]);return;}
  setBusy(true);setError('');
  try{const {data,error:e}=await supabase.from('hoa_elections')
   .select('id,title,scheduled_on,description,status').eq('status','announced')
   .order('scheduled_on',{ascending:false}).limit(30);
   if(e)throw e;setElections(data||[]);
  }catch(e){setError(safeMessage(e));}finally{setBusy(false);}
 },[online,allowed]);
 useEffect(()=>{loadElections();},[loadElections]);
 const inspect=async election=>{
  setChosen(election);setSelected([]);setBallot(null);setReceipt('');setVerified(null);setEnrollment(null);setFactor(null);setOtp('');setError('');setBusy(true);
  try{const {data,error:e}=await supabase.rpc('hoa_online_my_ballot',{p_election:election.id});
    if(e)throw e;setBallot(data);
  }catch(e){setError(e?.code==='PGRST202'||/function.*not found|does not exist/i.test(e?.message||'')?'Online voting is not installed or activated for this HOA yet.':safeMessage(e));}finally{setBusy(false);}
 };
 const refreshBallot=async()=>{if(chosen)await inspect(chosen);else await loadElections();};
 const allowedFor=(candidate)=>{
  const limit=Number(ballot?.rules?.[candidate.position]||0);
  return selected.includes(candidate.id)||selected.filter(id=>ballot?.options?.find(o=>o.id===id)?.position===candidate.position).length<limit;
 };
 const toggleCandidate=o=>{
  if(selected.includes(o.id)){setSelected(s=>s.filter(id=>id!==o.id));return;}
  if(allowedFor(o))setSelected(s=>[...s,o.id]);
  else Alert.alert('Selection limit',`You may choose up to ${ballot.rules[o.position]} for ${o.position}.`);
 };
 const submit=()=>{
  if(inFlight.current||busy||!chosen||!ballot?.available||!ballot?.eligible||ballot?.already_voted||ballot?.requires_mfa)return;
  if(!selected.length&&!ballot?.allow_abstain){setError('Select at least one candidate.');return;}
  const picks=selected.map(id=>ballot.options.find(o=>o.id===id)).filter(Boolean).map(o=>`${o.position}: ${o.name}`);
  const explanation=picks.length?picks.join('\n'):'Abstain from all positions';
  Alert.alert('Submit official ballot?',`${explanation}\n\nYou cannot edit or submit another ballot after confirmation.`,[
   {text:'Review again',style:'cancel'},
   {text:'Submit ballot',onPress:async()=>{
    if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');
    try{const {data,error:e}=await supabase.rpc('hoa_online_cast',{p_election:chosen.id,p_choices:selected});
      if(e)throw e;
      setReceipt(String(data));setSelected([]);
      const {data:again,error:re}=await supabase.rpc('hoa_online_my_ballot',{p_election:chosen.id});
      if(!re)setBallot(again);
      Alert.alert('Ballot recorded','Your confidential ballot was submitted. Save the verification code displayed on this screen.');
    }catch(e){setError(safeMessage(e)+' If the connection failed, refresh your voting status before attempting again.');}
    finally{setBusy(false);inFlight.current=false;}
   }}
  ]);
 };
 const startMfa=async()=>{
  setBusy(true);setError('');
  try{
   const {data,error:e}=await supabase.auth.mfa.listFactors();if(e)throw e;
   const existing=(data?.totp||[]).find(x=>x.status==='verified');
   if(existing){setFactor(existing.id);setEnrollment(null);}
   else{
    const r=await supabase.auth.mfa.enroll({factorType:'totp'});if(r.error)throw r.error;
    setFactor(r.data.id);setEnrollment(r.data.totp);
   }
  }catch(e){setError(safeMessage(e));}finally{setBusy(false);}
 };
 const confirmMfa=async()=>{
  if(!factor||!/^[0-9]{6}$/.test(otp))return setError('Enter the six-digit code from your authenticator app.');
  setBusy(true);setError('');
  try{
   const challenge=await supabase.auth.mfa.challenge({factorId:factor});if(challenge.error)throw challenge.error;
   const result=await supabase.auth.mfa.verify({factorId:factor,challengeId:challenge.data.id,code:otp});
   if(result.error)throw result.error;
   setOtp('');setEnrollment(null);setFactor(null);
   if(chosen){const {data,error:e}=await supabase.rpc('hoa_online_my_ballot',{p_election:chosen.id});
    if(e)throw e;setBallot(data);}
  }catch(e){setError(safeMessage(e));}finally{setBusy(false);}
 };
 const checkReceipt=async()=>{
  if(!chosen)return;
  setBusy(true);setError('');
  try{const {data,error:e}=await supabase.rpc('hoa_online_verify_receipt',{p_election:chosen.id,p_receipt:verifyCode.trim()});
    if(e)throw e;setVerified(Boolean(data));
  }catch(e){setError(safeMessage(e));}finally{setBusy(false);}
 };
 if(online!==true)return <Screen><Header title="Online voting" subtitle="Online-only election service"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(membershipLoading)return <Screen><Header title="Online voting"/><Skeleton label="Confirming your HOA membership…"/></Screen>;
 if(!allowed)return <Screen><Header title="Online voting"/><ErrorState message="Approved HOA Resident membership is required." onRetry={refresh}/></Screen>;
 const info=<Text style={[typography.caption,{color:colors.textSecondary}]}>Online voting is available only if your Election Committee has finalized the ballot and the HOA has independently authorized this voting method. Your selections are not shown in HOA administrator screens. Election privacy must be independently audited.</Text>;
 return <Screen><Header title="Online voting" subtitle="Election Committee-controlled ballot"/>
  <Card>{info}<View style={{height:spacing.sm}}/><Text style={[typography.caption,{color:colors.textSecondary}]}>Election times are displayed in Philippine Standard Time.</Text></Card>
  <View style={{height:spacing.md}}/>
  {!chosen?<>
    <Button title="Refresh elections" variant="secondary" onPress={loadElections}/>
    {busy?<Skeleton label="Loading elections…"/>:!elections.length?<EmptyState title="No announced elections" description="The HOA has not announced an election."/>:
    elections.map(e=><Card key={e.id} style={{marginTop:spacing.sm}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{e.title}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.sm}]}>{e.scheduled_on}</Text>
      <Button title="View eligibility and ballot" onPress={()=>inspect(e)}/>
    </Card>)}
  </>:<>
    <Button title="Back to elections" variant="secondary" onPress={()=>{setChosen(null);setBallot(null);setReceipt('');setError('');}}/>
    <Text style={[typography.sectionTitle,{color:colors.text,marginVertical:spacing.md}]}>{chosen.title}</Text>
    {ballot?<Card>
      <Text style={[typography.body,{color:colors.text}]}>Opens: {readable(ballot.opens_at)}</Text>
      <Text style={[typography.body,{color:colors.text}]}>Closes: {readable(ballot.closes_at)}</Text>
      <View style={{height:spacing.sm}}/>
      <Badge label={ballot.already_voted?'Ballot recorded':!ballot.authorized?'Not authorized':!ballot.available?'Not open':ballot.eligible?'Eligible':'Not eligible'}
       tone={ballot.already_voted?'success':ballot.available&&ballot.eligible?'success':'pending'}/>
      {!ballot.available?<Text style={[typography.body,{color:colors.textSecondary,marginTop:spacing.sm}]}>{ballot.reason||'Electronic ballot unavailable.'}</Text>:null}
      {!ballot.eligible?<Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>The Election Committee must mark your account eligible. Contact them to request a voter roll review.</Text>:null}
    </Card>:busy?<Skeleton label="Loading ballot…"/>:null}
    {ballot?.available&&ballot?.eligible&&!ballot?.already_voted?<>
      {ballot.requires_mfa?<Card style={{marginTop:spacing.md}}>
        <Text style={[typography.sectionTitle,{color:colors.text}]}>Two-factor verification required</Text>
        <Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.sm}]}>Use a time-based authenticator app for this voting pilot. SMS OTP is not integrated.</Text>
        {!factor?<Button title="Set up or verify authenticator" onPress={startMfa}/>:
         <>
          {enrollment?.uri?<View style={{alignItems:'center',marginVertical:spacing.md}}><QRCode value={enrollment.uri} size={180}/>
            <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>Scan with your authenticator app. Keep your setup key private.</Text></View>:null}
          <TextInput accessibilityLabel="Authenticator six-digit code" value={otp} onChangeText={setOtp}
           keyboardType="number-pad" maxLength={6} placeholder="Six-digit code" placeholderTextColor={colors.textSecondary}
           style={[typography.body,{color:colors.text,borderColor:colors.border,borderWidth:1,borderRadius:8,padding:12,marginVertical:spacing.sm}]}/>
          <Button title="Verify authenticator" disabled={busy} onPress={confirmMfa}/>
         </>}
      </Card>:<>
       <Text style={[typography.sectionTitle,{color:colors.text,marginVertical:spacing.md}]}>Choose candidates</Text>
       {Object.entries(ballot.rules||{}).map(([position,limit])=><Card key={position} style={{marginBottom:spacing.sm}}>
        <Text style={[typography.sectionTitle,{color:colors.text}]}>{position}</Text>
        <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.sm}]}>Choose up to {limit}</Text>
        {ballot.options.filter(o=>o.position===position).map(o=><View key={o.id} style={{marginBottom:spacing.sm}}>
         <Button title={`${selected.includes(o.id)?'✓ ':''}${o.name}`} variant={selected.includes(o.id)?'primary':'secondary'}
          disabled={busy||!allowedFor(o)} onPress={()=>toggleCandidate(o)}/>
        </View>)}
       </Card>)}
       <Button title="Review and submit ballot" disabled={busy||(!selected.length&&!ballot.allow_abstain)} onPress={submit}/>
       <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.md}]}>Submission is final. Never share your password, authenticator code or ballot selections.</Text>
      </>}
    </>:null}
    {receipt?<Card style={{marginTop:spacing.md}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>Private confirmation receipt</Text>
      <Text selectable style={[typography.body,{color:colors.text,marginVertical:spacing.sm}]}>{receipt}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>Save this code securely now. For ballot secrecy, it is not linked to your identity and cannot be recovered from your voter profile.</Text>
    </Card>:null}
    {ballot?.already_voted?<Card style={{marginTop:spacing.md}}>
      <Text style={[typography.body,{color:colors.text}]}>Your vote is recorded. You cannot vote again.</Text>
      <TextInput accessibilityLabel="Check ballot receipt code" value={verifyCode} onChangeText={v=>{setVerifyCode(v);setVerified(null);}}
       autoCapitalize="none" placeholder="Enter saved receipt code" placeholderTextColor={colors.textSecondary}
       style={[typography.body,{color:colors.text,borderWidth:1,borderColor:colors.border,borderRadius:8,padding:12,marginVertical:spacing.sm}]}/>
      <Button title="Check receipt" variant="secondary" disabled={busy} onPress={checkReceipt}/>
      {verified!==null?<Text style={[typography.body,{color:colors.text,marginTop:spacing.sm}]}>{verified?'Receipt recorded in election ballot box.':'Receipt not found for this election.'}</Text>:null}
    </Card>:null}
    <View style={{height:spacing.md}}/><Button title="Refresh voting status" variant="secondary" onPress={refreshBallot}/>
  </>}
  {error?<Text accessibilityRole="alert" style={[typography.body,{color:colors.danger||'#a11',marginTop:spacing.md}]}>{error}</Text>:null}
 </Screen>;
}
