import AsyncStorage from '@react-native-async-storage/async-storage';

// Bump the version only when onboarding changes significantly.
const guideKey=(userId,role)=>`lifeledger:role-guide:v2:${userId}:${role}`;
export const hasCompletedGuide=async(userId,role)=>
  !!(userId&&['guard','resident'].includes(role)&&await AsyncStorage.getItem(guideKey(userId,role)));
export const completeGuide=async(userId,role)=>{
  if(!userId||!['guard','resident'].includes(role))throw new Error('Missing guide account or role');
  await AsyncStorage.setItem(guideKey(userId,role),'1');
};
