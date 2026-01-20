
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dqhwdndamxqdsungbgpz.supabase.co';
const supabaseKey = 'sb_publishable_yOigcFgzmJYPVfaEonP9IA_F4l8iHUr';

export const supabase = createClient(supabaseUrl, supabaseKey);
