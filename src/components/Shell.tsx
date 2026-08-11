"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Profile } from "@/lib/types";
import { SignOutButton } from "@/components/SignOutButton";
import {
  DashboardIcon,
  ProjectsIcon,
  TeamIcon,
  CalendarIcon,
  FinancesIcon,
  GoalsIcon,
  NotesIcon,
  TrophyIcon,
} from "@/components/icons";

interface NavItem {
  href: string;
  label: string;
  icon: (props: { className?: string }) => ReactNode;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard", icon: DashboardIcon },
  { href: "/projects", label: "Projects", icon: ProjectsIcon },
  { href: "/team", label: "Team", icon: TeamIcon },
  { href: "/calendar", label: "Calendar", icon: CalendarIcon },
  { href: "/finances", label: "Finances", icon: FinancesIcon, adminOnly: true },
  { href: "/goals", label: "Goals", icon: GoalsIcon },
  { href: "/notes", label: "Notes & SOPs", icon: NotesIcon },
  { href: "/vuka/admin", label: "Vuka Accelerator", icon: TrophyIcon, adminOnly: true },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function Shell({
  profile,
  children,
}: {
  profile: Profile;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) => !item.adminOnly || profile.role === "admin");

  return (
    <div className="min-h-screen md:flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col bg-evergreen text-white shrink-0">
        <div className="px-6 py-6">
          <span className="text-xl font-heading font-semibold">
            Nolton<span className="text-gold">.</span>OS
          </span>
        </div>
        <nav className="flex-1 px-3 space-y-1">
          {items.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-white/10 text-gold"
                    : "text-white/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-6 py-5 border-t border-white/10">
          <p className="text-sm font-medium truncate">{profile.full_name}</p>
          <p className="text-xs text-white/50 mb-3 truncate">
            {profile.role === "admin" ? "Admin" : profile.title || "Team member"}
          </p>
          <SignOutButton />
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <header className="md:hidden bg-evergreen text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <span className="text-lg font-heading font-semibold">
            Nolton<span className="text-gold">.</span>OS
          </span>
          <SignOutButton className="text-xs text-white/70" />
        </header>
        <nav className="md:hidden bg-evergreen-dark sticky top-[49px] z-20 overflow-x-auto no-scrollbar">
          <div className="flex px-2 gap-1 min-w-max">
            {items.map((item) => {
              const active = isActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium whitespace-nowrap border-b-2 transition ${
                    active
                      ? "border-gold text-gold"
                      : "border-transparent text-white/60"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
