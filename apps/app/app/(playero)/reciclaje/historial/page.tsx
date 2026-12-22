import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

interface FilaHistorial {
  transaccion_id: string;
  socio_nombre: string | null;
  socio_apellido: string | null;
  cantidad: number | null;
  puntos: number | null;
  creado_el: string;
}

export default async function HistorialReciclajePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.rpc("historial_reciclaje_estacion");
  const filas = (data ?? []) as FilaHistorial[];

  return (
    <main className="px-6 py-8">
      <Link href="/reciclaje" className="tap mb-4 inline-block text-sm text-neutral-500">
        ← Volver
      </Link>
      <h1 className="mb-6 font-display text-xl font-semibold text-brand-tinta">
        Socios que sumaron puntos
      </h1>

      {filas.length === 0 && (
        <p className="text-sm text-neutral-500">Todavía no le acreditaste puntos a ningún socio.</p>
      )}

      <ul className="flex flex-col gap-2">
        {filas.map((f) => (
          <li
            key={f.transaccion_id}
            className="flex items-center justify-between rounded-2xl bg-superficieMedia px-4 py-4"
          >
            <div>
              <p className="font-medium text-brand-tinta">
                {f.socio_nombre || f.socio_apellido
                  ? `${f.socio_nombre ?? ""} ${f.socio_apellido ?? ""}`.trim()
                  : "Socio"}
              </p>
              <p className="text-xs text-neutral-500">
                {new Date(f.creado_el).toLocaleString("es-AR")} · {f.cantidad ?? 0} botellas
              </p>
            </div>
            <p className="font-display font-semibold text-brand-green-600">
              +{(f.puntos ?? 0).toLocaleString("es-AR")}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
