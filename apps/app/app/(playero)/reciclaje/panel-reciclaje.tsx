"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { IconRecycle, IconHistory } from "@/components/icons";

type Paso =
  | { tipo: "cantidad" }
  | { tipo: "qr"; cantidad: number; transaccionId: string; qrDataUrl: string }
  | { tipo: "resultado"; puntos: number };

export function PanelReciclaje({
  nombrePlayero,
  nombreEstacion,
}: {
  nombrePlayero: string | null;
  nombreEstacion: string | null;
}) {
  const [paso, setPaso] = useState<Paso>({ tipo: "cantidad" });

  if (paso.tipo === "cantidad") {
    return (
      <PasoCantidad
        nombrePlayero={nombrePlayero}
        nombreEstacion={nombreEstacion}
        onGenerar={async (cantidad) => {
          const res = await fetch("/api/reciclaje/crear-canje", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ cantidad }),
          });
          if (!res.ok) {
            alert("No se pudo generar el canje. Reintentá.");
            return;
          }
          const data = await res.json();
          setPaso({ tipo: "qr", cantidad, transaccionId: data.transaccionId, qrDataUrl: data.qrDataUrl });
        }}
      />
    );
  }

  if (paso.tipo === "qr") {
    return (
      <PasoQr
        {...paso}
        onResultado={(puntos) => setPaso({ tipo: "resultado", puntos })}
        onCancelar={() => setPaso({ tipo: "cantidad" })}
      />
    );
  }

  return <PasoResultado puntos={paso.puntos} onNuevoCanje={() => setPaso({ tipo: "cantidad" })} />;
}

function PasoCantidad({
  nombrePlayero,
  nombreEstacion,
  onGenerar,
}: {
  nombrePlayero: string | null;
  nombreEstacion: string | null;
  onGenerar: (cantidad: number) => Promise<void>;
}) {
  const [cantidadTexto, setCantidadTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const cantidad = Number(cantidadTexto || "0");

  function tocarDigito(d: string) {
    if (cantidadTexto.length >= 4) return;
    setCantidadTexto((c) => (c === "0" ? d : c + d));
  }

  function borrar() {
    setCantidadTexto((c) => c.slice(0, -1));
  }

  return (
    <main className="flex min-h-dvh flex-col">
      <section className="bg-hero-gauge rounded-b-[2rem] px-6 pb-8 pt-8 text-white">
        <div className="flex items-start justify-between">
          <p className="text-sm font-medium text-white/80">
            Hola{nombrePlayero ? `, ${nombrePlayero}` : ""} 👋
          </p>
          <Link href="/reciclaje/historial" className="tap flex flex-col items-center gap-1 text-white/90">
            <IconHistory color="white" size={22} />
            <span className="text-xs">Historial</span>
          </Link>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <IconRecycle color="white" size={28} />
          <div>
            <p className="font-display text-xl font-bold">Reciclaje de botellas</p>
            {nombreEstacion && <p className="text-sm text-white/80">{nombreEstacion}</p>}
          </div>
        </div>
      </section>

      <div className="flex flex-1 flex-col px-4 py-6">
        <h1 className="mb-6 text-center text-lg font-semibold text-neutral-700">¿Cuántas botellas trajo?</h1>

        <p className="mb-8 text-center font-display text-6xl font-bold tabular-nums text-brand-tinta">{cantidad}</p>

        <div className="mt-auto grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "000", "0", "⌫"].map((d) => (
            <button
              key={d}
              onClick={() => (d === "⌫" ? borrar() : tocarDigito(d))}
              className="tap rounded-xl bg-superficieMedia py-5 text-2xl font-medium text-brand-tinta active:bg-neutral-200"
            >
              {d}
            </button>
          ))}
        </div>

        <button
          disabled={cantidad <= 0 || enviando}
          onClick={async () => {
            setEnviando(true);
            await onGenerar(cantidad);
            setEnviando(false);
          }}
          className="tap mt-6 rounded-xl bg-brand-green-500 py-5 text-xl font-semibold text-white active:bg-brand-green-600 disabled:opacity-40"
        >
          {enviando ? "Generando QR..." : "Generar QR"}
        </button>
      </div>
    </main>
  );
}

function PasoQr({
  transaccionId,
  qrDataUrl,
  cantidad,
  onResultado,
  onCancelar,
}: Extract<Paso, { tipo: "qr" }> & {
  onResultado: (puntos: number) => void;
  onCancelar: () => void;
}) {
  useEffect(() => {
    const supabase = createClient();
    const intervalo = setInterval(async () => {
      const { data } = await supabase.from("transacciones").select("estado").eq("id", transaccionId).single();
      if (data && data.estado !== "pendiente") {
        clearInterval(intervalo);
        const { data: lote } = await supabase
          .from("lotes_puntos")
          .select("puntos_iniciales")
          .eq("transaccion_id", transaccionId)
          .maybeSingle();
        onResultado(lote?.puntos_iniciales ?? 0);
      }
    }, 2000);

    return () => clearInterval(intervalo);
  }, [transaccionId, onResultado]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="text-sm text-neutral-500">Botellas de plástico</p>
      <p className="mb-6 font-display text-3xl font-bold text-brand-tinta">{cantidad}</p>

      <div className="rounded-2xl border-2 border-neutral-100 p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="QR de reciclaje" className="h-64 w-64" />
      </div>

      <p className="mt-6 text-sm text-neutral-500">Esperando que el cliente escanee y confirme...</p>

      <button onClick={onCancelar} className="tap mt-8 text-sm text-neutral-400 underline">
        Cancelar
      </button>
    </main>
  );
}

function PasoResultado({ puntos, onNuevoCanje }: { puntos: number; onNuevoCanje: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="font-display text-3xl font-bold text-brand-green-600">
        ¡Se acreditaron {puntos.toLocaleString("es-AR")} puntos!
      </p>
      <button
        onClick={onNuevoCanje}
        className="tap mt-10 w-full max-w-xs rounded-xl bg-brand-green-500 py-5 text-xl font-semibold text-white active:bg-brand-green-600"
      >
        Nuevo canje
      </button>
    </main>
  );
}
