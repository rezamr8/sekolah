"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { toast } from "sonner";
import { Loader2, ClipboardList, Plus, Pencil, Trash, X } from "lucide-react";

const API = "http://localhost:3000";

function Modal({ isOpen, onClose, title, children }: any) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-lg">{title}</h3>
          <button onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function TaskAssignmentsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subjectId: "",
    classId: "",
    dueDate: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, isLoading } = useSWR(`${API}/task-assignments?limit=100`, fetcher);
  const { data: subjectsData } = useSWR(`${API}/subjects?limit=100`, fetcher);
  const { data: classesData } = useSWR(`${API}/class-rooms?limit=100`, fetcher);

  const assignments = data?.data || [];
  const subjects = subjectsData?.data || [];
  const classes = classesData?.data || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const url = editingId ? `${API}/task-assignments/${editingId}` : `${API}/task-assignments`;
      await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      mutate(`${API}/task-assignments?limit=100`);
      setIsModalOpen(false);
      toast.success("Berhasil");
    } catch {
      toast.error("Gagal");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus tugas?")) return;
    try {
      await fetch(`${API}/task-assignments/${id}`, { method: "DELETE" });
      mutate(`${API}/task-assignments?limit=100`);
      toast.success("Berhasil dihapus");
    } catch {
      toast.error("Gagal menghapus");
    }
  };

  const openEdit = (assignment: any) => {
    setEditingId(assignment.id);
    setFormData({
      title: assignment.title,
      description: assignment.description || "",
      subjectId: assignment.subjectId || "",
      classId: assignment.classId || "",
      dueDate: assignment.dueDate ? assignment.dueDate.split("T")[0] : ""
    });
    setIsModalOpen(true);
  };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ title: "", description: "", subjectId: "", classId: "", dueDate: "" });
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display -m-6 lg:-m-8">
      <nav className="bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg">
            <ClipboardList className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold">Tugas & Penugasan</h1>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold">
          <Plus className="w-5 h-5" /> Tambah
        </button>
      </nav>

      <main className="p-6">
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden">
          {isLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
            </div>
          ) : assignments.length === 0 ? (
            <div className="text-center p-12 text-slate-400">Belum ada tugas</div>
          ) : (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                  <th className="px-6 py-4 font-semibold text-xs text-slate-500">Judul</th>
                  <th className="px-6 py-4 font-semibold text-xs text-slate-500">Mata Pelajaran</th>
                  <th className="px-6 py-4 font-semibold text-xs text-slate-500">Kelas</th>
                  <th className="px-6 py-4 font-semibold text-xs text-slate-500">Tenggat</th>
                  <th className="px-6 py-4 font-semibold text-xs text-slate-500 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ec5b13]/5">
                {assignments.map((a: any) => (
                  <tr key={a.id} className="hover:bg-[#ec5b13]/5">
                    <td className="px-6 py-4">
                      <div className="font-medium">{a.title}</div>
                      {a.description && <div className="text-sm text-slate-400 line-clamp-1">{a.description}</div>}
                    </td>
                    <td className="px-6 py-4">{a.subject?.name || "-"}</td>
                    <td className="px-6 py-4">{a.class?.name || "-"}</td>
                    <td className="px-6 py-4">
                      {a.dueDate ? new Date(a.dueDate).toLocaleDateString("id-ID") : "-"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(a)} className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(a.id)} className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10">
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Edit Tugas" : "Tambah Tugas"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">Judul</label>
            <input required type="text" className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">Deskripsi</label>
            <textarea className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg" rows={3} value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">Mata Pelajaran</label>
            <select required className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg" value={formData.subjectId} onChange={e => setFormData({...formData, subjectId: e.target.value})}>
              <option value="">Pilih Mata Pelajaran</option>
              {subjects.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">Kelas</label>
            <select required className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg" value={formData.classId} onChange={e => setFormData({...formData, classId: e.target.value})}>
              <option value="">Pilih Kelas</option>
              {classes.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">Tenggat</label>
            <input type="date" className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg">Batal</button>
            <button type="submit" disabled={isSubmitting} className="px-4 py-2 text-sm font-bold text-white bg-[#ec5b13] rounded-lg disabled:opacity-50">
              {isSubmitting ? "..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
