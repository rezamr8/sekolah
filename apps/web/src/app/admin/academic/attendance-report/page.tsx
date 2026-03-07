"use client";

import { useState, useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";
import { format, startOfMonth, endOfMonth, getYear, getMonth } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import {
    Loader2, Users, CheckCircle, AlertTriangle, AlertCircle, Calendar, Download, ChevronRight, FileBarChart2
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import {
    PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, Legend
} from "recharts";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
    PRESENT: { label: "Hadir", color: "#22c55e", bg: "bg-green-100" }, // green-500
    SICK: { label: "Sakit", color: "#3b82f6", bg: "bg-blue-100" }, // blue-500
    PERMISSION: { label: "Izin", color: "#a855f7", bg: "bg-purple-100" }, // purple-500
    ABSENT: { label: "Alfa", color: "#ef4444", bg: "bg-red-100" }, // red-500
    LATE: { label: "Telat", color: "#eab308", bg: "bg-yellow-100" }, // yellow-500
};

export default function AttendanceReportPage() {
    const { data: session } = authClient.useSession();

    const currentDate = new Date();
    const [selectedMonth, setSelectedMonth] = useState<number>(getMonth(currentDate));
    const [selectedYear, setSelectedYear] = useState<number>(getYear(currentDate));
    const [selectedClassId, setSelectedClassId] = useState("");

    // Identify user role and get classes
    const userRole = (session?.user as any)?.role;
    const teacherId = userRole === "TEACHER" ? session?.user?.id : undefined;

    const classesUrl = teacherId
        ? `${API}/class-rooms?limit=100&userId=${teacherId}&activeYear=true`
        : `${API}/class-rooms?limit=100&activeYear=true`;

    const { data: classesData } = useSWR(classesUrl, fetcher);
    const classes = classesData?.data || [];

    // Calculate dates
    const startDate = format(startOfMonth(new Date(selectedYear, selectedMonth)), 'yyyy-MM-dd');
    const endDate = format(endOfMonth(new Date(selectedYear, selectedMonth)), 'yyyy-MM-dd');

    const reportUrl = selectedClassId
        ? `${API}/attendances/class-summary/${selectedClassId}?startDate=${startDate}&endDate=${endDate}`
        : null;

    const { data: reportData, isLoading } = useSWR(reportUrl, fetcher);

    // Prepare chart data
    const chartData = useMemo(() => {
        if (!reportData?.classStats) return [];
        return Object.entries(reportData.classStats).map(([key, value]) => ({
            name: STATUS_CONFIG[key]?.label || key,
            value: value as number,
            color: STATUS_CONFIG[key]?.color || "#ccc"
        })).filter(item => item.value > 0);
    }, [reportData]);

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Page Header */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <FileBarChart2 className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
                            <ol className="flex items-center space-x-1">
                                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Akademik</a></li>
                                <li className="flex items-center gap-1">
                                    <ChevronRight className="w-3 h-3" />
                                    <span className="font-medium text-[#ec5b13]">Laporan Kehadiran</span>
                                </li>
                            </ol>
                        </nav>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Laporan Presensi Bulanan</h1>
                    </div>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">
                {/* Filter Box */}
                <div className="bg-white p-5 rounded-xl shadow-sm border border-[#ec5b13]/10 flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih Kelas</label>
                        <select
                            value={selectedClassId}
                            onChange={(e) => setSelectedClassId(e.target.value)}
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-[#ec5b13]"
                        >
                            <option value="">-- Pilih Kelas --</option>
                            {classes.map((c: any) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="w-40">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Bulan</label>
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-[#ec5b13]"
                        >
                            {Array.from({ length: 12 }).map((_, i) => (
                                <option key={i} value={i}>
                                    {format(new Date(2000, i, 1), 'MMMM', { locale: idLocale })}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="w-32">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tahun</label>
                        <input
                            type="number"
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-slate-200 rounded-lg text-sm font-medium outline-none focus:border-[#ec5b13]"
                            min={2020}
                            max={2100}
                        />
                    </div>
                    <button
                        disabled={!selectedClassId || !reportData}
                        onClick={() => window.print()}
                        className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-lg font-bold text-sm hover:bg-slate-800 disabled:opacity-50 transition-all shadow-lg shadow-slate-900/10"
                    >
                        <Download className="w-4 h-4" />
                        Unduh Laporan
                    </button>
                </div>

                {isLoading ? (
                    <div className="flex flex-col items-center justify-center h-64 bg-white rounded-xl border border-slate-200">
                        <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                        <p className="mt-2 text-slate-500 text-sm">Menghitung rekapitulasi presensi...</p>
                    </div>
                ) : !selectedClassId ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center bg-white rounded-xl border border-slate-200 border-dashed opacity-75">
                        <FileBarChart2 className="w-12 h-12 text-slate-300 mb-3" />
                        <p className="font-bold text-slate-700">Pilih Kelas</p>
                        <p className="text-slate-500 text-sm mt-1">Silakan pilih kelas pada filter di atas untuk melihat laporan bulan ini.</p>
                    </div>
                ) : reportData && (
                    <div className="space-y-6 animate-in fade-in duration-300 print:space-y-4">

                        {/* Summary Stats Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm col-span-2 lg:col-span-1 border-l-4 border-l-slate-800">
                                <p className="text-xs font-bold text-slate-500 uppercase">Total Entri Data</p>
                                <p className="text-2xl font-black text-slate-900 mt-1">
                                    {Object.values(reportData.classStats as Record<string, number>).reduce((a, b) => a + b, 0)}
                                </p>
                            </div>
                            {["PRESENT", "SICK", "PERMISSION", "ABSENT"].map(status => (
                                <div key={status} className={`bg-white p-4 rounded-xl border border-slate-200 shadow-sm border-l-4`} style={{ borderLeftColor: STATUS_CONFIG[status].color }}>
                                    <p className="text-xs font-bold text-slate-500 uppercase">{STATUS_CONFIG[status].label}</p>
                                    <p className="text-2xl font-black text-slate-900 mt-1" style={{ color: STATUS_CONFIG[status].color }}>
                                        {reportData.classStats[status] || 0}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {/* Chart and Top Absence */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            {/* Chart */}
                            <div className="lg:col-span-1 bg-white p-6 rounded-xl border border-[#ec5b13]/10 shadow-sm flex flex-col items-center print:hidden">
                                <h3 className="font-bold text-slate-900 self-start w-full border-b border-slate-100 pb-3 mb-4 flex gap-2"><PieChart className="w-5 h-5 text-slate-500" /> Proporsi Kehadiran</h3>
                                {chartData.length > 0 ? (
                                    <div className="w-full h-64">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RechartsTooltip />
                                            <Legend verticalAlign="bottom" height={36} />
                                            <Pie
                                                data={chartData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={60}
                                                outerRadius={90}
                                                dataKey="value"
                                                stroke="none"
                                            >
                                                {chartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    <div className="h-64 flex items-center justify-center text-slate-400 text-sm">Tak ada data bulan ini</div>
                                )}
                            </div>

                            {/* Top Alpha Students */}
                            <div className="lg:col-span-2 bg-white rounded-xl border border-[#ec5b13]/10 shadow-sm flex flex-col overflow-hidden">
                                <div className="p-5 border-b border-slate-100 bg-red-50/50 flex items-center gap-2">
                                    <AlertTriangle className="w-5 h-5 text-red-500" />
                                    <div>
                                        <h3 className="font-bold text-slate-900 leading-tight">Perhatian Khusus (Siswa Sering Alfa)</h3>
                                        <p className="text-xs text-red-600/80">Siswa dengan riwayat "Alfa" terbanyak bulan ini untuk kelas {reportData.classRoom.name}</p>
                                    </div>
                                </div>
                                <div className="p-0 overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="bg-[#f8f6f6] border-b border-slate-200">
                                            <tr>
                                                <th className="px-5 py-3 font-semibold text-slate-600">Nama Siswa</th>
                                                <th className="px-5 py-3 font-semibold text-slate-600 text-center">Alfa</th>
                                                <th className="px-5 py-3 font-semibold text-slate-600 text-center">Izin</th>
                                                <th className="px-5 py-3 font-semibold text-slate-600 text-center">Sakit</th>
                                                <th className="px-5 py-3 font-semibold text-slate-600 text-right">% Hadir</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {reportData.studentReports.filter((s: any) => s.stats.ABSENT > 0).slice(0, 5).map((report: any) => (
                                                <tr key={report.student.id} className="hover:bg-red-50/30">
                                                    <td className="px-5 py-3 font-bold text-slate-800">{report.student.fullName}</td>
                                                    <td className="px-5 py-3 text-center font-black text-red-600 bg-red-50/50">{report.stats.ABSENT}</td>
                                                    <td className="px-5 py-3 text-center">{report.stats.PERMISSION}</td>
                                                    <td className="px-5 py-3 text-center">{report.stats.SICK}</td>
                                                    <td className="px-5 py-3 text-right font-medium">
                                                        <span className={Number(report.attendancePercentage) < 80 ? 'text-red-500' : 'text-slate-600'}>
                                                            {report.attendancePercentage}%
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                            {reportData.studentReports.filter((s: any) => s.stats.ABSENT > 0).length === 0 && (
                                                <tr>
                                                    <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                                                        <CheckCircle className="w-8 h-8 text-green-400 mx-auto mb-2" />
                                                        Bagus! Tidak ada siswa yang tercatat Alfa bulan ini.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>

                        {/* Full Detailed Report */}
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden mt-6">
                            <div className="p-5 border-b border-slate-100 flex items-center gap-2">
                                <Users className="w-5 h-5 text-slate-600" />
                                <h3 className="font-bold text-slate-900">Rekapitulasi Lengkap</h3>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm text-left whitespace-nowrap">
                                    <thead className="bg-[#f8f6f6] border-b border-slate-200 text-xs uppercase text-slate-500 font-bold">
                                        <tr>
                                            <th className="px-5 py-4 w-12">No</th>
                                            <th className="px-5 py-4">NIS / NISN</th>
                                            <th className="px-5 py-4">Nama Lengkap</th>
                                            <th className="px-5 py-4 text-center">Hadir</th>
                                            <th className="px-5 py-4 text-center">Sakit</th>
                                            <th className="px-5 py-4 text-center">Izin</th>
                                            <th className="px-5 py-4 text-center">Alfa</th>
                                            <th className="px-5 py-4 text-center">Telat</th>
                                            <th className="px-5 py-4 text-right">Persentase</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {reportData.studentReports.map((report: any, index: number) => {
                                            const st = report.stats;
                                            return (
                                                <tr key={report.student.id} className="hover:bg-slate-50">
                                                    <td className="px-5 py-3 text-slate-400 font-medium">{index + 1}</td>
                                                    <td className="px-5 py-3 text-slate-500 font-mono text-xs">{report.student.nisn || report.student.nis || "-"}</td>
                                                    <td className="px-5 py-3 font-bold text-slate-800">{report.student.fullName}</td>
                                                    <td className="px-5 py-3 text-center text-green-600 font-medium">{st.PRESENT}</td>
                                                    <td className="px-5 py-3 text-center text-blue-600 font-medium">{st.SICK}</td>
                                                    <td className="px-5 py-3 text-center text-purple-600 font-medium">{st.PERMISSION}</td>
                                                    <td className="px-5 py-3 text-center text-red-600 font-medium">{st.ABSENT}</td>
                                                    <td className="px-5 py-3 text-center text-yellow-600 font-medium">{st.LATE}</td>
                                                    <td className="px-5 py-3 text-right">
                                                        <div className="inline-flex items-center gap-2">
                                                            <div className="w-16 bg-slate-100 h-2 rounded-full overflow-hidden">
                                                                <div
                                                                    className={`h-full ${Number(report.attendancePercentage) >= 80 ? 'bg-green-500' : 'bg-red-500'}`}
                                                                    style={{ width: `${report.attendancePercentage}%` }}
                                                                ></div>
                                                            </div>
                                                            <span className="font-bold w-10 text-right text-slate-700">{report.attendancePercentage}%</span>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
