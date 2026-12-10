import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    let listening = true;
    AccessibilityInfo.isReduceMotionEnabled().then(value => {
      if (listening) setReduced(value);
    }).catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => {
      listening = false;
      subscription.remove();
    };
  }, []);
  return reduced;
}
