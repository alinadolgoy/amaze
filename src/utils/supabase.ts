import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';

const isValidUrl = (url: string) => {
  try {
    new URL(url);
    return url.startsWith('https://');
  } catch {
    return false;
  }
};

// Highly robust wrapper: prevents Supabase SDK from crashing the app if .env credentials are not configured/valid yet.
export const supabase = isValidUrl(supabaseUrl) && supabasePublishableKey && !supabaseUrl.includes('your_supabase_url_here')
  ? createClient(supabaseUrl, supabasePublishableKey)
  : new Proxy({} as unknown as ReturnType<typeof createClient>, {
      get(_, prop) {
        if (prop === 'auth') {
          return {
            signInWithPassword: async () => {
              return { 
                data: { session: null, user: null }, 
                error: new Error("Supabase is not configured yet. Please specify your VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY inside your local .env file.") 
              };
            },
            signOut: async () => {}
          };
        }
        return () => {
          throw new Error("Supabase is not configured yet. Please check your .env file.");
        };
      }
    });
