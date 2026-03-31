import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
async function test() {
    const { data, error } = await supabase.from('notes').insert({ user_id: 'default_user', title: 'New Note', content: {} }).select().single();
    console.log('Insert result:', data);
    if (error) {
        console.error('Insert error details:', JSON.stringify(error, null, 2));
    }
}
test();
