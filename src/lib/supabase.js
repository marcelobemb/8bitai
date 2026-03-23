import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yezaqxxecqsumxtgdphp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InllemFxeHhlY3FzdW14dGdkcGhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQyMjEwNzksImV4cCI6MjA4OTc5NzA3OX0._Ri2sp7hPut3hO-kB6_hLXYhB4usWcPfERX_kU8NJx0';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
