import 'react-native-url-polyfill/auto';    //modern react native does not support the URL browser feature that supabase needs so this adds it in 
import AsyncStorage from '@react-native-async-storage/async-storage';//save login session to the phone storage(AsyncStorage)
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://ebrxtgtdviizqqfwtuhi.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HYdN9nFnkudF2PMzPnhMmw_qzcbjVh1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { //to create an object which we use through the app to interact with th backend 
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,   //to remember the user after refreshing the app
    detectSessionInUrl: false,
  },
});// the export makes the objec available to be imported in other files