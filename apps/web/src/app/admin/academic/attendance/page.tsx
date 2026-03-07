"use client";

import { useState, useEffect } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { toast } from "sonner";
import { Loader2, CheckSquare, Calendar as CalendarIcon, Save } from "lucide-react";
import { cn } from "@/lib/utils";
import { authClient } from "@/lib/auth-client";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

type StatusType = "PRESENT" | "SICK" | "PERMISSION" | "ABSENT" | "LATE";
const STATUS_COLORS = {
    PRESENT: "bg-green-100 text-green-700 border-green-200",
    SICK: "bg-blue-100 text-blue-700 border-blue-200",
    PERMISSION: "bg-purple-100 text-purple-700 border-purple-200",
    ABSENT: "bg-red-100 text-red-700 border-red-200",
    LATE: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const STATUS_LABELS = {
    PRESENT: "Hadir",
    SICK: "Sakit",
    PERMISSION: "Izin",
    ABSENT: "Alfa",
    LATE: "Terlambat",
};

export default function AttendancePage() {
    const { data: session } = authClient.useSession();
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedDate, setSelectedDate] = useState(() => {
        // Current date in YYYY-MM-DD local time
        return new Date().toLocaleDateString('en-CA');
    });
    const [attendanceState, setAttendanceState] = useState<Record<string, { status: StatusType, notes: string }>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Get active user info
    const userRole = (session?.user as any)?.role;
    const teacherId = userRole === "TEACHER" ? session?.user?.id : undefined;

    // Fetch classes
    const classesUrl = teacherId
        ? `${API}/class-rooms?limit=100&userId=${teacherId}&activeYear=true`
        : `${API}/class-rooms?limit=100&activeYear=true`;
    const { data: classesData, isLoading: isLoadingClasses } = useSWR(classesUrl, fetcher);
    const classes = classesData?.data || [];

    // Fetch class details (students)
    const { data: classDetail, isLoading: isLoadingClassDetails } = useSWR(
        selectedClass ? `${API}/class-rooms/${selectedClass}` : null,
        fetcher
    );

    // Fetch existing attendance
    const { data: existingAttendance, isLoading: isLoadingAttendance } = useSWR(
        selectedClass && selectedDate ? `${API}/attendances?classId=${selectedClass}&date=${selectedDate}&limit=1000` : null,
        fetcher
    );

    // Initialize attendance state when data loads
    useEffect(() => {
        if (classDetail?.students) {
            const newState: any = {};
            classDetail.students.forEach((sc: any) => {
                const studentId = sc.studentId;
                // Check if there is existing attendance
                const existing = existingAttendance?.data?.find((a: any) => a.studentId === studentId);
                if (existing) {
                    newState[studentId] = { status: existing.status, notes: existing.notes || "" };
                } else {
                    newState[studentId] = { status: "PRESENT", notes: "" };
                }
            });
            setAttendanceState(newState);
        }
    }, [classDetail, existingAttendance]);

    const handleStatusChange = (studentId: string, status: StatusType) => {
        setAttendanceState(prev => ({
            ...prev,
            [studentId]: { ...prev[studentId], status }
        }));
    };

    const handleSave = async () => {
        if (!selectedClass || !selectedDate) return;

        setIsSubmitting(true);
        try {
            const records = Object.entries(attendanceState).map(([studentId, data]) => ({
                studentId,
                status: data.status,
                notes: data.notes
            }));

            const res = await fetch(`${API}/attendances/bulk`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    classId: selectedClass,
                    date: selectedDate + "T12:00:00.000Z", // Middle of the day to avoid timezone issues
                    records
                })
            });

            if (!res.ok) throw new Error(await res.text());

            toast.success("Presensi berhasil disimpan");
            mutate(`${API}/attendances?classId=${selectedClass}&date=${selectedDate}&limit=1000`);
        } catch (e: any) {
            toast.error("Gagal menyimpan presensi: " + e.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Header */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <CheckSquare className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Presensi / Absensi Harian</h1>
                        <p className="text-sm text-slate-500 mt-1">Input dan pantau kehadiran siswa</p>
                    </div>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleSave}
                        disabled={!selectedClass || isSubmitting || !classDetail?.students?.length}
                        className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20 disabled:opacity-50"
                    >
                        {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                        <span>Simpan Data</span>
                    </button>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">
                {/* Filters */}
                <div className="bg-white p-5 border border-slate-200 rounded-xl shadow-sm flex flex-wrap gap-4 items-end">
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih Kelas</label>
                        <select
                            value={selectedClass}
                            onChange={(e) => setSelectedClass(e.target.value)}
                            className="w-full bg-[#f8f6f6] border border-slate-200 rounded-lg px-4 py-2.5 outline-none font-medium focus:border-[#ec5b13]"
                        >
                            <option value="">-- Pilih Kelas --</option>
                            {classes.map((c: any) => (
                                <option key={c.id} value={c.id}>{c.name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="flex-1 min-w-[200px]">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tanggal</label>
                        <div className="relative">
                            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={(e) => setSelectedDate(e.target.value)}
                                className="w-full bg-[#f8f6f6] border border-slate-200 rounded-lg pl-10 pr-4 py-2.5 outline-none font-medium focus:border-[#ec5b13]"
                            />
                        </div>
                    </div>
                </div>

                {/* Attendance List */}
                {selectedClass && (
                    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden min-h-[400px]">
                        {isLoadingClassDetails || isLoadingAttendance ? (
                            <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
                                <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                                <p>Memuat data presensi...</p>
                            </div>
                        ) : classDetail?.students?.length > 0 ? (
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                        <th className="px-6 py-4 w-16">No</th>
                                        <th className="px-6 py-4">Nomor Induk</th>
                                        <th className="px-6 py-4">Nama Siswa</th>
                                        <th className="px-6 py-4 text-center">Status Kehadiran</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {classDetail.students.map((sc: any, idx: number) => {
                                        const studentId = sc.studentId;
                                        const student = sc.student;
                                        const state = attendanceState[studentId] || { status: "PRESENT", notes: "" };

                                        return (
                                            <tr key={studentId} className="hover:bg-slate-50/50">
                                                <td className="px-6 py-4 text-slate-500 font-medium">{idx + 1}</td>
                                                <td className="px-6 py-4 font-mono text-sm text-slate-600">{student.nisn || student.nis || "-"}</td>
                                                <td className="px-6 py-4">
                                                    <span className="font-bold text-slate-800">{student.fullName}</span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex justify-center gap-2">
                                                        {Object.keys(STATUS_LABELS).map((statusKey) => {
                                                            const status = statusKey as StatusType;
                                                            const isSelected = state.status === status;
                                                            return (
                                                                <button
                                                                    key={status}
                                                                    onClick={() => handleStatusChange(studentId, status)}
                                                                    className={cn(
                                                                        "px-3 py-1.5 rounded-lg text-xs font-bold border transition-all",
                                                                        isSelected
                                                                            ? STATUS_COLORS[status]
                                                                            : "bg-white text-slate-400 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                                                                    )}
                                                                >
                                                                    {STATUS_LABELS[status]}
                                                                </button>
                                                            )
                                                        })}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-64 gap-3 text-slate-400">
                                <CheckSquare className="w-12 h-12 text-slate-300" />
                                <p>Tidak ada siswa di kelas ini</p>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}
