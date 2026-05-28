import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function addEmailColumn() {
  // Use the Supabase Management API / SQL endpoint directly
  const projectRef = supabaseUrl.replace("https://", "").replace(".supabase.co", "");
  
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": supabaseServiceKey,
      "Authorization": `Bearer ${supabaseServiceKey}`,
    },
    body: JSON.stringify({})
  });

  // Alternative: Use the SQL API directly 
  const sqlResponse = await fetch(`${supabaseUrl}/pg`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "apikey": supabaseServiceKey,
      "Authorization": `Bearer ${supabaseServiceKey}`,
    },
    body: JSON.stringify({
      query: "ALTER TABLE public.students ADD COLUMN IF NOT EXISTS email TEXT;"
    })
  });

  console.log("SQL Response status:", sqlResponse.status);
  const result = await sqlResponse.text();
  console.log("SQL Response:", result);
}

addEmailColumn();
