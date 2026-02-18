"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Bell, Search } from "lucide-react";
import Providers from "@/components/providers";
import { Toaster } from "sonner";
import "./globals.css";

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const { data: session, isPending } = authClient.useSession();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    const isLoginPage = pathname === "/login";

    if (isLoginPage) {
        return (
            <html lang="id">
                <body className="font-sans antialiased">
                    <Providers>
                        {children}
                    </Providers>
                    <Toaster position="top-center" richColors />
                </body>
            </html>
        );
    }

    if (isPending) {
        return (
            <html lang="id">
                <body className="font-sans antialiased">
                    <div className="flex min-h-screen items-center justify-center bg-slate-50">
                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-600 border-t-transparent"></div>
                    </div>
                </body>
            </html>
        );
    }

    if (!session) {
        router.push("/login");
        return null;
    }

    return (
        <html lang="id">
            <body className="font-sans antialiased">
                <Providers>
                    <div className="flex h-screen bg-slate-50/50 text-slate-900 selection:bg-emerald-100 selection:text-emerald-900">
                        <Sidebar />

                        <div className="flex flex-col flex-1 lg:pl-72 min-h-screen transition-all duration-300">
                            <header className="flex h-16 items-center justify-between border-b border-slate-200/60 bg-white/80 backdrop-blur-md px-6 lg:px-8 sticky top-0 z-40 transition-all">
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col">
                                        <h1 className="text-sm font-bold text-slate-800 capitalize tracking-tight flex items-center gap-2">
                                            <span className="text-slate-400 font-normal">Dashboard</span>
                                            <span className="text-slate-300">/</span>
                                            {pathname.split('/').pop()?.replace(/-/g, ' ') || 'Overview'}
                                        </h1>
                                    </div>
                                </div>
                                
                                <div className="flex items-center gap-3">
                                    <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-100/50 hover:bg-slate-100 rounded-full border border-slate-200/60 transition-colors cursor-text text-sm text-slate-500 w-64">
                                        <Search className="w-3.5 h-3.5" />
                                        <span>Search...</span>
                                        <span className="ml-auto text-xs text-slate-400 border border-slate-200 rounded px-1">⌘K</span>
                                    </div>

                                    <div className="h-6 w-px bg-slate-200 mx-2"></div>

                                    <button className="relative p-2 rounded-full hover:bg-slate-100 text-slate-500 transition-colors">
                                        <Bell className="w-5 h-5" />
                                        <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                                    </button>
                                </div>
                            </header>

                            <main className="flex-1 p-6 lg:p-8 overflow-y-auto w-full max-w-[1600px] mx-auto scrollbar-thin">
                                <div className="mx-auto w-full space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
                                    {children}
                                </div>
                            </main>
                        </div>
                    </div>
                    <Toaster position="top-center" richColors />
                </Providers>
            </body>
        </html>
    );
}
