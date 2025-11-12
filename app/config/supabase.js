import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Replace these with your actual Supabase credentials
const SUPABASE_URL = 'https://sbrohkzptllzfrwysdmu.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNicm9oa3pwdGxsemZyd3lzZG11Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4ODQzMjQsImV4cCI6MjA3ODQ2MDMyNH0.i94-o8KVRfzOSPb9eRahiE06QsOHA7mlNVktDJ5B32o';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});