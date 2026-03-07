"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { GraduationCap, Calendar, Clock, BookOpen, UserCheck, Star, FileText } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function StudentDashboardPage() {
    const { data: session } = authClient.useSession();
    const userId = session?.user?.id;

    const { data: userInfo, isLoading: loadingInfo } = useQuery({
        queryKey: ["user-info", userId],
        queryFn: async () => {
            const res = await api.get("/user-info/me");
            return res.data;
        },
        enabled: !!userId,
    });

    const profile = userInfo?.profile;
    const activeClass = profile?.classHistory?.[0]?.class;
    const studentId = profile?.id;
    const classId = activeClass?.id;

    const { data: schedules = [], isLoading: loadingSchedules } = useQuery({
        queryKey: ["schedules", classId],
        queryFn: async () => {
            if (!classId) return [];
            const res = await api.get(`/schedules?classId=${classId}`);
            return res.data;
        },
        enabled: !!classId,
    });

    const { data: attendanceSummary, isLoading: loadingAttendance } = useQuery({
        queryKey: ["attendance-summary", studentId],
        queryFn: async () => {
            if (!studentId) return null;
            const res = await api.get(`/attendances/summary/${studentId}`);
            return res.data;
        },
        enabled: !!studentId,
    });

    const { data: gradesSummary, isLoading: loadingGrades } = useQuery({
        queryKey: ["grades-summary", studentId],
        queryFn: async () => {
            if (!studentId) return [];
            const res = await api.get(`/assessments/rekap/student/${studentId}`);
            return res.data.subjects;
        },
        enabled: !!studentId,
    });

    if (loadingInfo || !profile) {
        return (
            <div className="min-h-screen p-8 flex justify-center items-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#ec5b13]"></div>
            </div>
        );
    }

    const days = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat"];
    const getDaySchedules = (day: string) => schedules.filter((s: any) => s.dayOfWeek === day);

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Header */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-8">
                <div className="max-w-[1600px] mx-auto flex items-center justify-between">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 bg-[#ec5b13] rounded-2xl shadow-lg shadow-orange-900/20 flex items-center justify-center text-white text-2xl font-bold border-2 border-orange-200">
                            {profile.fullName.charAt(0)}
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight text-slate-900 leading-none mb-1">
                                Halo, {profile.fullName} 👋
                            </h1>
                            <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                <span className="bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 text-slate-700">NISN: {profile.nisn || "-"}</span>
                                {activeClass ? (
                                    <span className="bg-orange-50 text-[#ec5b13] px-2.5 py-1 rounded-md border border-orange-100 font-bold">
                                        Kelas {activeClass.name}
                                    </span>
                                ) : (
                                    <span className="bg-red-50 text-red-600 px-2.5 py-1 rounded-md border border-red-100 font-bold">
                                        Belum Terdaftar Kelas
                                    </span>
                                )}
                            </p>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Kolom Kiri - Jadwal */}
                <div className="lg:col-span-2 space-y-6">
                    <section className="bg-white rounded-2xl border border-[#ec5b13]/10 p-6 shadow-sm">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                                <Calendar className="w-5 h-5 text-[#ec5b13]" />
                                Jadwal Pelajaran Kelas {activeClass?.name}
                            </h2>
                        </div>

                        {loadingSchedules ? (
                            <div className="h-40 flex items-center justify-center text-slate-400">Memuat Jadwal...</div>
                        ) : schedules.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
                                {days.map(day => (
                                    <div key={day} className="bg-slate-50 rounded-xl p-4 border border-slate-100 relative overflow-hidden group">
                                        <div className="absolute top-0 inset-x-0 h-1 bg-[#ec5b13] opacity-50 group-hover:opacity-100 transition-opacity"></div>
                                        <h3 className="font-bold text-slate-800 text-center mb-4">{day}</h3>
                                        <div className="space-y-3">
                                            {getDaySchedules(day).length > 0 ? getDaySchedules(day).map((s: any) => (
                                                <div key={s.id} className="bg-white p-3 rounded-lg border border-slate-200 shadow-sm text-sm hover:border-[#ec5b13]/30 transition-colors">
                                                    <div className="text-xs font-bold text-[#ec5b13] mb-1">{s.startTime} - {s.endTime}</div>
                                                    <div className="font-bold text-slate-800 line-clamp-1" title={s.subject.name}>{s.subject.name}</div>
                                                    <div className="text-xs text-slate-500 mt-1 line-clamp-1" title={s.teacher.fullName}>{s.teacher.fullName}</div>
                                                </div>
                                            )) : (
                                                <div className="text-xs text-center text-slate-400 py-4 font-medium italic">Libur / Kosong</div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-12 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                                Belum ada jadwal
                            </div>
                        )}
                    </section>

                    <section className="bg-white rounded-2xl border border-[#ec5b13]/10 p-6 shadow-sm">
                        <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 mb-6">
                            <Star className="w-5 h-5 text-yellow-500" />
                            Nilai Akademik Terakhir
                        </h2>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                                <thead className="bg-[#f8f6f6] text-slate-500 font-bold border-b border-[#ec5b13]/10 uppercase text-xs">
                                    <tr>
                                        <th className="px-4 py-3 rounded-tl-lg">Mata Pelajaran</th>
                                        <th className="px-4 py-3 text-center">Tugas</th>
                                        <th className="px-4 py-3 text-center">UTS</th>
                                        <th className="px-4 py-3 text-center">UAS</th>
                                        <th className="px-4 py-3 text-center rounded-tr-lg">Akhir</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ec5b13]/5">
                                    {loadingGrades ? (
                                        <tr><td colSpan={5} className="text-center py-4">Memuat...</td></tr>
                                    ) : gradesSummary && gradesSummary.length > 0 ? (
                                        gradesSummary.map((grade: any, idx: number) => (
                                            <tr key={idx} className="hover:bg-slate-50">
                                                <td className="px-4 py-3 font-semibold text-slate-700">{grade.subjectName}</td>
                                                <td className="px-4 py-3 text-center font-medium">{grade.summary.FORMATIVE || '-'}</td>
                                                <td className="px-4 py-3 text-center font-medium">{grade.summary.UTS || '-'}</td>
                                                <td className="px-4 py-3 text-center font-medium">{grade.summary.UAS || '-'}</td>
                                                <td className="px-4 py-3 text-center">
                                                    <span className="font-bold text-[#ec5b13] bg-orange-50 px-2 py-1 rounded border border-orange-100">
                                                        {grade.finalGrade || '-'}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr><td colSpan={5} className="text-center py-8 text-slate-400">Belum ada nilai dirilis.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>

                {/* Kolom Kanan - Sidebar Siswa */}
                <div className="space-y-6">
                    <section className="bg-white rounded-2xl border border-[#ec5b13]/10 p-6 shadow-sm">
                        <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 mb-6">
                            <UserCheck className="w-5 h-5 text-emerald-500" />
                            Rekap Kehadiran
                        </h2>

                        {loadingAttendance ? (
                            <div className="animate-pulse h-32 bg-slate-100 rounded-lg"></div>
                        ) : attendanceSummary ? (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 text-center">
                                    <div className="text-2xl font-black text-emerald-600 mb-1">{attendanceSummary.PRESENT || 0}</div>
                                    <div className="text-xs font-bold text-emerald-700 uppercase">Hadir</div>
                                </div>
                                <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-center">
                                    <div className="text-2xl font-black text-blue-600 mb-1">{attendanceSummary.PERMISSION || 0}</div>
                                    <div className="text-xs font-bold text-blue-700 uppercase">Izin</div>
                                </div>
                                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-center">
                                    <div className="text-2xl font-black text-amber-600 mb-1">{attendanceSummary.SICK || 0}</div>
                                    <div className="text-xs font-bold text-amber-700 uppercase">Sakit</div>
                                </div>
                                <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-center">
                                    <div className="text-2xl font-black text-red-600 mb-1">{attendanceSummary.ABSENT || 0}</div>
                                    <div className="text-xs font-bold text-red-700 uppercase">Alfa</div>
                                </div>
                                <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-3 flex justify-between items-center text-sm font-medium">
                                    <span className="text-slate-600">Total Hari Efektif:</span>
                                    <span className="font-bold text-slate-900 bg-white px-2 py-0.5 rounded shadow-sm border border-slate-200">
                                        {(attendanceSummary.PRESENT || 0) + (attendanceSummary.PERMISSION || 0) + (attendanceSummary.SICK || 0) + (attendanceSummary.ABSENT || 0)}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6 text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                                Data absensi belum tersedia
                            </div>
                        )}
                    </section>

                    <section className="bg-white rounded-2xl border border-[#ec5b13]/10 p-6 shadow-sm">
                        <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 mb-6">
                            <FileText className="w-5 h-5 text-blue-500" />
                            Info Akademik
                        </h2>
                        <div className="space-y-4 text-sm">
                            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                                <span className="text-slate-500 font-medium">Wali Kelas</span>
                                <span className="font-bold text-slate-900">{activeClass?.academicYear?.name || "Tidak ada"}</span>
                            </div>
                            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                                <span className="text-slate-500 font-medium">Tahun Ajaran</span>
                                <span className="font-bold text-slate-900">{activeClass?.academicYear?.name || "-"}</span>
                            </div>
                            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                                <span className="text-slate-500 font-medium">Semester</span>
                                <span className="font-bold text-slate-900">{activeClass?.academicYear?.semester === "ODD" ? "Ganjil" : activeClass?.academicYear?.semester === "EVEN" ? "Genap" : "-"}</span>
                            </div>
                        </div>
                    </section>
                </div>

            </main>
        </div>
    );
}
