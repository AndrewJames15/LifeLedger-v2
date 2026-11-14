/**
 * Visual-only HOA notification inbox.
 * Uses already-authorized inbox rows and existing read callbacks.
 * No assumptions about deep-link target IDs: row opens its full notification.
 */
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';

const FILTERS = ['All', 'Urgent', 'Reports', 'Payments', 'Announcements'];
const TIMEZONE = 'Asia/Manila';
const formatDay = value => new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date(value));
const dayLabel = (value, now) => {
  const day = formatDay(value);
  const today = formatDay(now);
  const previous = formatDay(new Date(now.getTime() - 86400000));
  return day === today ? 'Today' : day === previous ? 'Yesterday' : 'Earlier';
};
const timeLabel = value => {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '' : new Intl.DateTimeFormat('en-PH', {
    timeZone: TIMEZONE, hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(date);
};
function categoryMatch(category, filter) {
  if (filter === 'All') return true;
  const text = String(category || '').toLowerCase();
  if (filter === 'Urgent') return /urgent|emergency|critical|security/.test(text);
  if (filter === 'Reports') return /report|ticket|incident|maintenance|service/.test(text);
  if (filter === 'Payments') return /payment|due|charge|receipt|billing/.test(text);
  return /announcement|notice|community/.test(text);
}
const kindIcon = category => {
  const text = String(category || '').toLowerCase();
  if (/payment|due|charge|receipt/.test(text)) return 'receipt-outline';
  if (/report|ticket|maintenance|service/.test(text)) return 'construct-outline';
  if (/announcement|notice/.test(text)) return 'megaphone-outline';
  return 'notifications-outline';
};

export function HOANotificationInbox({
  items = [], disabled = false, onMarkRead, onMarkAllRead,
  preferences = {}, onPreferenceChange,
}) {
  const { colors } = useV2Theme();
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const now = new Date();
  const visible = useMemo(() => items.filter(n => categoryMatch(n.category, filter)), [items, filter]);
  const unreadCount = items.filter(n => !n.read_at).length;
  const grouped = ['Today', 'Yesterday', 'Earlier'].map(label => ({
    label, items: visible.filter(n => dayLabel(n.created_at, now) === label),
  })).filter(group => group.items.length);
  const body = { fontSize: 16, lineHeight: 24, color: colors.text };
  const secondary = { fontSize: 14, lineHeight: 20, color: colors.textSecondary };
  const subtle = { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.brand };
  return <View style={{gap:12}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8}}>
      <View style={{flex:1}}>
        <Text accessibilityRole="header" style={{fontSize:20,lineHeight:28,fontWeight:'700',color:colors.text}}>Notifications</Text>
        <Text style={secondary}>{unreadCount} Unread</Text>
      </View>
      {unreadCount > 0 ? <Pressable
        accessibilityRole="button" accessibilityLabel="Mark All as Read"
        accessibilityState={{disabled}} disabled={disabled} onPress={onMarkAllRead}
        style={{minHeight:44,justifyContent:'center',paddingHorizontal:8}}>
        <Text style={subtle}>Mark All as Read</Text>
      </Pressable> : null}
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:8,alignItems:'center'}}>
      {FILTERS.map(label => <Pressable key={label} accessibilityRole="button"
        accessibilityState={{selected:label===filter}} onPress={()=>setFilter(label)}
        style={{minHeight:44,justifyContent:'center',borderRadius:999,paddingHorizontal:14,
          backgroundColor:label===filter?colors.surfaceAlt:colors.surface,
          borderColor:colors.border,borderWidth:1}}>
        <Text style={{fontSize:14,fontWeight:label===filter?'700':'500',
          color:label===filter?colors.brand:colors.text}}>{label}</Text>
      </Pressable>)}
    </ScrollView>
    {grouped.map(group => <View key={group.label} style={{gap:2}}>
      <Text style={[secondary,{fontWeight:'600',marginTop:8,marginBottom:4}]}>{group.label}</Text>
      {group.items.map(n => <View key={n.id} style={{borderBottomWidth:1,borderBottomColor:colors.border}}>
        <Pressable accessibilityRole="button"
          accessibilityLabel={String(n.title || 'Notification') + (n.read_at?'':', unread')}
          onPress={()=>setSelected(n)}
          style={({pressed})=>({minHeight:64,paddingVertical:12,flexDirection:'row',
            alignItems:'flex-start',gap:12,opacity:pressed?0.75:1})}>
          <View style={{width:38,height:38,borderRadius:12,alignItems:'center',
            justifyContent:'center',backgroundColor:colors.surfaceAlt}}>
            <Ionicons name={kindIcon(n.category)} size={20} color={colors.brand}/>
          </View>
          <View style={{flex:1,gap:3}}>
            <Text style={[body,{fontWeight:n.read_at?'600':'700'}]}>{n.title}</Text>
            <Text numberOfLines={1} style={secondary}>{n.body}</Text>
          </View>
          <View style={{alignItems:'flex-end',gap:7}}>
            <Text style={[secondary,{fontSize:12}]}>{timeLabel(n.created_at)}</Text>
            {!n.read_at?<View accessibilityLabel="Unread" style={{width:8,height:8,borderRadius:4,backgroundColor:colors.brand}}/>:null}
          </View>
        </Pressable>
        {!n.read_at?<Pressable accessibilityRole="button"
          accessibilityLabel={'Mark ' + String(n.title || 'Notification') + ' as Read'}
          accessibilityState={{disabled}} disabled={disabled} onPress={()=>onMarkRead?.(n)}
          style={{alignSelf:'flex-end',minHeight:44,justifyContent:'center',paddingHorizontal:8}}>
          <Text style={subtle}>Mark as Read</Text>
        </Pressable>:null}
      </View>)}
    </View>)}
    {!visible.length?<View style={{paddingVertical:16}}>
      <Text style={secondary}>{items.length ? 'No notifications match this filter.' : 'No notification history yet.'}</Text>
    </View>:null}
    <View style={{gap:4}}>
      <Text style={[secondary,{fontWeight:'600'}]}>Notification Preferences</Text>
      {[
        ['announcement_enabled','Announcements'],
        ['collection_enabled','Collection Alerts'],
        ['payment_enabled','Payment Alerts'],
      ].map(([key,label]) => <Pressable key={key} accessibilityRole="button"
        accessibilityLabel={label + ': ' + (preferences[key]?'On':'Off')}
        accessibilityState={{disabled}} disabled={disabled}
        onPress={()=>onPreferenceChange?.(key)}
        style={{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <Text style={body}>{label}</Text>
        <Text style={subtle}>{preferences[key]?'On':'Off'}</Text>
      </Pressable>)}
    </View>
    <Modal visible={!!selected} transparent animationType="slide" onRequestClose={()=>setSelected(null)}>
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.40)'}}>
        <View style={{maxHeight:'85%',backgroundColor:colors.surface,
          borderTopLeftRadius:16,borderTopRightRadius:16,padding:20,gap:12}}>
          <View style={{width:40,height:4,borderRadius:2,backgroundColor:colors.border,alignSelf:'center'}}/>
          <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <Text accessibilityRole="header" style={[body,{fontWeight:'700',flex:1}]}>{selected?.title}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close Notification"
              onPress={()=>setSelected(null)}
              style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
              <Ionicons name="close" size={22} color={colors.text}/>
            </Pressable>
          </View>
          <ScrollView>
            <Text style={body}>{selected?.body}</Text>
            <Text style={[secondary,{marginTop:12}]}>{selected?.category || 'HOA Update'} · {selected?timeLabel(selected.created_at):''}</Text>
          </ScrollView>
          {selected && !selected.read_at ? <Pressable accessibilityRole="button"
            accessibilityState={{disabled}} disabled={disabled}
            onPress={()=>{const row=selected;setSelected(null);onMarkRead?.(row);}}
            style={{minHeight:44,justifyContent:'center',alignSelf:'flex-start'}}>
            <Text style={subtle}>Mark as Read</Text>
          </Pressable>:null}
        </View>
      </View>
    </Modal>
  </View>;
}
