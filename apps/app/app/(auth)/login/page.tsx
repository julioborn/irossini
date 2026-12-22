"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useTapNavigate } from "@/lib/use-tap-navigate";
import { BrandHeader } from "../brand-header";

const campoTexto =
  "rounded-xl border border-neutral-200 px-4 py-3 text-base outline-none transition focus:border-brand-green-500 focus:ring-2 focus:ring-brand-green-500/20";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { navigate, isPending } = useTapNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setCargando(false);
      setError("Email o contraseña incorrectos.");
      return;
    }

    // No se resetea `cargando` acá a propósito: el botón se queda en su estado
    // "Ingresando..." hasta que la transición de navegación termina de verdad,
    // en vez de parpadear de vuelta a habilitado justo cuando arranca el push.
    router.refresh();
    navigate(searchParams.get("next") || "/");
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <BrandHeader title="Ingresá a tu cuenta" />

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={campoTexto}
          />
          <input
            type="password"
            required
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={campoTexto}
          />

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={cargando || isPending}
            className="tap mt-2 rounded-xl bg-brand-green-500 px-4 py-3 font-medium text-white active:bg-brand-green-600 disabled:opacity-60"
          >
            {cargando || isPending ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-neutral-500">
          ¿Todavía no tenés cuenta?{" "}
          <Link href="/registro" className="font-medium text-brand-green-600">
            Registrate
          </Link>
        </p>
      </div>
    </main>
  );
}
