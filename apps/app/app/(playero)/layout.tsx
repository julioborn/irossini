import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PlayeroTabs } from "./playero-tabs";

export default async function PlayeroLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: playero } = await supabase.from("playeros").select("id").eq("id", user.id).maybeSingle();
  if (!playero) redirect("/sin-acceso");

  return (
    <div className="flex min-h-dvh flex-col">
      <PlayeroTabs />
      <div className="flex-1">{children}</div>
    </div>
  );
}
