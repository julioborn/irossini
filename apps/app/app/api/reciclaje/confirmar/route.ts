import { NextResponse } from "next/server";
import { enviarNotificacion } from "@irossini/core/notifications";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const { transaccionId } = (await request.json()) as { transaccionId: string };
  if (!transaccionId) return NextResponse.json({ error: "Falta el canje" }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { data: puntos, error } = await supabase.rpc("reclamar_y_acreditar_reciclaje", {
    p_transaccion_id: transaccionId,
  });

  if (error || puntos == null) {
    return NextResponse.json(
      { error: "No se pudo acreditar este canje. Puede que ya haya sido reclamado." },
      { status: 409 }
    );
  }

  const adminClient = createAdminClient();
  await enviarNotificacion(adminClient, user.id, {
    title: "¡Sumaste puntos!",
    body: `Acreditamos ${Number(puntos).toLocaleString("es-AR")} puntos por reciclar botellas.`,
    url: "/saldo",
  }).catch(() => {}); // los puntos ya están confirmados; un fallo de push no debe romper la respuesta

  return NextResponse.json({ puntos });
}
