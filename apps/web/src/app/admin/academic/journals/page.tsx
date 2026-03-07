"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import { format } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import { Calendar, Plus, History, Clock, ChevronRight, BookOpen, Search, Eye, Edit } from "lucide-react";

export default function JournalsPage() {
    const { data: session } = authClient.useSession();
    const userId = session?.user?.id;

    const { data: schedulesData, isLoading: loadingSchedules } = useQuery({
        queryKey: ["schedules-today", userId],
        queryFn: async () => {
            if (!userId) return null;

            const today = new Date();
            const todayFormatted = format(today, "yyyy-MM-dd");
            const dayName = format(today, "EEEE", { locale: enUS }).toUpperCase();

            // Additional console logging for debug just in case
            console.log("Fetching my-schedules for:", todayFormatted, dayName);

            const res = await api.get(`/journals/my-schedules?date=${todayFormatted}&dayOfWeek=${dayName}`);
            return res.data ?? { data: [], teacherId: null };
        },
        enabled: !!userId,
    });

    const schedules = schedulesData?.data || [];
    const teacherProfileId = schedulesData?.teacherId;
    const isAdmin = (session?.user as any)?.role === "ADMIN";

    const { data: journals = [], isLoading: loadingJournals } = useQuery({
        // For admin, fetch all journals. For teacher, fetch by their profile ID.
        queryKey: ["journals-history", isAdmin ? "all" : teacherProfileId],
        queryFn: async () => {
            if (!isAdmin && !teacherProfileId) return [];
            const query = isAdmin ? "/journals" : `/journals?teacherId=${teacherProfileId}`;
            const res = await api.get(query);
            return res.data.data ?? [];
        },
        enabled: isAdmin || !!teacherProfileId,
    });

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Page Header - Matches Subjects Page Style */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <History className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
                            <ol className="flex items-center space-x-1">
                                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Akademik</a></li>
                                <li className="flex items-center gap-1">
                                    <ChevronRight className="w-3 h-3" />
                                    <span className="font-medium text-[#ec5b13]">Jurnal Mengajar</span>
                                </li>
                            </ol>
                        </nav>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Jurnal Mengajar</h1>
                    </div>
                </div>
                <div className="text-right hidden sm:block">
                    <p className="text-xs text-slate-500 font-medium">Hari ini</p>
                    <p className="text-sm font-bold text-slate-900">
                        {format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale })}
                    </p>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">

                {/* Section: Jadwal Hari Ini */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <Clock className="w-5 h-5 text-[#ec5b13]" />
                            Jadwal Mengajar Hari Ini
                        </h2>
                        {schedules.length > 0 && (
                            <span className="bg-orange-100 text-[#ec5b13] text-xs font-bold px-2.5 py-0.5 rounded-full border border-orange-200">
                                {schedules.length} Kelas
                            </span>
                        )}
                    </div>

                    {loadingSchedules ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-32 bg-white animate-pulse rounded-xl border border-[#ec5b13]/5"></div>
                            ))}
                        </div>
                    ) : schedules.length === 0 ? (
                        <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-300">
                            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-slate-500 font-medium">Tidak ada jadwal mengajar hari ini.</p>
                            <p className="text-xs text-slate-400 mt-1">Anda bisa bersantai atau mempersiapkan materi untuk besok.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {schedules.map((schedule: any) => (
                                <div key={schedule.id} className="group bg-white p-5 rounded-xl border border-[#ec5b13]/10 shadow-sm hover:shadow-md hover:border-[#ec5b13]/30 transition-all flex flex-col relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
                                        <BookOpen className="w-24 h-24 text-[#ec5b13] -mr-8 -mt-8 rotate-12" />
                                    </div>

                                    <div className="flex items-start justify-between mb-4 relative z-10">
                                        <div>
                                            <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md bg-orange-50 text-[#ec5b13] text-xs font-bold border border-orange-100 mb-2">
                                                {schedule.startTime} - {schedule.endTime}
                                            </span>
                                            <h3 className="font-bold text-lg text-slate-900 leading-tight">{schedule.subject.name}</h3>
                                            <p className="text-sm text-slate-500 font-medium mt-1">Kelas {schedule.class.name}</p>
                                        </div>
                                    </div>

                                    <div className="mt-auto pt-4 relative z-10">
                                        <Link
                                            href={`/admin/academic/journals/create/${schedule.id}`}
                                            className="flex items-center justify-center gap-2 w-full bg-slate-900 text-white hover:bg-[#ec5b13] px-4 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg shadow-slate-900/10 hover:shadow-orange-900/20"
                                        >
                                            <Plus className="w-4 h-4" />
                                            Input Jurnal
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* Section: Riwayat Jurnal */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                            <History className="w-5 h-5 text-slate-600" />
                            Riwayat Jurnal
                        </h2>

                        {/* Simple Search Filter */}
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Cari materi..."
                                className="w-full pl-9 pr-4 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                            />
                        </div>
                    </div>

                    {loadingJournals ? (
                        <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-6 space-y-4">
                            {[1, 2, 3].map((i) => (
                                <div key={i} className="h-12 bg-slate-100 animate-pulse rounded-lg"></div>
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-[#ec5b13]/10 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left">
                                    <thead className="bg-[#f8f6f6] text-slate-500 font-bold border-b border-[#ec5b13]/10 uppercase tracking-wider text-xs">
                                        <tr>
                                            <th className="px-6 py-4">Tanggal</th>
                                            <th className="px-6 py-4">Mapel / Kelas</th>
                                            <th className="px-6 py-4">Materi Pembelajaran</th>
                                            <th className="px-6 py-4">Status</th>
                                            <th className="px-6 py-4 text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ec5b13]/5">
                                        {journals.map((journal: any) => (
                                            <tr key={journal.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                                                <td className="px-6 py-4 text-slate-600 font-medium whitespace-nowrap">
                                                    {format(new Date(journal.date), "dd MMM yyyy", { locale: idLocale })}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="font-bold text-slate-900">{journal.schedule.subject.name}</div>
                                                    <div className="text-xs text-slate-500 bg-slate-100 inline-block px-1.5 py-0.5 rounded mt-1 border border-slate-200">
                                                        {journal.schedule.class.name}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <p className="text-slate-800 font-medium line-clamp-1">{journal.topic}</p>
                                                    {journal.notes && <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{journal.notes}</p>}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-50 text-green-700 border border-green-100">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                                                        Selesai
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <Link
                                                            href={`/admin/academic/journals/${journal.id}`}
                                                            className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                                            title="Lihat Detail"
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </Link>
                                                        <Link
                                                            href={`/admin/academic/journals/${journal.id}/edit`}
                                                            className="p-1.5 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded-md transition-colors"
                                                            title="Edit Jurnal"
                                                        >
                                                            <Edit className="w-4 h-4" />
                                                        </Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                        {journals.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                                    <div className="flex flex-col items-center justify-center gap-2 opacity-50">
                                                        <History className="w-10 h-10" />
                                                        <p>Belum ada riwayat jurnal mengajar.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                            {/* Pagination Placeholder */}
                            <div className="px-6 py-4 bg-[#f8f6f6] border-t border-[#ec5b13]/10 flex items-center justify-between">
                                <p className="text-xs text-slate-500">Menampilkan {journals.length} data terakhir</p>
                                <div className="flex gap-1">
                                    <button disabled className="p-1 rounded text-slate-300 hover:bg-slate-200"><ChevronRight className="w-4 h-4 rotate-180" /></button>
                                    <button disabled className="p-1 rounded text-slate-300 hover:bg-slate-200"><ChevronRight className="w-4 h-4" /></button>
                                </div>
                            </div>
                        </div>
                    )}
                </section>
            </main>
        </div >
    );
}
