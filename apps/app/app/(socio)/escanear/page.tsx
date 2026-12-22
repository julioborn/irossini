"use client";

import { useEffect, useRef, useState } from "react";
import { useTapNavigate } from "@/lib/use-tap-navigate";

const ELEMENT_ID = "lector-qr";

export default function EscanearPage() {
  const { navigate, isPending } = useTapNavigate();
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState(false);
  const scannerRef = useRef<import("html5-qrcode").Html5Qrcode | null>(null);
  const detenidoRef = useRef(false);

  // html5-qrcode puede tirar sincrónicamente ("Cannot stop, scanner is not
  // running or paused") si se llama stop() dos veces -- una vez al detectar el
  // QR y otra al desmontar. Un .catch() no alcanza porque el throw ocurre antes
  // de que exista una Promise para encadenar; por eso además de la guarda con
  // detenidoRef, se envuelve en try/catch sincrónico.
  function detenerScannerSeguro() {
    if (detenidoRef.current) return;
    detenidoRef.current = true;
    try {
      scannerRef.current?.stop().catch(() => {});
    } catch {
      // ya estaba detenido
    }
  }

  useEffect(() => {
    let activo = true;

    import("html5-qrcode").then(({ Html5Qrcode }) => {
      if (!activo) return;
      const scanner = new Html5Qrcode(ELEMENT_ID);
      scannerRef.current = scanner;

      scanner
        .start(
          { facingMode: "environment" },
          { fps: 10, qrbox: 250 },
          (textoDecodificado) => manejarResultado(textoDecodificado),
          () => {} // errores de frame individual, se ignoran
        )
        .catch(() => setError("No se pudo acceder a la cámara. Revisá los permisos."));
    });

    return () => {
      activo = false;
      detenerScannerSeguro();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function manejarResultado(texto: string) {
    detenerScannerSeguro();

    try {
      const url = new URL(texto, window.location.origin);
      setProcesando(true);
      if (url.origin === window.location.origin) {
        navigate(url.pathname + url.search);
      } else {
        window.location.href = url.toString();
      }
    } catch {
      setError("El código escaneado no es válido.");
    }
  }

  return (
    <main className="flex flex-col items-center px-6 py-8">
      <h1 className="mb-6 font-display text-xl font-semibold text-brand-tinta">Escanear QR</h1>
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl">
        <div id={ELEMENT_ID} className="w-full" />
        {(procesando || isPending) && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/90">
            <p className="text-sm font-medium text-brand-tinta">Procesando...</p>
          </div>
        )}
      </div>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <p className="mt-4 max-w-xs text-center text-sm text-neutral-500">
        Apuntá la cámara al QR que te muestra el playero en la isla.
      </p>
    </main>
  );
}
