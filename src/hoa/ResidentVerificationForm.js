import { translate } from '../language';
import React, { useMemo, useState } from 'react';
import {
  FlatList, KeyboardAvoidingView, Modal,
  Platform, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, SPACE, TYPE, RADII, liveStyleSheet } from '../theme';
import { COMMUNITY_NAME } from './community';

const TRIM = value => String(value || '').trim();
const COMMON_NUMBERS = Array.from({ length: 100 }, (_, index) => String(index + 1));

export function validateResidentAddress(address) {
  const phase = TRIM(address?.phase);
  const block = TRIM(address?.block);
  const lot = TRIM(address?.lot);
  if (!phase || phase.length > 80) return 'Enter your registered phase (1–80 characters).';
  if (!block || block.length > 40) return 'Choose or enter a block (1–40 characters).';
  if (!lot || lot.length > 40) return 'Choose or enter a lot (1–40 characters).';
  return null;
}

export function validateResidentDetails(name, phone) {
  const cleanName = TRIM(name).replace(/\s+/g, ' ');
  if (cleanName.length < 3 || cleanName.length > 120) return 'Enter your full legal name (3–120 characters).';
  if (/[<>\x00-\x1F\x7F]/.test(cleanName) || !/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(cleanName)) {
    return 'Enter a valid name using letters, spaces, and usual name punctuation.';
  }
  const cleanPhone = TRIM(phone).replace(/[\s().-]/g, '');
  if (!/^(09\d{9}|\+639\d{9}|639\d{9})$/.test(cleanPhone)) {
    return 'Enter a valid Philippine mobile number, e.g. 09171234567 or +639171234567.';
  }
  return null;
}

function FieldLabel({ title, hint }) {
  return <View style={s.fieldHeading}>
    <Text style={s.label}>{title}</Text>
    {hint ? <Text style={s.hint}>{hint}</Text> : null}
  </View>;
}

