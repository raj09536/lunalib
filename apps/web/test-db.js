import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkStatusColumn() {
  const { data, error } = await supabase
    .from("students")
    .select("status")
    .limit(1);

  if (error) {
    console.error("Error fetching students:", error);
    return;
  }
  
  console.log("Successfully fetched status. Trying to insert 'pending'...");
  
  const { error: insertError } = await supabase
    .from("students")
    .insert({
      library_id: 'dummy',
      name: 'test',
      phone: '000',
      status: 'pending'
    });
    
  if (insertError) {
    console.error("Insert error with 'pending':", insertError);
  } else {
    console.log("Successfully inserted 'pending'!");
    await supabase.from("students").delete().eq("phone", "000");
  }
}

checkStatusColumn();
