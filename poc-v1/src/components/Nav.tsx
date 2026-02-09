"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function Nav() {
  const pathname = usePathname();

  return (
    <nav className="nav">
      <div className="nav__title">n8n-Sales Rules</div>
      <Link
        href="/"
        className={`nav__link ${pathname === "/" ? "nav__link--active" : ""}`}
      >
        Accueil
      </Link>
      <Link
        href="/rules"
        className={`nav__link ${pathname.startsWith("/rules") ? "nav__link--active" : ""}`}
      >
        Règles
      </Link>
      <Link
        href="/runs"
        className={`nav__link ${pathname.startsWith("/runs") ? "nav__link--active" : ""}`}
      >
        Exécutions
      </Link>
    </nav>
  );
}
