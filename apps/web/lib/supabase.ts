import { supabase } from "@lunalib/db";

export { supabase };

// Helper to check if owner is authenticated
export async function getOwnerSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error || !session) return null;
  return session;
}
