"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useDebounce } from "use-debounce";
import {
  Loader2, X, Plus, Pencil, Trash, Search, BookOpen, Check,
  ChevronRight, ChevronLeft, LayoutList, FileText
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// --- Types ---
interface Subject {
  id: string;
  code: string;
  name: string;
  description?: string;
  _count?: {
    teachers: number;
  };
}

interface SubjectFormData {
  code: string;
  name: string;
  description: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface ApiResponse<T> {
  data: T;
  meta: PaginationMeta;
}

// --- Components ---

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

// --- Main Page ---

export default function SubjectsPage() {
  // State
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<SubjectFormData>({
    code: "",
    name: "",
    description: ""
  });

  // Data Fetching
  const query = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
    ...(debouncedSearch && { search: debouncedSearch })
  }).toString();

  const { data, isLoading, error } = useSWR<ApiResponse<Subject[]>>(
    `${API}/subjects?${query}`,
    fetcher
  );

  const subjects = data?.data || [];
  const meta = data?.meta || { total: 0, page: 1, limit: 10, totalPages: 1 };

  // Handlers
  const openCreateModal = () => {
    setFormData({ code: "", name: "", description: "" });
    setIsEditMode(false);
    setIsModalOpen(true);
  };

  const openEditModal = (subject: Subject) => {
    setFormData({
      code: subject.code,
      name: subject.name,
      description: subject.description || ""
    });
    setEditingId(subject.id);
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
      const url = isEditMode ? `${API}/subjects/${editingId}` : `${API}/subjects`;
      const method = isEditMode ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (!res.ok) throw new Error(await res.text());

      mutate(`${API}/subjects?${query}`);
      closeModal();
      toast.success(isEditMode ? "Mata pelajaran berhasil diupdate" : "Mata pelajaran berhasil dibuat");
    } catch (err: any) {
      toast.error(`Gagal ${isEditMode ? "mengupdate" : "membuat"} mata pelajaran: ` + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus mata pelajaran ${name}?`)) return;

    try {
      const res = await fetch(`${API}/subjects/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await res.text());

      mutate(`${API}/subjects?${query}`);
      toast.success("Mata pelajaran berhasil dihapus");
    } catch (err: any) {
      toast.error("Gagal menghapus mata pelajaran: " + err.message);
    }
  };

  if (error) console.error("Error loading subjects:", error);

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      {/* Header */}
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <BookOpen className="text-white w-6 h-6" />
          </div>
          <div>
            <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
              <ol className="flex items-center space-x-1">
                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Manajemen Akademik</a></li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-medium text-[#ec5b13]">Mata Pelajaran</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Manajemen Mata Pelajaran</h1>
          </div>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
        >
          <Plus className="w-5 h-5" />
          <span>Tambah Mapel</span>
        </button>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Mapel</p>
            <p className="text-2xl font-bold text-slate-900">{meta.total || 0}</p>
          </div>
           {/* Placeholder stats */}
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Mapel Wajib</p>
            <p className="text-2xl font-bold text-[#ec5b13]">-</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Mapel Pilihan</p>
            <p className="text-2xl font-bold text-slate-900">-</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-4 shadow-sm">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400"
              placeholder="Cari mapel (kode atau nama)..."
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
              <p className="text-sm text-slate-500">Memuat data mapel...</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider w-24">Kode</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Nama Mapel</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Deskripsi</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-center">Guru</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ec5b13]/5">
                  {subjects.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <BookOpen className="w-12 h-12 text-slate-300" />
                          <p>Belum ada data mata pelajaran.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    subjects.map((subject) => (
                      <tr key={subject.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                        <td className="px-6 py-4">
                          <span className="inline-block px-2 py-1 rounded bg-slate-100 text-slate-700 text-xs font-bold border border-slate-200 min-w-[60px] text-center">
                            {subject.code}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <p className="font-bold text-slate-900">{subject.name}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-500 truncate max-w-xs">
                             {subject.description || "-"}
                          </p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex items-center justify-center h-6 min-w-[1.5rem] px-1.5 rounded-full bg-blue-50 text-blue-700 text-xs font-bold border border-blue-100">
                            {subject._count?.teachers || 0}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => openEditModal(subject)}
                              className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all"
                              title="Edit"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(subject.id, subject.name)}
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
                Menampilkan <span className="font-bold text-slate-900">{(page - 1) * limit + 1}</span> hingga <span className="font-bold text-slate-900">{Math.min(page * limit, meta.total)}</span> dari <span className="font-bold text-slate-900">{meta.total}</span> mapel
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
        </div>
      </main>

      {/* Modal Form */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={isEditMode ? "Edit Mata Pelajaran" : "Tambah Mata Pelajaran Baru"}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kode Mata Pelajaran</label>
            <div className="relative">
              <LayoutList className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                required
                type="text"
                disabled={isEditMode}
                className={cn(
                  "w-full pl-10 pr-4 py-2.5 border rounded-lg outline-none text-sm transition-all font-mono",
                  isEditMode
                    ? "bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed"
                    : "bg-[#f8f6f6] border-[#ec5b13]/10 focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13]"
                )}
                placeholder="e.g. MAT-10"
                value={formData.code}
                onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
              />
            </div>
            {!isEditMode && <p className="text-[10px] text-slate-400 mt-1 ml-1">Gunakan kode unik, misal: BINDO-10, FIS-11</p>}
            {isEditMode && <p className="text-xs text-slate-400 mt-1">Kode tidak dapat diubah</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Mata Pelajaran</label>
            <div className="relative">
              <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input
                required
                type="text"
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                placeholder="e.g. Matematika Wajib"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Deskripsi</label>
            <div className="relative">
              <FileText className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
              <textarea
                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all min-h-[100px] resize-none"
                placeholder="Deskripsi singkat tentang mata pelajaran ini..."
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
            <button
              type="button"
              onClick={closeModal}
              className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
              disabled={isSubmitting}
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Memproses...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  {isEditMode ? "Simpan Perubahan" : "Simpan Mapel"}
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
