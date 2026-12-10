import { supabase } from '../lib/supabase';

export async function callHoa(name, args) {
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw error;
  return data;
}
