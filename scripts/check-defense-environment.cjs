const stage = 'https://gwblgxlzlchwvdqpnqao.supabase.co';

if (process.env.LIFELEDGER_BUILD_VARIANT === 'defense') {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';
  if (url !== stage || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) {
    console.error(
      'The defense build requires the Life Ledger Staging URL and its publishable key. ' +
      'Set EXPO_PUBLIC_SUPABASE_ANON_KEY in the EAS Preview environment.',
    );
    process.exitCode = 1;
  }
}