/** Native searchable combo-box; all selections have >=48dp touch targets. */
function ComboBox({ title, hint, value, choices, placeholder, disabled, onChoose, allowCustom = false, maxLength = 40 }) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const unique = useMemo(() => [...new Set((choices || []).map(String).filter(Boolean))]
    .sort((a,b) => a.localeCompare(b, undefined, {numeric:true,sensitivity:'base'})), [choices]);
  const filtered = useMemo(() => unique.filter(x => x.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).slice(0, 70), [query,unique]);
  const typed = query.trim();
  const customValid = allowCustom && typed.length >= 1 && typed.length <= maxLength && !unique.some(x=>x.toLowerCase()===typed.toLowerCase());
  function close() { setVisible(false); setQuery(''); }
  function choose(next) { onChoose(next); close(); }
  return <View style={s.fieldGroup}>
    <FieldLabel title={title} hint={hint}/>
    <Pressable accessibilityRole="button" accessibilityLabel={`Choose ${title}`} accessibilityState={{disabled:!!disabled}}
      disabled={disabled} onPress={() => {setQuery('');setVisible(true);}}
      style={({pressed})=>[s.select,disabled&&s.disabled,pressed&&s.pressed]}>
      <Text style={[s.selectText,!value&&s.placeholder]} numberOfLines={2}>{value || placeholder}</Text>
      <Ionicons name="chevron-down-outline" size={20} color={C.muted}/>
    </Pressable>
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView style={s.modalBackdrop} behavior={Platform.OS==='ios'?'padding':undefined}>
        <View style={s.modalCard}>
          <View style={s.modalHeader}>
            <Text style={s.modalTitle}>{title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={translate("Close selection")} onPress={close} style={s.modalClose}>
              <Ionicons name="close" size={22} color={C.ink}/>
            </Pressable>
          </View>
          <TextInput style={s.search} value={query} onChangeText={setQuery} maxLength={maxLength}
            placeholder={allowCustom?translate("Search or type your value"):translate("Search available options")}
            placeholderTextColor={C.muted} autoCapitalize="none" autoCorrect={false}/>
          <FlatList data={filtered} keyExtractor={item=>item} keyboardShouldPersistTaps="handled"
            style={s.results} initialNumToRender={12}
            renderItem={({item})=><Pressable accessibilityRole="button" accessibilityLabel={`Select ${item}`}
              style={({pressed})=>[s.option,pressed&&s.pressed]} onPress={()=>choose(item)}>
              <Text style={s.optionText}>{item}</Text>
              {item===value?<Ionicons name="checkmark" color={C.primary} size={19}/>:null}
            </Pressable>}
            ListEmptyComponent={<Text style={s.emptyText}>{translate("No matching suggestions.")} {allowCustom?'You may enter a custom registered value.':'Check the spelling or ask your HOA.'}</Text>}/>
          {customValid?<Pressable accessibilityRole="button" style={s.customButton} onPress={()=>choose(typed)}>
            <Ionicons name="add-circle-outline" size={19} color={C.onPrimary}/>
            <Text style={s.customButtonText}>Use “{typed}”</Text>
          </Pressable>:null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  </View>;
}

function TextField({title,hint,value,onChangeText,placeholder,keyboardType='default',autoCapitalize='words',error,maxLength=120,disabled=false}) {
  return <View style={s.fieldGroup}>
    <FieldLabel title={title} hint={hint}/>
    <TextInput style={[s.textField,error&&s.inputError,disabled&&s.disabled]} value={value} onChangeText={onChangeText} editable={!disabled}
      placeholder={placeholder} placeholderTextColor={C.muted} autoCapitalize={autoCapitalize}
      keyboardType={keyboardType} autoCorrect={false} maxLength={maxLength}
      accessibilityLabel={title}/>
    {error?<Text accessibilityRole="alert" style={s.error}>{error}</Text>:null}
  </View>;
}

function PrimaryAction({title,disabled,onPress}) {
  return <Pressable accessibilityRole="button" accessibilityState={{disabled:!!disabled}}
    disabled={disabled} onPress={onPress} style={({pressed})=>[s.action,disabled&&s.disabled,pressed&&s.pressed]}>
    <Text style={s.actionLabel}>{title}</Text>
  </Pressable>;
}

export function ResidentVerificationForm({
  address, updateAddress, matchedAddress, working, findAddress, property,
  name, setName, phone, setPhone, submitApplication,
}) {
  const [addressError,setAddressError] = useState('');
  const [detailsError,setDetailsError] = useState('');
  const [attempted,setAttempted] = useState(false);
  function change(field,value){
    updateAddress(field,value);setAddressError('');
    if(field==='phase') { updateAddress('block','');updateAddress('lot',''); }
    else if(field==='block') updateAddress('lot','');
  }
  function handleFind(){
    const failure=validateResidentAddress(address);
    setAddressError(failure||'');
    if(failure)return;
    findAddress();
  }
  function handleSubmit(){
    setAttempted(true);
    const failure=validateResidentDetails(name,phone);
    setDetailsError(failure||'');
    if(failure)return;
    submitApplication();
  }
  return <View>
    <Text style={s.sectionLabel}>{translate("1. Your registered address")}</Text>
    <Text style={s.help}>Enter your phase, block, and lot as recorded in the HOA property registry.</Text>
    <TextField title="Phase" value={address.phase} placeholder="e.g. Phase 2" maxLength={80} disabled={working}
      onChangeText={v=>change('phase',v)}/>
    <View style={s.twoColumns}>
      <View style={s.column}>
        <ComboBox title="Block" hint={translate("Registered block label")} value={address.block}
          placeholder={translate("Choose / type")} disabled={!address.phase||working}
          choices={COMMON_NUMBERS} allowCustom onChoose={v=>change('block',v)}/>
      </View>
      <View style={s.column}>
        <ComboBox title="Lot" hint={translate("Registered lot label")} value={address.lot}
          placeholder={translate("Choose / type")} disabled={!address.block||working}
          choices={COMMON_NUMBERS} allowCustom onChoose={v=>change('lot',v)}/>
      </View>
    </View>
    {addressError?<Text accessibilityRole="alert" style={s.error}>{addressError}</Text>:null}
    <PrimaryAction title={working?translate("Checking address…"):translate("Find my registered property")} disabled={working} onPress={handleFind}/>
    {matchedAddress?<View style={s.successBox}>
      <Ionicons name="checkmark-circle" color={C.primary} size={20}/>
      <Text style={s.infoText}>{COMMUNITY_NAME} · {matchedAddress.phase_name} · Block {matchedAddress.block}, Lot {matchedAddress.lot}</Text>
    </View>:null}
    <Text style={[s.sectionLabel,{marginTop:SPACE.xl}]}>{translate("2. Your contact information")}</Text>
    <Text style={s.help}>Use the name you can verify with the HOA. Staff will review your application and evidence.</Text>
    <TextField title={translate("Full legal name")} hint="As shown on your residency documents" value={name}
      placeholder="e.g. Maria Dela Cruz" onChangeText={v=>{setName(v);setDetailsError('');}} maxLength={120}
      error={attempted&&validateResidentDetails(name,phone)?.includes('name')?detailsError:null}/>
    <TextField title={translate("Mobile number")} hint="Philippine mobile number, 09 or +63 format" value={phone}
      placeholder="e.g. 09171234567" keyboardType="phone-pad" autoCapitalize="none"
      onChangeText={v=>{setPhone(v);setDetailsError('');}} maxLength={24}
      error={attempted&&detailsError&&!detailsError.includes('name')?detailsError:null}/>
    <Text style={[s.sectionLabel,{marginTop:SPACE.lg}]}>{translate("3. Residency documents")}</Text>
    <Text style={s.help}>{translate("After submitting, upload a photo ID and supporting proof of residency.")}</Text>
    <PrimaryAction title={working?translate("Submitting request…"):translate("Submit residency verification request")}
      disabled={working||!property} onPress={handleSubmit}/>
    {!property?<Text style={s.footerHint}>Verify your address first to enable submission.</Text>:null}
  </View>;
}

const s=liveStyleSheet(()=>StyleSheet.create({
  sectionLabel:{color:C.ink,fontSize:TYPE.md,fontWeight:'700',marginBottom:SPACE.sm},
  help:{color:C.muted,fontSize:TYPE.sm,lineHeight:21,marginBottom:SPACE.lg},
  fieldGroup:{marginBottom:SPACE.md},fieldHeading:{gap:SPACE.xs,marginBottom:SPACE.xs},
  label:{color:C.ink,fontSize:TYPE.sm,fontWeight:'700'},hint:{color:C.muted,fontSize:TYPE.xs,lineHeight:18},
  textField:{backgroundColor:C.card,color:C.ink,minHeight:48,borderWidth:1,borderColor:C.line,
    borderRadius:RADII.md,paddingHorizontal:SPACE.md,paddingVertical:SPACE.sm,fontSize:TYPE.sm},
  select:{backgroundColor:C.card,minHeight:48,borderWidth:1,borderColor:C.line,borderRadius:RADII.md,
    paddingHorizontal:SPACE.md,paddingVertical:SPACE.sm,flexDirection:'row',alignItems:'center',gap:SPACE.sm},
  selectText:{flex:1,color:C.ink,fontSize:TYPE.sm},placeholder:{color:C.muted},
  inputError:{borderColor:C.danger},error:{color:C.danger,fontSize:TYPE.xs,lineHeight:18,marginTop:SPACE.xs,marginBottom:SPACE.sm},
  action:{backgroundColor:C.primary,borderRadius:RADII.md,minHeight:48,marginVertical:SPACE.sm,
    paddingHorizontal:SPACE.md,paddingVertical:SPACE.sm,alignItems:'center',justifyContent:'center'},
  actionLabel:{color:C.onPrimary,fontSize:TYPE.sm,fontWeight:'700',textAlign:'center'},
  disabled:{opacity:0.46},pressed:{opacity:0.76},
  twoColumns:{flexDirection:'row',gap:SPACE.sm},column:{flex:1,minWidth:0},
  successBox:{padding:SPACE.md,borderRadius:RADII.md,backgroundColor:C.primaryDim,
    flexDirection:'row',alignItems:'flex-start',gap:SPACE.sm,marginTop:SPACE.sm},
  infoText:{color:C.ink,fontSize:TYPE.sm,lineHeight:20,flex:1},footerHint:{fontSize:TYPE.xs,color:C.muted,marginTop:SPACE.sm},
  modalBackdrop:{flex:1,backgroundColor:'rgba(0,0,0,0.54)',justifyContent:'center',padding:SPACE.md},
  modalCard:{width:'100%',maxWidth:520,maxHeight:'85%',alignSelf:'center',borderRadius:RADII.lg,
    backgroundColor:C.card,borderWidth:1,borderColor:C.line,padding:SPACE.lg},
  modalHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:SPACE.sm},
  modalTitle:{color:C.ink,fontSize:TYPE.md,fontWeight:'700',flex:1},
  modalClose:{minHeight:44,minWidth:44,alignItems:'center',justifyContent:'center'},
  search:{minHeight:48,borderRadius:RADII.md,borderWidth:1,borderColor:C.line,color:C.ink,
    backgroundColor:C.card,paddingHorizontal:SPACE.md,marginBottom:SPACE.sm,fontSize:TYPE.sm},
  results:{flexGrow:0,maxHeight:390},
  option:{minHeight:48,paddingHorizontal:SPACE.md,paddingVertical:SPACE.sm,borderBottomWidth:StyleSheet.hairlineWidth,
    borderBottomColor:C.line,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  optionText:{color:C.ink,fontSize:TYPE.sm,flexShrink:1},emptyText:{color:C.muted,fontSize:TYPE.sm,padding:SPACE.lg,lineHeight:20},
  customButton:{minHeight:48,backgroundColor:C.primary,marginTop:SPACE.sm,borderRadius:RADII.md,
    paddingHorizontal:SPACE.md,paddingVertical:SPACE.sm,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:SPACE.sm},
  customButtonText:{color:C.onPrimary,fontSize:TYPE.sm,fontWeight:'700'},
}));
