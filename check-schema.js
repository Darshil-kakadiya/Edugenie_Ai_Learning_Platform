const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function migrate() {
  console.log('Checking/Updating pdfs table schema...');
  
  // We can't run ALTER TABLE directly via the client easily without a RPC or a specific extension.
  // But we can try to insert a test row with new columns to see if they exist.
  const { error: checkError } = await supabase
    .from('pdfs')
    .select('is_scanned, page_images')
    .limit(1);

  if (checkError && checkError.message.includes('column "is_scanned" does not exist')) {
    console.log('Columns do not exist. Please run the following SQL in your Supabase Dashboard:');
    console.log(`
      ALTER TABLE public.pdfs 
      ADD COLUMN IF NOT EXISTS is_scanned BOOLEAN DEFAULT FALSE,
      ADD COLUMN IF NOT EXISTS page_images JSONB DEFAULT '[]'::jsonb;
    `);
  } else if (checkError) {
    console.error('Error checking schema:', checkError);
  } else {
    console.log('Columns already exist or schema is ready!');
  }
}

migrate();
