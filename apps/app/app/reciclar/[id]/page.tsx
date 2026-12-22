"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface CanjeReciclaje {
  id: string;
  estado: string;
  socio_id: string | null;
  transaccion_items: { cantidad: number | null }[];
  estaciones: { nombre: string } | null;
}

export default function ReciclarPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [canje, setCanje] = useState<CanjeReciclaje | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const [puntos, setPuntos] = useState<number | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("transacciones")
      .select("id, estado, socio_id, transaccion_items(cantidad), estaciones(nombre)")
      .eq("id", id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error || !data) {
          setError("Este código ya no es válido. Pedile al playero que genere uno nuevo.");
          return;
        }
        setCanje(data as unknown as CanjeReciclaje);
      });
  }, [id]);

  async function confirmar() {
    setError(null);
    setProcesando(true);
    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push(`/login?next=/reciclar/${id}`);
      return;
    }

    const res = await fetch("/api/reciclaje/confirmar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transaccionId: id }),
    });

    setProcesando(false);

    if (!res.ok) {
      setError("No se pudo acreditar este canje. Puede que ya haya sido reclamado.");
      return;
    }

    const data = await res.json();
    setPuntos(data.puntos);
  }

  if (puntos != null) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="font-display text-3xl font-bold text-brand-green-600">
          ¡Sumaste {Number(puntos).toLocaleString("es-AR")} puntos!
        </p>
        <button
          onClick={() => router.push("/saldo")}
          className="tap mt-10 w-full max-w-sm rounded-xl bg-brand-green-500 px-4 py-4 text-lg font-medium text-white active:bg-brand-green-600"
        >
          Ver mi saldo
        </button>
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
      </main>
    );
  }

  if (!canje) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-6">
        <p className="text-sm text-neutral-500">Cargando...</p>
      </main>
    );
  }

  const cantidad = canje.transaccion_items?.[0]?.cantidad ?? 0;

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-sm text-neutral-500">{canje.estaciones?.nombre ?? "Estación"}</p>
      <p className="mt-2 font-display text-5xl font-bold text-brand-tinta">{cantidad} botellas</p>

      <button
        onClick={confirmar}
        disabled={procesando}
        className="tap mt-10 w-full max-w-sm rounded-xl bg-brand-green-500 px-4 py-4 text-lg font-medium text-white active:bg-brand-green-600 disabled:opacity-60"
      >
        {procesando ? "Acreditando puntos..." : "Confirmar"}
      </button>
    </main>
  );
}
