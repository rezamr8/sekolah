"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { dashboardNav } from "@/config/nav";
import { GraduationCap, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Administrator",
  TEACHER: "Guru",
  STUDENT: "Siswa",
  PARENT: "Orang Tua",
  STAFF: "Staff",
};

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = authClient.useSession();

  console.log("Session:", session);
  console.log("User role:", (session?.user as any)?.role);

  const userRole = ((session?.user as any)?.role as string) || (session?.user?.email === "admin@sekolah.sch.id" ? "ADMIN" : "TEACHER");
  const roleLabel = ROLE_LABELS[userRole] || "User";

  const { data: ppdbPendingCount = 0 } = useQuery({
    queryKey: ["ppdb-pending-count"],
    queryFn: async () => {
      if (userRole !== "ADMIN") return 0;
      const res = await api.get("/ppdb?status=PENDING&limit=1");
      return res.data?.meta?.total || 0;
    },
    enabled: userRole === "ADMIN",
    refetchInterval: 5 * 60 * 1000, // refresh every 5 mins
  });

  const filteredNav = dashboardNav.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(userRole);
  }).map((item) => {
    if (item.items) {
      return {
        ...item,
        items: item.items.filter((subItem) => {
          if (!subItem.roles) return true;
          return subItem.roles.includes(userRole);
        }),
      };
    }
    return item;
  }).filter((item) => {
    if (item.items) {
      return item.items.length > 0;
    }
    return true;
  });

  const handleLogout = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/login");
        },
      },
    });
  };

  return (
    <aside className="hidden lg:flex w-64 flex-col fixed inset-y-0 z-50 bg-slate-900 text-white shadow-xl transition-all font-display">
      <div className="h-16 flex items-center px-6 border-b border-slate-800">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="w-8 h-8 bg-[#ec5b13] rounded-lg flex items-center justify-center shadow-lg shadow-orange-900/20">
            <GraduationCap className="text-white w-5 h-5" />
          </div>
          <h1 className="font-bold text-lg tracking-tight text-white">EduManage</h1>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto py-6 px-3 space-y-1 scrollbar-thin scrollbar-thumb-slate-700">
        {filteredNav.map((item, index) => {
          if (item.items && item.items.length > 0) {
            return (
              <div key={index} className="mb-6 last:mb-0">
                <h4 className="px-3 mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  {item.title}
                </h4>
                <div className="space-y-1">
                  {item.items.map((subItem, subIndex) => {
                    const isActive = pathname === subItem.href;
                    const Icon = subItem.icon;

                    return (
                      <Link
                        key={subIndex}
                        href={subItem.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                          isActive
                            ? "bg-[rgba(236,91,19,0.1)] text-white border-l-4 border-[#ec5b13]"
                            : "text-slate-400 hover:text-white hover:bg-slate-800 border-l-4 border-transparent"
                        )}
                      >
                        <div className="flex items-center gap-3 flex-1">
                          {Icon && <Icon className="w-5 h-5" />}
                          {subItem.title}
                        </div>
                        {subItem.href === "/admin/ppdb" && ppdbPendingCount > 0 && (
                          <span className="bg-[#ec5b13] text-white text-[10px] font-bold px-2 py-0.5 rounded-full min-w-[20px] text-center">
                            {ppdbPendingCount > 99 ? '99+' : ppdbPendingCount}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              </div>
            );
          }

          const isActive = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={index}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-[rgba(236,91,19,0.1)] text-white border-l-4 border-[#ec5b13]"
                  : "text-slate-400 hover:text-white hover:bg-slate-800 border-l-4 border-transparent"
              )}
            >
              {Icon && <Icon className="w-5 h-5" />}
              {item.title}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900">
        <div className="flex items-center gap-3 px-2 cursor-pointer group">
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-bold border border-[#ec5b13]/50">
              {session?.user?.name?.charAt(0) || "A"}
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-slate-900"></div>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold text-white truncate group-hover:text-[#ec5b13] transition-colors">{session?.user?.name || "User"}</span>
            <span className="text-xs text-slate-500 truncate">{roleLabel}</span>
          </div>
          <button onClick={handleLogout} className="ml-auto text-slate-500 hover:text-white transition-colors">
            <LogOut className="w-[18px] h-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  );
}
