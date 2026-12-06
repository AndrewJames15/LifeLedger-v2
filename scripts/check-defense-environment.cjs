const variant = process.env.LIFELEDGER_BUILD_VARIANT;
const urls = {
  defense: 'https://gwblgxlzlchwvdqpnqao.supabase.co',
  production: 'https://zwsztvujodjbnqlzffhh.supabase.co',
};
if (variant === 'defense' || variant === 'production') {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
  const release = process.env.EXPO_PUBLIC_LIFELEDGER_RELEASE || 'staging';
  if (url !== urls[variant] || release !== (variant === 'defense' ? 'staging' : 'production') ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    console.error(
      'The '+variant+' build requires the matching LifeLedger URL and publishable key. ' +
      'Set EXPO_PUBLIC_SUPABASE_ANON_KEY in the corresponding EAS environment.',
    );
    process.exitCode = 1;
  }
}
