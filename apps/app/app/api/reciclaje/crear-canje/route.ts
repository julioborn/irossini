import { NextResponse } from "next/server";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { cantidad } = (await request.json()) as { cantidad: number };
  if (!cantidad || cantidad <= 0) {
    return NextResponse.json({ error: "Falta la cantidad de botellas" }, { status: 400 });
  }

  const { data: playero } = await supabase.from("playeros").select("estacion_id").eq("id", user.id).single();
  if (!playero) return NextResponse.json({ error: "Usuario sin estación asignada" }, { status: 403 });

  const { data: producto } = await supabase
    .from("productos")
    .select("id, nombre")
    .eq("tipo", "reciclaje_plastico")
    .eq("activo", true)
    .single();
  if (!producto) {
    return NextResponse.json({ error: "No hay un producto de reciclaje configurado para esta red" }, { status: 409 });
  }

  const idempotencyKey = crypto.randomUUID();

  const { data: transaccion, error: errorTransaccion } = await supabase
    .from("transacciones")
    .insert({
      estacion_id: playero.estacion_id,
      playero_id: user.id,
      monto: 0,
      estado: "pendiente",
      idempotency_key: idempotencyKey,
    })
    .select("id")
    .single();

  if (errorTransaccion || !transaccion) {
    return NextResponse.json({ error: "No se pudo crear el canje" }, { status: 500 });
  }

  const { error: errorItem } = await supabase.from("transaccion_items").insert({
    transaccion_id: transaccion.id,
    producto_id: producto.id,
    cantidad,
    monto: 0,
  });
  if (errorItem) {
    return NextResponse.json({ error: "No se pudo registrar el ítem del canje" }, { status: 500 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL!;
  const qrUrl = `${appUrl}/reciclar/${transaccion.id}`;
  const qrDataUrl = await QRCode.toDataURL(qrUrl, { margin: 1, width: 512 });

  return NextResponse.json({ transaccionId: transaccion.id, qrDataUrl });
}
