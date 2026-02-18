import React from "react";
import { cn } from "@/lib/utils";

interface WelcomeHeaderProps {
  title?: string;
  description?: string;
  userName?: string;
  variant?: "default" | "compact";
  className?: string;
  children?: React.ReactNode;
}

export function WelcomeHeader({
  title = "Welcome Back",
  description,
  userName,
  variant = "default",
  className,
  children,
}: WelcomeHeaderProps) {
  const isCompact = variant === "compact";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-sm transition-all hover:shadow-md",
        isCompact ? "p-6" : "p-8",
        className
      )}
    >
      <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5">
          <h2 className={cn("font-bold tracking-tight text-slate-900", isCompact ? "text-xl" : "text-3xl")}>
            {title}{userName ? `, ${userName}` : ""}
          </h2>
          {description && (
            <p className="text-slate-500 text-sm md:text-base max-w-2xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {children && <div className="mt-4 md:mt-0 flex-shrink-0">{children}</div>}
      </div>

      {/* Modern Abstract Decorative Elements */}
      <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-emerald-50/80 to-transparent pointer-events-none opacity-60" />
      <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-100/40 blur-3xl pointer-events-none" />
      <div className="absolute right-20 bottom-[-20px] h-24 w-24 rounded-full bg-blue-50/40 blur-2xl pointer-events-none" />
    </div>
  );
}
