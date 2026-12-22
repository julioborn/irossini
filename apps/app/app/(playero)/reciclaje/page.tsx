import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PanelReciclaje } from "./panel-reciclaje";

export default async function ReciclajePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: playero } = await supabase.from("playeros").select("estacion_id").eq("id", user.id).single();

  if (!playero) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6 text-center">
        <p className="text-sm text-neutral-500">
          Tu usuario no está vinculado a ninguna estación. Pedile a un administrador que te dé de alta.
        </p>
      </main>
    );
  }

  return <PanelReciclaje />;
}
