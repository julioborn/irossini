"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconFuel, IconRecycle } from "@/components/icons";

const ITEMS = [
  { href: "/cobrar", label: "Cobrar", Icon: IconFuel },
  { href: "/reciclaje", label: "Reciclaje", Icon: IconRecycle },
] as const;

export function PlayeroTabs() {
  const pathname = usePathname();

  return (
    <nav className="flex border-b border-neutral-100 bg-white">
      {ITEMS.map(({ href, label, Icon }) => {
        const activo = pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={`tap flex flex-1 items-center justify-center gap-2 py-3 text-sm font-medium ${
              activo ? "border-b-2 border-brand-green-500 text-brand-green-600" : "text-neutral-400"
            }`}
          >
            <Icon color={activo ? "#78BE20" : "#A3A3A3"} size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
