"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Navegación cuyo estado "pendiente" queda atado a la transición real (hasta
 * que la ruta nueva efectivamente renderiza), no a un flag local que se puede
 * resetear antes de tiempo y hacer parpadear el botón que disparó la navegación.
 */
export function useTapNavigate() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function navigate(href: string) {
    startTransition(() => {
      router.push(href);
    });
  }

  return { navigate, isPending };
}
