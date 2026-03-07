"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Shield, GraduationCap, BookOpen, Users, LogIn, FileText, ArrowRight } from "lucide-react";

export default function LoginPage() {
    const router = useRouter();
    const [loading, setLoading] = useState<string | null>(null);

    const handleLogin = async (email: string, roleName: string) => {
        setLoading(email);
        try {
            await authClient.signIn.email({
                email,
                password: "password123", // Default password from seed
            }, {
                onSuccess: () => {
                    toast.success(`Login berhasil sebagai ${roleName}`);
                    router.push("/"); // Redirect to dashboard
                },
                onError: (ctx) => {
                    toast.error(ctx.error.message || "Gagal login. Pastikan backend berjalan dan seed data sudah dilakukan.");
                    setLoading(null);
                }
            });
        } catch (e) {
            toast.error("Terjadi kesalahan sistem");
            setLoading(null);
        }
    };

    const demoUsers = [
        {
            role: "Admin",
            email: "admin@sekolah.sch.id",
            icon: <Shield className="w-8 h-8 text-orange-600" />,
            color: "bg-orange-50 border-orange-200 hover:border-orange-300",
            desc: "Akses penuh ke sistem"
        },
        {
            role: "Guru (Wali Kelas)",
            email: "guru1@sekolah.sch.id",
            icon: <BookOpen className="w-8 h-8 text-blue-600" />,
            color: "bg-blue-50 border-blue-200 hover:border-blue-300",
            desc: "Manajemen kelas & nilai"
        },
        {
            role: "Guru Mapel",
            email: "guru2@sekolah.sch.id",
            icon: <Users className="w-8 h-8 text-purple-600" />,
            color: "bg-purple-50 border-purple-200 hover:border-purple-300",
            desc: "Input jurnal & materi"
        },
        {
            role: "Siswa",
            email: "siswa1@sekolah.sch.id",
            icon: <GraduationCap className="w-8 h-8 text-emerald-600" />,
            color: "bg-emerald-50 border-emerald-200 hover:border-emerald-300",
            desc: "Lihat jadwal & nilai"
        }
    ];

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans">
            <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 bg-white rounded-2xl shadow-xl overflow-hidden min-h-[600px]">

                {/* Left Side: Branding */}
                <div className="bg-emerald-900 p-12 text-white flex flex-col justify-between relative overflow-hidden">
                    <div className="relative z-10">
                        <div className="flex items-center gap-3 mb-8">
                            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                                <GraduationCap className="w-6 h-6 text-white" />
                            </div>
                            <span className="text-xl font-bold tracking-wide">SIS Terpadu</span>
                        </div>
                        <h2 className="text-4xl font-bold leading-tight mb-6">
                            Platform Manajemen Sekolah Modern
                        </h2>
                        <p className="text-emerald-100 text-lg leading-relaxed">
                            Kelola akademik, kesiswaan, dan administrasi dalam satu pintu. Efisien, transparan, dan terintegrasi.
                        </p>

                        <div className="mt-8 relative z-10 w-full bg-white/10 rounded-xl p-6 border border-white/20 backdrop-blur-sm">
                            <h3 className="text-xl font-bold mb-3">Pendaftaran Siswa Baru Terbuka!</h3>
                            <p className="text-emerald-50 mb-4 text-sm">Bergabunglah dengan ribuan siswa pintar lainnya untuk pendidikan yang lebih baik di masa depan.</p>
                            <button onClick={() => router.push('/ppdb')} className="flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-5 py-2.5 rounded-lg text-sm font-bold shadow-lg shadow-emerald-900/40 transition-all border border-emerald-400">
                                <FileText className="w-5 h-5" />
                                Form Pendaftaran PPDB
                                <ArrowRight className="w-4 h-4 ml-2" />
                            </button>
                        </div>
                    </div>

                    <div className="relative z-10 text-sm text-emerald-300">
                        &copy; 2026 Sistem Informasi Sekolah.
                    </div>

                    {/* Decorative Circles */}
                    <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-800 rounded-full mix-blend-multiply filter blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2"></div>
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-800 rounded-full mix-blend-multiply filter blur-3xl opacity-50 translate-y-1/2 -translate-x-1/2"></div>
                </div>

                {/* Right Side: Quick Login */}
                <div className="p-8 lg:p-12 flex flex-col justify-center">
                    <div className="mb-8">
                        <h3 className="text-2xl font-bold text-gray-900 mb-2">Selamat Datang</h3>
                        <p className="text-gray-500">Pilih akun demo untuk masuk (Password: password123)</p>
                    </div>

                    <div className="grid grid-cols-1 gap-4">
                        {demoUsers.map((user) => (
                            <button
                                key={user.email}
                                onClick={() => handleLogin(user.email, user.role)}
                                disabled={loading !== null}
                                className={`flex items-center p-4 rounded-xl border-2 transition-all duration-200 text-left group relative overflow-hidden ${user.color} ${loading && loading !== user.email ? 'opacity-50' : ''}`}
                            >
                                <div className="mr-4 bg-white p-3 rounded-lg shadow-sm group-hover:scale-110 transition-transform shrink-0">
                                    {user.icon}
                                </div>
                                <div className="flex-1">
                                    <div className="flex justify-between items-center">
                                        <h3 className="font-bold text-gray-900">{user.role}</h3>
                                        <LogIn className="w-4 h-4 text-gray-400 group-hover:text-gray-900 transition-colors opacity-0 group-hover:opacity-100" />
                                    </div>
                                    <p className="text-xs text-gray-600 font-mono mt-1">{user.email}</p>
                                </div>

                                {loading === user.email && (
                                    <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center z-10">
                                        <Loader2 className="w-6 h-6 animate-spin text-gray-900" />
                                    </div>
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="mt-8 text-center">
                        <p className="text-xs text-gray-400">
                            Mode Development • Database Localhost
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
