"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, LayoutGrid, Search, User } from "lucide-react";
import { BottomBannerProvider } from "@/components/bottom-banner";
import { cn } from "@/lib/utils";

const links = [
  { href: "/tracker", label: "Tracker", icon: LayoutGrid },
  { href: "/search", label: "Search", icon: Search },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <BottomBannerProvider>
    <div className="min-h-full bg-[#f4f1ec] text-stone-900">
      <header className="border-b border-stone-200/80 bg-[#faf8f5]/90 backdrop-blur-md sticky top-0 z-20">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href="/tracker" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-[#f4f1ec]">
              <Briefcase className="h-4 w-4" />
            </span>
            Searchy
          </Link>
          <nav className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium",
                  "transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-95",
                  pathname === href
                    ? "bg-stone-900 text-white shadow-md shadow-stone-900/20"
                    : "text-stone-600 hover:bg-stone-200/60 hover:text-stone-900",
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>
          <span className="text-xs text-stone-500">Local</span>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 pb-24">{children}</main>
    </div>
    </BottomBannerProvider>
  );
}
