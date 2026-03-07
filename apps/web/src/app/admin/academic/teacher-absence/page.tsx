"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { UserCog, Plus, Trash2, Calendar, CheckSquare, Search } from "lucide-react";

export default function TeacherAbsencePage() {
    const { data: session } = authClient.useSession();
    const isAdmin = (session?.user as any)?.role === "ADMIN";
    const userTeacherId = session?.user?.id;
    const queryClient = useQueryClient();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formData, setFormData] = useState({
        teacherId: "",
        date: format(new Date(), "yyyy-MM-dd"),
        status: "SICK",
        notes: "",
    });

    const { data: absencesData = { data: [], meta: {} }, isLoading } = useQuery({
        queryKey: ["teacher-absences", isAdmin ? "all" : userTeacherId],
        queryFn: async () => {
            const res = await api.get("/teacher-absences");
            return res.data;
        },
    });

    const { data: teachers = [] } = useQuery({
        queryKey: ["teachers-list"],
        queryFn: async () => {
            const res = await api.get("/teacher-profiles?limit=100");
            return res.data.data ?? [];
        },
        enabled: isModalOpen,
    });

    const loggedInTeacherProfile = teachers.find((t: any) => t.user?.id === userTeacherId);
    const effectiveTeacherId = isAdmin ? formData.teacherId : (loggedInTeacherProfile?.id || "");

    // Calculate day of week for selected date
    const selectedDateObj = new Date(formData.date);
    const timezoneOffset = selectedDateObj.getTimezoneOffset() * 60000;
    const localSelectedDate = new Date(selectedDateObj.getTime() - timezoneOffset);
    const dayName = format(localSelectedDate, "EEEE", { locale: idLocale });

    const { data: schedules = [] } = useQuery({
        queryKey: ["schedules", effectiveTeacherId, dayName],
        queryFn: async () => {
            if (!effectiveTeacherId) return [];
            const res = await api.get(
                `/schedules?teacherId=${effectiveTeacherId}&dayOfWeek=${dayName}`
            );
            return res.data ?? [];
        },
        enabled: !!effectiveTeacherId && isModalOpen,
    });

    const [substitutes, setSubstitutes] = useState<{ scheduleId: string; substituteTeacherId: string }[]>([]);

    const handleSubstituteChange = (scheduleId: string, substituteTeacherId: string) => {
        setSubstitutes((prev) => {
            const existing = prev.find((s) => s.scheduleId === scheduleId);
            if (existing) {
                if (!substituteTeacherId) return prev.filter((s) => s.scheduleId !== scheduleId);
                return prev.map((s) => (s.scheduleId === scheduleId ? { ...s, substituteTeacherId } : s));
            }
            if (!substituteTeacherId) return prev;
            return [...prev, { scheduleId, substituteTeacherId }];
        });
    };

    const createMutation = useMutation({
        mutationFn: async (data: any) => {
            return await api.post("/teacher-absences", data);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["teacher-absences"] });
            setIsModalOpen(false);
            setFormData({ ...formData, notes: "" });
            setSubstitutes([]);
            alert("Data absensi berhasil disimpan");
        },
        onError: (err: any) => {
            alert("Gagal menyimpan data: " + err.message);
        }
    });

    const deleteMutation = useMutation({
        mutationFn: async (id: string) => {
            return await api.delete(`/teacher-absences/${id}`);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["teacher-absences"] });
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isAdmin && !formData.teacherId) {
            alert("Pilih guru terlebih dahulu");
            return;
        }

        const payload = {
            ...formData,
            substituteAssignments: substitutes,
        };

        if (!isAdmin) {
            delete (payload as any).teacherId; // Teacher's ID is inferred in backend
        }

        createMutation.mutate(payload);
    };

    const absences = absencesData.data || [];

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Header */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <UserCog className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Guru Inval & Absensi</h1>
                        <p className="text-sm text-slate-500 mt-1">Kelola ketidakhadiran dan penugasan guru pengganti</p>
                    </div>
                </div>
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-2 bg-slate-900 text-white hover:bg-[#ec5b13] px-4 py-2.5 rounded-lg text-sm font-bold transition-all shadow-lg shadow-slate-900/10 hover:shadow-orange-900/20"
                >
                    <Plus className="w-4 h-4" />
                    Ajukan Absensi
                </button>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">
                <div className="bg-white rounded-xl border border-[#ec5b13]/10 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="bg-[#f8f6f6] text-slate-500 font-bold border-b border-[#ec5b13]/10 uppercase text-xs tracking-wider">
                                <tr>
                                    <th className="px-6 py-4">Tanggal</th>
                                    <th className="px-6 py-4">Guru</th>
                                    <th className="px-6 py-4">Status & Alasan</th>
                                    <th className="px-6 py-4">Guru Inval (Pengganti)</th>
                                    {isAdmin && <th className="px-6 py-4 text-right">Aksi</th>}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#ec5b13]/5">
                                {isLoading ? (
                                    <tr><td colSpan={5} className="text-center py-8">Loading...</td></tr>
                                ) : absences.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                                            Belum ada data absensi guru.
                                        </td>
                                    </tr>
                                ) : (
                                    absences.map((absence: any) => (
                                        <tr key={absence.id} className="hover:bg-[#ec5b13]/5 transition-colors">
                                            <td className="px-6 py-4 font-medium">
                                                {format(new Date(absence.date), "dd MMM yyyy", { locale: idLocale })}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-slate-900">{absence.teacher.fullName}</div>
                                                <div className="text-xs text-slate-500">{absence.teacher.nip || '-'}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${absence.status === 'SICK' ? 'bg-red-50 text-red-700 border-red-100' :
                                                    absence.status === 'PERMISSION' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                                        'bg-slate-100 text-slate-700 border-slate-200'
                                                    }`}>
                                                    {absence.status === 'SICK' ? 'Sakit' : absence.status === 'PERMISSION' ? 'Izin' : 'Lainnya'}
                                                </span>
                                                {absence.notes && <p className="text-xs mt-1 text-slate-500">{absence.notes}</p>}
                                            </td>
                                            <td className="px-6 py-4">
                                                {absence.substituteAssignments?.length > 0 ? (
                                                    <ul className="text-xs space-y-1">
                                                        {absence.substituteAssignments.map((sub: any) => (
                                                            <li key={sub.id} className="bg-orange-50 text-orange-800 px-2 py-1 rounded border border-orange-100">
                                                                <span className="font-semibold">{sub.substituteTeacher.fullName}</span>
                                                                <span className="text-orange-600/80"> - {sub.schedule.subject.name} ({sub.schedule.class.name})</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                ) : (
                                                    <span className="text-slate-400 text-xs italic">Tidak ada inval</span>
                                                )}
                                            </td>
                                            {isAdmin && (
                                                <td className="px-6 py-4 text-right">
                                                    <button
                                                        onClick={() => {
                                                            if (window.confirm("Hapus data absensi ini?")) deleteMutation.mutate(absence.id);
                                                        }}
                                                        className="text-red-500 hover:text-red-700 p-2"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {/* Create Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                            <h2 className="font-bold text-lg">Form Pengajuan Absensi</h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">×</button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1 space-y-4">
                            {isAdmin && (
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Pilih Guru</label>
                                    <select
                                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                        value={formData.teacherId}
                                        onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                                        required
                                    >
                                        <option value="">-- Pilih Guru --</option>
                                        {teachers.map((t: any) => (
                                            <option key={t.id} value={t.id}>{t.fullName}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Tanggal</label>
                                    <input
                                        type="date"
                                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-1">Status</label>
                                    <select
                                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                    >
                                        <option value="SICK">Sakit</option>
                                        <option value="PERMISSION">Izin</option>
                                        <option value="OTHER">Lainnya</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-slate-700 mb-1">Keterangan / Alasan</label>
                                <textarea
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                                    rows={2}
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    placeholder="Tambahkan keterangan jika perlu..."
                                ></textarea>
                            </div>

                            {/* Substitute Selection - Only show if schedules exist for that day */}
                            {!!effectiveTeacherId && (
                                <div className="mt-6 border-t pt-4">
                                    <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
                                        <UserCog className="w-4 h-4 text-[#ec5b13]" />
                                        Penugasan Guru Inval (Opsional)
                                    </h3>
                                    <p className="text-xs text-slate-500 mb-4">
                                        Pilih jadwal tugas mengajar di hari tersebut yang akan digantikan sementara oleh guru lain.
                                    </p>

                                    {schedules.length === 0 ? (
                                        <div className="p-4 bg-orange-50 text-orange-800 rounded-lg text-sm border border-orange-100 flex gap-3">
                                            <Calendar className="w-5 h-5 shrink-0" />
                                            Tidak ada jadwal mengajar yang ditemukan untuk guru ini pada hari {dayName}.
                                        </div>
                                    ) : (
                                        <div className="space-y-3">
                                            {schedules.map((schedule: any) => {
                                                const currentSub = substitutes.find(s => s.scheduleId === schedule.id)?.substituteTeacherId || "";
                                                return (
                                                    <div key={schedule.id} className="bg-white border border-slate-200 rounded-lg p-3 flex items-center gap-4">
                                                        <div className="flex-1">
                                                            <div className="text-sm font-bold">{schedule.subject.name} - Kelas {schedule.class.name}</div>
                                                            <div className="text-xs text-slate-500">{schedule.startTime} - {schedule.endTime}</div>
                                                        </div>
                                                        <div className="w-1/2 max-w-[200px]">
                                                            <select
                                                                className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded text-xs"
                                                                value={currentSub}
                                                                onChange={(e) => handleSubstituteChange(schedule.id, e.target.value)}
                                                            >
                                                                <option value="">Tanpa Inval</option>
                                                                {teachers.filter((t: any) => t.id !== effectiveTeacherId).map((t: any) => (
                                                                    <option key={t.id} value={t.id}>{t.fullName}</option>
                                                                ))}
                                                            </select>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createMutation.isPending}
                                    className="px-4 py-2 text-sm font-bold text-white bg-[#ec5b13] hover:bg-[#d04e10] rounded-lg disabled:opacity-50"
                                >
                                    {createMutation.isPending ? "Menyimpan..." : "Simpan Data"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
