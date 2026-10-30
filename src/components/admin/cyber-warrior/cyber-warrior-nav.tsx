"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ShieldAlert,
  Users,
  Award,
  BookOpen,
  Settings,
  LayoutDashboard,
  ExternalLink,
} from "lucide-react";

export function CyberWarriorNav() {
  const pathname = usePathname();

  const links = [
    { href: "/admin/cyber-warrior", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/cyber-warrior/participants", label: "Live Participants", icon: Users },
    { href: "/admin/cyber-warrior/proctoring", label: "Proctoring Gallery", icon: ShieldAlert },
    { href: "/admin/cyber-warrior/results", label: "Results & Grading", icon: Award },
    { href: "/admin/cyber-warrior/questions", label: "Question Bank", icon: BookOpen },
    { href: "/admin/cyber-warrior/exams", label: "Exam Settings", icon: Settings },
  ];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4 mb-6">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-lg bg-red-600/10 border border-red-500/20 flex items-center justify-center text-[#E31B23]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-white tracking-tight">Cyber Warrior 360</h1>
            <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider bg-red-950/60 text-red-400 border border-red-900/40 rounded">
              Command Center
            </span>
          </div>
          <p className="text-xs text-zinc-400">
            Assessment operations, automated proctoring, subjective grading & question bank
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/cyber-warrior-360"
          target="_blank"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium text-zinc-300 hover:text-white bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md transition-colors"
        >
          <span>Candidate Portal</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <div className="w-full sm:w-auto flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none sm:hidden">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-[#E31B23] text-white"
                  : "text-zinc-400 hover:text-white hover:bg-zinc-900"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function CyberWarriorTabs() {
  const pathname = usePathname();

  const links = [
    { href: "/admin/cyber-warrior", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/cyber-warrior/participants", label: "Live Participants", icon: Users },
    { href: "/admin/cyber-warrior/proctoring", label: "Proctoring Gallery", icon: ShieldAlert },
    { href: "/admin/cyber-warrior/results", label: "Results & Grading", icon: Award },
    { href: "/admin/cyber-warrior/questions", label: "Question Bank", icon: BookOpen },
    { href: "/admin/cyber-warrior/exams", label: "Exam Settings", icon: Settings },
  ];

  return (
    <div className="hidden sm:flex items-center gap-1.5 border-b border-zinc-800/80 mb-6 pb-2">
      {links.map((link) => {
        const Icon = link.icon;
        const isActive = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-medium transition-all ${
              isActive
                ? "bg-red-500/10 text-red-400 border border-red-500/30"
                : "text-zinc-400 hover:text-white hover:bg-zinc-900/60 border border-transparent"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{link.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
