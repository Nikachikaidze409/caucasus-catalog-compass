import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select(
        "first_name,last_name,phone,account_type,company_name,company_id,address,corporate_approved,account_status,commercial_conditions",
      )
      .eq("id", context.userId)
      .single();
    if (error !== null) {
      throw new Error("Profile unavailable");
    }
    const email = z.email().safeParse(context.claims.email);
    return { ...data, email: email.success ? email.data : "" };
  });
export const profileSchema = z.object({
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  phone: z.string().min(5).max(40),
  company_name: z.string().max(200),
  company_id: z.string().max(100),
  address: z.string().max(500),
});
export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(profileSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error !== null) {
      throw new Error("Profile update failed");
    }
    return { success: true };
  });
