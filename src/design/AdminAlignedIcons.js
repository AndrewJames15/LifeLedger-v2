/**
 * Phase 0b: icon geometry copied from the read-only HOA Admin launcher.js PATHS.
 * Existing react-native-svg dependency; no navigation or auth behavior.
 * Source: LL/hoa-admin/launcher.js (GROUPS, MODULES, PATHS).
 */
import React from 'react';
import Svg, { Path } from 'react-native-svg';

export const ADMIN_ICON_PATHS = Object.freeze({
  "grid": "M3 3h8v8H3z M13 3h8v8h-8z M3 13h8v8H3z M13 13h8v8h-8z",
  "chart": "M3 3v18h18 M7 16v-5 M12 16V7 M17 16V4",
  "users": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8",
  "home": "m3 10 9-7 9 7 M5 9v12h14V9 M9 21v-7h6v7",
  "bell": "M18 8a6 6 0 0 0-12 0c0 7-3 8-3 10h18c0-2-3-3-3-10 M10 21h4",
  "file": "M6 2h9l5 5v15H6z M15 2v5h5 M9 12h8 M9 16h8",
  "calendar": "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h3",
  "wallet": "M3 6h17v14H3z M3 10h18v7h-7a3 3 0 0 1 0-6h7",
  "truck": "M2 6h13v11H2z M15 10h4l3 4v3h-7z M5 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4 M18 20a2 2 0 1 0 0-4a2 2 0 0 0 0 4",
  "car": "M5 11 7 6h10l2 5 M4 11h16v8H4z M7 19v2 M17 19v2",
  "shield": "M12 2 4 5v6c0 5 3 8 8 11 5-3 8-6 8-11V5z M9 12l2 2 4-4",
  "vote": "M4 11h16v10H4z M8 11l-2-5 9-4 2 5",
  "check": "M4 4h16v16H4z M8 12l3 3 5-6",
  "menu": "M4 6h16 M4 12h16 M4 18h16",
  "search": "M11 19a8 8 0 1 0 0-16a8 8 0 0 0 0 16 M17 17l5 5",
  "x": "M5 5l14 14 M19 5L5 19"
});

export function AdminAlignedIcon({ name='grid', size=20, color='currentColor' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
      accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={ADMIN_ICON_PATHS[name] || ADMIN_ICON_PATHS.grid} />
    </Svg>
  );
}
