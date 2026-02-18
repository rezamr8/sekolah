"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { useDebounce } from "use-debounce";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { 
  Loader2, X, ChevronLeft, ChevronRight, Users, FolderKanban,
  UserMinus, Search, CalendarDays
} from "lucide-react";

export default function ClassRoomDetailPage({ params }: { params: { id: string } }) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);

  const { data: classData, isLoading: classLoading } = useSWR(
    `http://localhost:3000/class-rooms/${params.id}`,
    fetcher
  );

  if (classLoading) {
      return (
          <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 flex items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
          </div>
      );
  }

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
          <button 
            onClick={() => window.history.back()}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <FolderKanban className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">{classData?.name}</h1>
            <p className="text-sm text-slate-500">{getLevelLabel(classData?.level)} - {classData?.academicYear?.name}</p>
          </div>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <div className="flex items-center gap-3">
              <Users className="text-[#ec5b13] w-8 h-8" />
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Siswa</p>
                <p className="text-2xl font-bold text-slate-900">{classData?.students?.length || 0}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <div className="flex items-center gap-3">
              <CalendarDays className="text-[#ec5b13] w-8 h-8" />
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tahun Ajaran</p>
                <p className="text-sm font-bold text-slate-900">{classData?.academicYear?.name}</p>
              </div>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <div className="flex items-center gap-3">
              <FolderKanban className="text-[#ec5b13] w-8 h-8" />
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Tingkat</p>
                <p className="text-sm font-bold text-slate-900">{getLevelLabel(classData?.level)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-4 shadow-sm">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input 
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400" 
                placeholder="Cari nama siswa..."
              />
            </div>
        </div>

        {/* Students Table */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {classLoading ? (
             <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                <p className="text-sm text-slate-500">Memuat siswa...</p>
             </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Nama Siswa</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Email</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">NISN</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ec5b13]/5">
                  {classData?.students?.filter((s: any) => 
                    s.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                    s.user.email.toLowerCase().includes(debouncedSearch.toLowerCase())
                  ).length === 0 ? (
                      <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-slate-500">
                              <div className="flex flex-col items-center justify-center gap-2">
                                  <Users className="w-12 h-12 text-slate-300" />
                                  <p>Tidak ada siswa ditemukan</p>
                              </div>
                          </td>
                      </tr>
                  ) : (
                    classData?.students?.filter((s: any) => 
                      s.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
                      s.user.email.toLowerCase().includes(debouncedSearch.toLowerCase())
                    ).map((student: any) => (
                      <tr key={student.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 text-slate-500 font-bold border border-slate-200">
                               {student.fullName.charAt(0).toUpperCase()}
                            </div>
                            <p className="font-bold text-slate-900">{student.fullName}</p>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-slate-500">{student.user.email}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm font-mono text-slate-600">{student.nisn || '-'}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                            <button 
                                onClick={async () => {
                                    if (!confirm(`Apakah Anda yakin ingin menghapus ${student.fullName} dari kelas ini?`)) return;
                                    try {
                                        const res = await fetch(`http://localhost:3000/class-rooms/${params.id}/students/${student.id}`, {
                                            method: "DELETE"
                                        });
                                        if (!res.ok) throw new Error(await res.text());
                                        mutate(`http://localhost:3000/class-rooms/${params.id}`);
                                        toast.success("Siswa berhasil dihapus dari kelas");
                                    } catch (err: any) {
                                        toast.error("Gagal menghapus siswa: " + err.message);
                                    }
                                }}
                                className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-all" 
                                title="Hapus dari Kelas"
                            >
                              <UserMinus className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
