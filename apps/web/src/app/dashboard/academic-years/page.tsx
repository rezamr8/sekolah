"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  Loader2, X, Plus, Pencil, Trash, Search, Calendar, Check,
  ChevronRight, CalendarDays, AlertTriangle, RefreshCw, ChevronLeft
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

interface AcademicYear {
  id: string;
  name: string;
  semester: "ODD" | "EVEN";
  isActive: boolean;
  startDate: string;
  endDate: string;
  _count?: {
    classes: number;
  };
}

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 backdrop-blur-sm font-display">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-[#ec5b13]/10 flex flex-col">
        <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-[#f8f6f6] flex-shrink-0">
          <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function AcademicYearsPage() {
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    semester: "ODD" as "ODD" | "EVEN",
    startDate: "",
    endDate: "",
    isActive: false
  });

  const { data, isLoading, error } = useSWR(`${API}/academic-years`, fetcher);
  
  // Client-side filtering/pagination since the backend currently returns all (based on the route code I saw earlier)
  // But ideally backend should paginate. For now, I'll stick to client-side filtering on the returned list
  // as the backend code I saw: `prisma.academicYear.findMany({ orderBy: { startDate: "desc" } })` (no skip/take).
  const allYears: AcademicYear[] = data || [];
  
  const filteredData = allYears.filter(y =>
    y.name.toLowerCase().includes(search.toLowerCase())
  );

  const paginatedData = filteredData.slice((page - 1) * limit, page * limit);
  const totalPages = Math.ceil(filteredData.length / limit);

  const openCreateModal = () => {
    setFormData({
      name: "",
      semester: "ODD",
      startDate: "",
      endDate: "",
      isActive: false
    });
    setIsEditMode(false);
    setIsModalOpen(true);
  };

  const openEditModal = (year: AcademicYear) => {
    setFormData({
      name: year.name,
      semester: year.semester,
      startDate: new Date(year.startDate).toISOString().split('T')[0],
      endDate: new Date(year.endDate).toISOString().split('T')[0],
      isActive: year.isActive
    });
    setEditingId(year.id);
    setIsEditMode(true);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setIsEditMode(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const url = isEditMode ? `${API}/academic-years/${editingId}` : `${API}/academic-years`;
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (!res.ok) throw new Error(await res.text());

      mutate(`${API}/academic-years`);
      closeModal();
      toast.success(isEditMode ? "Tahun ajaran berhasil diupdate" : "Tahun ajaran berhasil dibuat");
    } catch (err: any) {
      toast.error(`Gagal ${isEditMode ? "mengupdate" : "membuat"} tahun ajaran: ` + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus tahun ajaran ${name}?`)) return;

    try {
      const res = await fetch(`${API}/academic-years/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());

      mutate(`${API}/academic-years`);
      toast.success("Tahun ajaran berhasil dihapus");
    } catch (err: any) {
      toast.error("Gagal menghapus tahun ajaran: " + err.message);
    }
  };

  const handleToggleActive = async (id: string, currentState: boolean) => {
    if (currentState) return; // Already active
    
    if (!confirm("Mengaktifkan tahun ajaran ini akan menonaktifkan tahun ajaran lainnya. Lanjutkan?")) return;

    try {
      // Optimistic update
      const newData = allYears.map(y => ({
        ...y,
        isActive: y.id === id
      }));
      mutate(`${API}/academic-years`, newData, false);

      const res = await fetch(`${API}/academic-years/${id}/active`, {
        method: "PATCH"
      });

      if (!res.ok) throw new Error(await res.text());

      mutate(`${API}/academic-years`);
      toast.success("Tahun ajaran berhasil diaktifkan");
    } catch (err: any) {
      mutate(`${API}/academic-years`); // Revert
      toast.error("Gagal mengaktifkan tahun ajaran: " + err.message);
    }
  };

  if (error) console.error("Error loading academic years:", error);

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      {/* Header */}
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <CalendarDays className="text-white w-6 h-6" />
          </div>
          <div>
            <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
              <ol className="flex items-center space-x-1">
                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Manajemen Akademik</a></li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-medium text-[#ec5b13]">Tahun Ajaran</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Tahun Ajaran & Semester</h1>
          </div>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Tahun Ajaran</span>
        </button>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Tahun Ajaran</p>
            <p className="text-2xl font-bold text-slate-900">{filteredData.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tahun Aktif</p>
            <div className="flex items-center gap-2">
                <p className="text-2xl font-bold text-[#ec5b13]">
                {allYears.find(y => y.isActive)?.name || "-"}
                </p>
                {allYears.find(y => y.isActive) && (
                    <span className="text-sm font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                        {allYears.find(y => y.isActive)?.semester === 'ODD' ? 'Ganjil' : 'Genap'}
                    </span>
                )}
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-4 shadow-sm">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400"
              placeholder="Cari tahun ajaran (misal: 2023/2024)..."
            />
          </div>
        </div>

        {/* List */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
              <p className="text-sm text-slate-500">Memuat data tahun ajaran...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider w-10">Status</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Tahun Ajaran</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Semester</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Periode</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ec5b13]/5">
                  {paginatedData.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <CalendarDays className="w-12 h-12 text-slate-300" />
                          <p>Belum ada data tahun ajaran.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedData.map((year) => (
                      <tr key={year.id} className={cn(
                        "transition-colors group",
                        year.isActive ? "bg-orange-50/50" : "hover:bg-[#ec5b13]/5"
                      )}>
                        <td className="px-6 py-4">
                           <button
                             onClick={() => handleToggleActive(year.id, year.isActive)}
                             disabled={year.isActive}
                             className={cn(
                               "relative inline-flex items-center h-6 rounded-full w-11 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#ec5b13]",
                               year.isActive ? "bg-[#ec5b13] cursor-default" : "bg-slate-200 hover:bg-slate-300 cursor-pointer"
                             )}
                             title={year.isActive ? "Sedang Aktif" : "Klik untuk mengaktifkan"}
                           >
                             <span className={cn(
                               "inline-block w-4 h-4 transform bg-white rounded-full transition-transform translate-x-1",
                               year.isActive ? "translate-x-6" : "translate-x-1"
                             )} />
                           </button>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-900">{year.name}</p>
                          {year.isActive && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-700 mt-1">
                              <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                              AKTIF SEKARANG
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase border",
                            year.semester === 'ODD'
                              ? "bg-blue-50 text-blue-700 border-blue-200"
                              : "bg-purple-50 text-purple-700 border-purple-200"
                          )}>
                            {year.semester === 'ODD' ? 'Ganjil' : 'Genap'}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                             <Calendar className="w-4 h-4 text-slate-400" />
                             <span>
                               {new Date(year.startDate).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })} 
                               {' - '} 
                               {new Date(year.endDate).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}
                             </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openEditModal(year)}
                              className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(year.id, year.name)}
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
          )}

            {/* Pagination */}
            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#ec5b13]/10 bg-[#f8f6f6]">
              <div className="flex items-center gap-4">
                <p className="text-sm text-slate-500">
                  Menampilkan <span className="font-bold text-slate-900">{Math.min((page - 1) * limit + 1, filteredData.length)}</span> hingga <span className="font-bold text-slate-900">{Math.min(page * limit, filteredData.length)}</span> dari <span className="font-bold text-slate-900">{filteredData.length}</span> tahun ajaran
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
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => i + 1).map(p => (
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
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="p-2 rounded-lg text-slate-400 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
        </div>
      </main>

      {/* Modal Form */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={isEditMode ? "Edit Tahun Ajaran" : "Tambah Tahun Ajaran"}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-3 text-sm text-blue-800">
             <AlertTriangle className="w-5 h-5 text-blue-600 shrink-0" />
             <p>Pastikan nama tahun ajaran sesuai format (contoh: <strong>2023/2024</strong>). Tahun ajaran aktif akan menentukan kelas dan data siswa yang ditampilkan.</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Tahun Ajaran *</label>
            <input
              required
              type="text"
              className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
              placeholder="e.g. 2023/2024"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Semester *</label>
            <div className="grid grid-cols-2 gap-3">
              <label className={cn(
                "cursor-pointer border rounded-lg p-3 text-center text-sm font-medium transition-all",
                formData.semester === 'ODD'
                  ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
              )}>
                <input
                  type="radio"
                  name="semester"
                  value="ODD"
                  className="hidden"
                  checked={formData.semester === 'ODD'}
                  onChange={() => setFormData({ ...formData, semester: 'ODD' })}
                />
                Semester Ganjil
              </label>
              <label className={cn(
                "cursor-pointer border rounded-lg p-3 text-center text-sm font-medium transition-all",
                formData.semester === 'EVEN'
                  ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                  : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
              )}>
                <input
                  type="radio"
                  name="semester"
                  value="EVEN"
                  className="hidden"
                  checked={formData.semester === 'EVEN'}
                  onChange={() => setFormData({ ...formData, semester: 'EVEN' })}
                />
                Semester Genap
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tanggal Mulai *</label>
              <input
                required
                type="date"
                className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tanggal Selesai *</label>
              <input
                required
                type="date"
                className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
              />
            </div>
          </div>

          {!isEditMode && (
             <label className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="checkbox"
                  className="w-4 h-4 text-[#ec5b13] rounded border-gray-300 focus:ring-[#ec5b13]"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                />
                <div>
                   <span className="block text-sm font-bold text-slate-900">Langsung Aktifkan?</span>
                   <span className="block text-xs text-slate-500">Akan menonaktifkan tahun ajaran aktif saat ini.</span>
                </div>
             </label>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={closeModal}
              className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-bold hover:bg-slate-50 transition-all text-sm"
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-[#ec5b13] text-white px-4 py-2.5 rounded-lg font-bold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20 flex items-center justify-center gap-2 text-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  Simpan
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
