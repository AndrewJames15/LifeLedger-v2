import {createNavigationContainerRef} from '@react-navigation/native';
export const tutorialNavigationRef=createNavigationContainerRef();
/** Route-only support for the contextual ? icon. No application mutations. */
export function openTutorial(focus){
 if(!tutorialNavigationRef.isReady())return false;
 const state=tutorialNavigationRef.getRootState();
 if(!state?.routeNames?.includes('Tutorial'))return false;
 tutorialNavigationRef.navigate('Tutorial',focus?{focus}:{ });
 return true;
}
