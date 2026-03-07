"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { useDebounce } from "use-debounce";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
    Loader2, X, ChevronRight, FolderKanban, Plus,
    Pencil, Trash, ChevronLeft, Users, Search, UserPlus, UserMinus
} from "lucide-react";

function Modal({ isOpen, onClose, title, children }: any) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 backdrop-blur-sm font-display">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-[#ec5b13]/10">
                <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-[#f8f6f6]">
                    <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
                    <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
}

export default function ClassRoomsPage() {
    const [search, setSearch] = useState("");
    const [debouncedSearch] = useDebounce(search, 500);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
    const [isEditMode, setIsEditMode] = useState(false);
    const [editingClassId, setEditingClassId] = useState<string | null>(null);
    const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
    const [selectedClass, setSelectedClass] = useState<any>(null);
    const [formData, setFormData] = useState({ name: "", level: 10, academicYearId: "", teacherId: "" });
    const [studentSearch, setStudentSearch] = useState("");
    const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
    const [activeTab, setActiveTab] = useState<"add" | "existing">("add");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [selectedYearFilter, setSelectedYearFilter] = useState("active");

    const classesUrl = `http://localhost:3000/class-rooms?page=${page}&limit=${limit}${selectedYearFilter === "active" ? "&activeYear=true" : selectedYearFilter ? `&academicYearId=${selectedYearFilter}` : ""
        }`;

    const { data, isLoading, error } = useSWR(classesUrl, fetcher);

    const { data: academicYears } = useSWR(
        `http://localhost:3000/academic-years`,
        fetcher
    );

    const { data: availableStudents } = useSWR(
        `http://localhost:3000/class-rooms/available-students?search=${encodeURIComponent(studentSearch || '')}`,
        fetcher
    );

    const { data: currentClassStudents, mutate: mutateCurrentStudents, isLoading: isClassLoading } = useSWR(
        selectedClassId ? `http://localhost:3000/class-rooms/${selectedClassId}` : null,
        fetcher
    );

    if (error) console.error("Gagal memuat data kelas:", error);

    const classes = data?.data || [];
    const meta = data?.meta || { total: 0, totalPages: 1 };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            const url = isEditMode ? `http://localhost:3000/class-rooms/${editingClassId}` : "http://localhost:3000/class-rooms";
            const method = isEditMode ? "PATCH" : "POST";

            const bodyData = isEditMode
                ? {
                    name: formData.name,
                    level: formData.level,
                    academicYearId: formData.academicYearId,
                    ...(formData.teacherId && { teacherId: formData.teacherId })
                }
                : {
                    name: formData.name,
                    level: formData.level,
                    academicYearId: formData.academicYearId,
                    ...(formData.teacherId && { teacherId: formData.teacherId })
                };

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(bodyData)
            });

            if (!res.ok) throw new Error(await res.text());

            mutate(classesUrl);

            setIsCreateModalOpen(false);
            setIsEditMode(false);
            setEditingClassId(null);
            setFormData({ name: "", level: 10, academicYearId: "", teacherId: "" });
            toast.success(isEditMode ? "Kelas berhasil diupdate" : "Kelas berhasil dibuat");
        } catch (err: any) {
            toast.error(`Error ${isEditMode ? "mengupdate" : "membuat"} kelas: ` + err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddStudents = async () => {
        if (selectedStudents.length === 0) {
            toast.error("Pilih minimal satu siswa");
            return;
        }

        setIsSubmitting(true);
        try {
            const res = await fetch(`http://localhost:3000/class-rooms/${selectedClassId}/students`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ studentIds: selectedStudents })
            });

            const result = await res.json();

            if (!res.ok) {
                toast.error(result.message || "Gagal menambahkan siswa");
                setIsSubmitting(false);
                return;
            }

            if (!result.success) {
                toast.error(result.message);
                setIsSubmitting(false);
                return;
            }

            mutateCurrentStudents();
            mutate(classesUrl);
            setIsAddStudentModalOpen(false);
            setSelectedClassId(null);
            setSelectedClass(null);
            setSelectedStudents([]);
            setStudentSearch("");
            toast.success(`Berhasil menambahkan ${result.count} siswa ke kelas`);
        } catch (err: any) {
            toast.error("Gagal menambahkan siswa: " + err.message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRemoveStudent = async (studentId: string, studentName: string) => {
        if (!confirm(`Apakah Anda yakin ingin menghapus ${studentName} dari kelas ini?`)) return;

        try {
            const res = await fetch(`http://localhost:3000/class-rooms/${selectedClassId}/students/${studentId}`, {
                method: "DELETE"
            });

            if (!res.ok) throw new Error(await res.text());

            mutate(`http://localhost:3000/class-rooms/${selectedClassId}`);
            toast.success("Siswa berhasil dihapus dari kelas");
        } catch (err: any) {
            toast.error("Gagal menghapus siswa: " + err.message);
        }
    };

    const handleRemoveStudentFromList = async (id: string, studentName: string) => {
        if (!confirm(`Apakah Anda yakin ingin menghapus ${studentName} dari kelas ini?`)) return;

        try {
            const res = await fetch(`http://localhost:3000/class-rooms/${selectedClassId}/students/${id}`, {
                method: "DELETE"
            });

            if (!res.ok) throw new Error(await res.text());

            mutateCurrentStudents();
            mutate(classesUrl);
            toast.success("Siswa berhasil dihapus dari kelas");
        } catch (err: any) {
            toast.error("Gagal menghapus siswa: " + err.message);
        }
    };

    const openEditModal = (cls: any) => {
        setFormData({
            name: cls.name,
            level: cls.level,
            academicYearId: cls.academicYearId,
            teacherId: cls.teacherId || ""
        });
        setEditingClassId(cls.id);
        setIsEditMode(true);
        setIsCreateModalOpen(true);
    };

    const openCreateModal = () => {
        setFormData({ name: "", level: 10, academicYearId: "", teacherId: "" });
        setIsEditMode(false);
        setIsCreateModalOpen(true);
    };

    const openAddStudentModal = async (cls: any) => {
        setSelectedClassId(cls.id);
        setSelectedClass(cls);
        setActiveTab("add");
        setIsAddStudentModalOpen(true);
    };

    const handleTabChange = (tab: "add" | "existing") => {
        setActiveTab(tab);
        if (tab === "existing" && selectedClassId) {
            mutateCurrentStudents();
        }
    };

    const closeModal = () => {
        setIsCreateModalOpen(false);
        setIsEditMode(false);
        setEditingClassId(null);
        setFormData({ name: "", level: 10, academicYearId: "", teacherId: "" });
    };

    const closeAddStudentModal = () => {
        setIsAddStudentModalOpen(false);
        setSelectedClassId(null);
        setSelectedClass(null);
        setSelectedStudents([]);
        setStudentSearch("");
        setActiveTab("add");
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Apakah Anda yakin ingin menghapus kelas ini?")) return;
        try {
            const res = await fetch(`http://localhost:3000/class-rooms/${id}`, { method: "DELETE" });
            if (!res.ok) throw new Error(await res.text());

            mutate(classesUrl);
            toast.success("Kelas berhasil dihapus");
        } catch (err: any) {
            toast.error("Gagal menghapus kelas: " + err.message);
        }
    };

    const getLevelLabel = (level: number) => {
        const labels: { [key: number]: string } = {
            10: "Kelas X",
            11: "Kelas XI",
            12: "Kelas XII"
        };
        return labels[level] || `Kelas ${level}`;
    };

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Top Navigation Bar */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <FolderKanban className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
                            <ol className="flex items-center space-x-1">
                                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Manajemen Akademik</a></li>
                                <li className="flex items-center gap-1">
                                    <ChevronRight className="w-3 h-3" />
                                    <span className="font-medium text-[#ec5b13]">Kelas</span>
                                </li>
                            </ol>
                        </nav>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Manajemen Kelas</h1>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={openCreateModal}
                        className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
                    >
                        <Plus className="w-5 h-5" />
                        <span>Tambah Kelas</span>
                    </button>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">
                {/* Stats Overview */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Kelas</p>
                        <p className="text-2xl font-bold text-slate-900">{meta.total || 0}</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Siswa</p>
                        <p className="text-2xl font-bold text-[#ec5b13]">
                            {classes.reduce((sum: number, cls: any) => sum + (cls._count?.students || 0), 0)}
                        </p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
                        <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Wali Kelas</p>
                        <p className="text-2xl font-bold text-slate-900">8</p>
                    </div>
                </div>

                {/* Search & Filter */}
                <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-4 shadow-sm flex flex-wrap gap-4 items-center">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400"
                            placeholder="Cari nama kelas..."
                        />
                    </div>
                    <div className="w-64">
                        <select
                            value={selectedYearFilter}
                            onChange={(e) => { setSelectedYearFilter(e.target.value); setPage(1); }}
                            className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all font-medium text-slate-700"
                        >
                            <option value="active">Tahun Ajaran Aktif</option>
                            <option value="">Semua Tahun Ajaran</option>
                            {academicYears?.map((year: any) => (
                                <option key={year.id} value={year.id}>
                                    {year.name} ({year.semester === 'ODD' ? 'Ganjil' : 'Genap'}) {year.isActive && "- Aktif"}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Table Container */}
                <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-64 gap-3">
                            <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                            <p className="text-sm text-slate-500">Memuat data kelas...</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                                            <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Nama Kelas</th>
                                            <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Tingkat</th>
                                            <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Tahun Ajaran</th>
                                            <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-center">Jumlah Siswa</th>
                                            <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#ec5b13]/5">
                                        {classes.filter((cls: any) =>
                                            cls.name.toLowerCase().includes(debouncedSearch.toLowerCase())
                                        ).length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                                                    <div className="flex flex-col items-center justify-center gap-2">
                                                        <FolderKanban className="w-12 h-12 text-slate-300" />
                                                        <p>Belum ada data kelas.</p>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : (
                                            classes.filter((cls: any) =>
                                                cls.name.toLowerCase().includes(debouncedSearch.toLowerCase())
                                            ).map((cls: any) => (
                                                <tr key={cls.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                                                    <td className="px-6 py-4">
                                                        <p className="font-bold text-slate-900">{cls.name}</p>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold uppercase border bg-[#ec5b13]/10 text-[#ec5b13] border-[#ec5b13]/30">
                                                            {getLevelLabel(cls.level)}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <p className="text-sm text-slate-600">
                                                            {cls.academicYear?.name} ({cls.academicYear?.semester === 'ODD' ? 'Ganjil' : 'Genap'})
                                                        </p>
                                                    </td>
                                                    <td className="px-6 py-4 text-center">
                                                        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 rounded-lg">
                                                            <Users className="w-4 h-4 text-slate-400" />
                                                            <span className="text-sm font-medium text-slate-700">{cls._count?.students || 0}</span>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                                                            <button
                                                                onClick={() => openAddStudentModal(cls)}
                                                                className="p-2 rounded-lg text-slate-400 hover:text-green-600 hover:bg-green-500/10 transition-all"
                                                                title="Tambah Siswa"
                                                            >
                                                                <UserPlus className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => openEditModal(cls)}
                                                                className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all"
                                                                title="Edit Kelas"
                                                            >
                                                                <Pencil className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                onClick={() => handleDelete(cls.id)}
                                                                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-all"
                                                                title="Hapus"
                                                            >
                                                                <Trash className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#ec5b13]/10 bg-[#f8f6f6]">
                                <div className="flex items-center gap-4">
                                    <p className="text-sm text-slate-500">
                                        Menampilkan <span className="font-bold text-slate-900">{(page - 1) * limit + 1}</span> hingga <span className="font-bold text-slate-900">{Math.min(page * limit, meta.total)}</span> dari <span className="font-bold text-slate-900">{meta.total}</span> kelas
                                    </p>
                                    <select
                                        value={limit}
                                        onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                                        className="bg-transparent border-none text-xs font-bold text-[#ec5b13] focus:ring-0 cursor-pointer"
                                    >
                                        <option value="10">10 baris</option>
                                        <option value="25">25 baris</option>
                                        <option value="50">50 baris</option>
                                    </select>
                                </div>

                                <div className="flex items-center gap-1">
                                    <button
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                        className="p-2 rounded-lg text-slate-400 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-colors"
                                    >
                                        <ChevronLeft className="w-5 h-5" />
                                    </button>
                                    <div className="flex items-center px-2 gap-1">
                                        {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => i + 1).map(p => (
                                            <button
                                                key={p}
                                                onClick={() => setPage(p)}
                                                className={cn(
                                                    "h-8 w-8 rounded-lg text-xs font-bold transition-all",
                                                    page === p ? "bg-[#ec5b13] text-white shadow-md shadow-[#ec5b13]/20" : "text-slate-500 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13]"
                                                )}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))}
                                        disabled={page >= meta.totalPages}
                                        className="p-2 rounded-lg text-slate-400 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-colors"
                                    >
                                        <ChevronRight className="w-5 h-5" />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </main>

            {/* Create/Edit Modal */}
            <Modal isOpen={isCreateModalOpen} onClose={closeModal} title={isEditMode ? "Edit Kelas" : "Tambah Kelas Baru"}>
                <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Kelas</label>
                        <div className="relative">
                            <FolderKanban className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input
                                required
                                type="text"
                                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                placeholder="e.g. X IPA 1"
                                value={formData.name}
                                onChange={e => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tingkat</label>
                        <select
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                            value={formData.level}
                            onChange={e => setFormData({ ...formData, level: Number(e.target.value) })}
                        >
                            <option value={10}>Kelas X</option>
                            <option value={11}>Kelas XI</option>
                            <option value={12}>Kelas XII</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tahun Ajaran</label>
                        <select
                            required
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                            value={formData.academicYearId}
                            onChange={e => setFormData({ ...formData, academicYearId: e.target.value })}
                        >
                            <option value="">Pilih Tahun Ajaran</option>
                            {academicYears?.map((year: any) => (
                                <option key={year.id} value={year.id}>
                                    {year.name} ({year.semester === 'ODD' ? 'Ganjil' : 'Genap'}) {year.isActive && ' - Aktif'}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
                        >
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-5 h-5" />}
                            {isEditMode ? "Update Kelas" : "Buat Kelas"}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Add Student Modal */}
            <Modal isOpen={isAddStudentModalOpen} onClose={closeAddStudentModal} title={`Manajemen Siswa - ${selectedClass?.name}`}>
                <div className="flex border-b border-[#ec5b13]/10 mb-4">
                    <button
                        onClick={() => handleTabChange("add")}
                        className={cn(
                            "px-6 py-3 text-sm font-semibold transition-all border-b-2",
                            activeTab === "add" ? "border-[#ec5b13] text-[#ec5b13]" : "border-transparent text-slate-500 hover:text-slate-700"
                        )}
                    >
                        Tambah Siswa
                    </button>
                    <button
                        onClick={() => handleTabChange("existing")}
                        className={cn(
                            "px-6 py-3 text-sm font-semibold transition-all border-b-2",
                            activeTab === "existing" ? "border-[#ec5b13] text-[#ec5b13]" : "border-transparent text-slate-500 hover:text-slate-700"
                        )}
                    >
                        Siswa di Kelas ({currentClassStudents?.students?.length || 0})
                    </button>
                </div>

                <div className="p-4">
                    {activeTab === "add" ? (
                        <form onSubmit={(e) => { e.preventDefault(); handleAddStudents(); }} className="space-y-5">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Cari Siswa</label>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                                    <input
                                        type="text"
                                        className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                        placeholder="Cari nama siswa..."
                                        value={studentSearch}
                                        onChange={e => setStudentSearch(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                                    Siswa Terpilih ({selectedStudents.length})
                                </label>
                                <div className="max-h-48 overflow-y-auto border border-[#ec5b13]/10 rounded-lg">
                                    {studentSearch && availableStudents && availableStudents.length > 0 ? (
                                        availableStudents.map((student: any) => {
                                            const isSelected = selectedStudents.includes(student.id);
                                            return (
                                                <div
                                                    key={student.id}
                                                    onClick={() => {
                                                        if (isSelected) {
                                                            setSelectedStudents(prev => prev.filter(id => id !== student.id));
                                                        } else {
                                                            setSelectedStudents(prev => [...prev, student.id]);
                                                        }
                                                    }}
                                                    className={cn(
                                                        "flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-[#ec5b13]/5 transition-all",
                                                        isSelected ? "bg-[#ec5b13]/10" : ""
                                                    )}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => { }}
                                                            className="rounded border-[#ec5b13]/30 text-[#ec5b13] focus:ring-[#ec5b13] bg-transparent cursor-pointer w-5 h-5"
                                                        />
                                                        <div>
                                                            <p className="font-medium text-slate-900">{student.fullName}</p>
                                                            <p className="text-xs text-slate-500">{student.email}</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : studentSearch ? (
                                        <p className="text-sm text-slate-500 text-center py-4">Tidak ada siswa ditemukan</p>
                                    ) : (
                                        <p className="text-sm text-slate-500 text-center py-4">Ketik untuk mencari siswa yang tersedia</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                                <button
                                    type="button"
                                    onClick={closeAddStudentModal}
                                    className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting || selectedStudents.length === 0}
                                    className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
                                >
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                                    Tambah {selectedStudents.length} Siswa
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-5">
                            {isClassLoading ? (
                                <div className="flex flex-col items-center justify-center h-48 gap-3">
                                    <Loader2 className="w-6 h-6 animate-spin text-[#ec5b13]" />
                                    <p className="text-sm text-slate-500">Memuat siswa...</p>
                                </div>
                            ) : (
                                <>
                                    <div className="border-b border-[#ec5b13]/10 pb-4 mb-4">
                                        <div className="flex items-center justify-between">
                                            <h3 className="font-bold text-slate-900">Daftar Siswa Kelas {selectedClass?.name}</h3>
                                            <p className="text-sm text-slate-500">{currentClassStudents?.students?.length || 0} siswa</p>
                                        </div>
                                    </div>

                                    <div className="max-h-96 overflow-y-auto border border-[#ec5b13]/10 rounded-lg">
                                        {!currentClassStudents?.students || currentClassStudents?.students?.length === 0 ? (
                                            <p className="text-sm text-slate-500 text-center py-8">Belum ada siswa di kelas ini</p>
                                        ) : (
                                            currentClassStudents?.students?.map((student: any) => (
                                                <div
                                                    key={student.id}
                                                    className="flex items-center justify-between px-4 py-3 border-b border-slate-100 hover:bg-slate-50 transition-all"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 text-slate-500 font-bold border border-slate-200">
                                                            {student.fullName?.charAt(0)?.toUpperCase() || student.user?.name?.charAt(0)?.toUpperCase() || 'S'}
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-slate-900">{student.fullName || student.user?.name || 'Unknown'}</p>
                                                            <p className="text-xs text-slate-500">{student.user?.email || '-'}</p>
                                                        </div>
                                                    </div>
                                                    <button
                                                        onClick={() => handleRemoveStudentFromList(student.id, student.fullName || student.user?.name || 'Siswa')}
                                                        className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-all"
                                                        title="Hapus dari Kelas"
                                                    >
                                                        <UserMinus className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <div className="flex justify-end pt-4 border-t border-slate-100 mt-6">
                                        <button
                                            type="button"
                                            onClick={closeAddStudentModal}
                                            className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                                        >
                                            Tutup
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    );
}
