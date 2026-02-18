"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { useDebounce } from "use-debounce";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { 
  Loader2, X, ChevronRight, GraduationCap, Plus, 
  Pencil, Trash, ChevronLeft, Search, User, 
  MapPin, UserPlus, Mail, Phone, BookOpen, Briefcase
} from "lucide-react";

const API = "http://localhost:3000";

function Modal({ isOpen, onClose, title, children, wide }: any) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 backdrop-blur-sm font-display">
            <div className={cn(
                "bg-white rounded-xl shadow-2xl w-full overflow-hidden animate-in zoom-in-95 duration-200 border border-[#ec5b13]/10 max-h-[90vh] flex flex-col",
                wide ? "max-w-2xl" : "max-w-lg"
            )}>
                <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-[#f8f6f6] flex-shrink-0">
                    <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
                    <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 overflow-y-auto">
                    {children}
                </div>
            </div>
        </div>
    );
}

const defaultFormData = {
  userId: "",
  fullName: "",
  nip: "",
  gender: "MALE" as "MALE" | "FEMALE",
  phone: "",
  address: "",
  subjectIds: [] as string[]
};

const defaultUserFormData = {
  email: "",
  password: "",
  name: "",
};

export default function TeachersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Teacher form
  const [formData, setFormData] = useState({ ...defaultFormData });
  
  // New User Creation Mode
  const [createUserMode, setCreateUserMode] = useState<"select" | "create">("select");
  const [userFormData, setUserFormData] = useState({ ...defaultUserFormData });

  // --- SWR Queries ---
  const teacherListKey = `${API}/teacher-profiles?page=${page}&limit=${limit}&search=${encodeURIComponent(debouncedSearch)}`;
  const { data, isLoading, error } = useSWR(teacherListKey, fetcher);
  
  const { data: users } = useSWR(`${API}/users?role=TEACHER`, fetcher);
  const { data: subjects } = useSWR(`${API}/subjects`, fetcher);

  if (error) console.error("Gagal memuat data guru:", error);

  const teachers = data?.data || [];
  const meta = data?.meta || { total: 0, totalPages: 1 };

  const teacherUsersWithoutProfile = users?.data?.filter((u: any) => 
    !teachers.some((t: any) => t.userId === u.id)
  ) || [];

  // --- Handlers ---

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      
      // Validate user selection/creation on create
      if (!isEditMode) {
          if (createUserMode === "select" && !formData.userId) {
              toast.error("Wajib memilih user untuk guru baru");
              return;
          }
          if (createUserMode === "create") {
              if (!userFormData.email || !userFormData.password || !userFormData.name) {
                  toast.error("Data user wajib diisi (Email, Password, Username)");
                  return;
              }
          }
      }

      setIsSubmitting(true);
      try {
          let targetUserId = formData.userId;

          // If creating new user first
          if (!isEditMode && createUserMode === "create") {
              const userRes = await fetch(`${API}/users`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                      ...userFormData,
                      role: "TEACHER"
                  })
              });
              
              if (!userRes.ok) {
                  const errBody = await userRes.json().catch(() => null);
                  throw new Error(errBody?.error || await userRes.text());
              }
              const userResult = await userRes.json();
              targetUserId = userResult.id; // API returns the created user object
          }

          const url = isEditMode ? `${API}/teacher-profiles/${editingId}` : `${API}/teacher-profiles`;
          const method = isEditMode ? "PUT" : "POST";
          
          const bodyData: any = {
            fullName: formData.fullName,
            nip: formData.nip || undefined,
            gender: formData.gender,
            phone: formData.phone || undefined,
            address: formData.address || undefined,
            subjectIds: formData.subjectIds
          };

          if (!isEditMode) {
              bodyData.userId = targetUserId;
          }
          
          const res = await fetch(url, {
              method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(bodyData)
          });
          
          if (!res.ok) throw new Error(await res.text());
          
          mutate(teacherListKey);
          mutate(`${API}/users?role=TEACHER`);
          
          closeModal();
          toast.success(isEditMode ? "Profil guru berhasil diupdate" : "Profil guru berhasil dibuat");
      } catch (err: any) {
          toast.error(`Error ${isEditMode ? "mengupdate" : "membuat"} profil guru: ` + err.message);
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleDelete = async (id: string, name: string) => {
      if (!confirm(`Apakah Anda yakin ingin menghapus profil ${name}?`)) return;
      try {
          const res = await fetch(`${API}/teacher-profiles/${id}`, { method: "DELETE" });
          if (!res.ok) throw new Error(await res.text());
          
          mutate(teacherListKey);
          toast.success("Profil guru berhasil dihapus");
      } catch (err: any) {
          toast.error("Gagal menghapus profil: " + err.message);
      }
  };

  const openEditModal = (teacher: any) => {
      setFormData({
        userId: teacher.userId,
        fullName: teacher.fullName,
        nip: teacher.nip || "",
        gender: teacher.gender,
        phone: teacher.phone || "",
        address: teacher.address || "",
        subjectIds: teacher.subjects?.map((s: any) => s.id) || []
      });
      setEditingId(teacher.id);
      setIsEditMode(true);
      setCreateUserMode("select");
      setIsCreateModalOpen(true);
  };

  const openCreateModal = () => {
      setFormData({ ...defaultFormData });
      setUserFormData({ ...defaultUserFormData });
      setCreateUserMode("select");
      setIsEditMode(false);
      setIsCreateModalOpen(true);
  };

  const closeModal = () => {
      setIsCreateModalOpen(false);
      setIsEditMode(false);
      setEditingId(null);
      setFormData({ ...defaultFormData });
      setUserFormData({ ...defaultUserFormData });
      setCreateUserMode("select");
  };

  const toggleSubject = (subjectId: string) => {
      setFormData(prev => ({
          ...prev,
          subjectIds: prev.subjectIds.includes(subjectId)
              ? prev.subjectIds.filter(id => id !== subjectId)
              : [...prev.subjectIds, subjectId]
      }));
  };

  // --- Render ---

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <Briefcase className="text-white w-6 h-6" />
          </div>
          <div>
            <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
              <ol className="flex items-center space-x-1">
                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Manajemen Akademik</a></li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-medium text-[#ec5b13]">Profil Guru</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Manajemen Guru</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Guru</span>
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Guru</p>
            <p className="text-2xl font-bold text-slate-900">{meta.total || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Laki-laki</p>
            <p className="text-2xl font-bold text-[#ec5b13]">{teachers.filter((t: any) => t.gender === 'MALE').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Perempuan</p>
            <p className="text-2xl font-bold text-slate-900">{teachers.filter((t: any) => t.gender === 'FEMALE').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Belum Punya Profil</p>
            <p className="text-2xl font-bold text-amber-500">{teacherUsersWithoutProfile.length}</p>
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
                placeholder="Cari nama, NIP, email..."
              />
            </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                <p className="text-sm text-slate-500">Memuat data guru...</p>
             </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Guru</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">NIP</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Email</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Mapel</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-[#ec5b13]/5">
                   {teachers.length === 0 ? (
                       <tr>
                           <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                               <div className="flex flex-col items-center justify-center gap-2">
                                   <Briefcase className="w-12 h-12 text-slate-300" />
                                   <p>Belum ada data guru.</p>
                               </div>
                           </td>
                       </tr>
                   ) : (
                     teachers.map((teacher: any) => (
                       <tr key={teacher.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                         <td className="px-6 py-4">
                           <div className="flex items-center gap-3">
                             <div className={cn(
                                   "h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 font-bold border",
                                   teacher.gender === 'FEMALE' 
                                     ? "bg-pink-50 text-pink-600 border-pink-200" 
                                     : "bg-blue-50 text-blue-600 border-blue-200"
                                 )}>
                                    {teacher.fullName.charAt(0).toUpperCase()}
                             </div>
                             <div>
                               <p className="font-bold text-slate-900 leading-tight">{teacher.fullName}</p>
                               <p className="text-xs text-slate-500 capitalize">{teacher.gender === 'MALE' ? 'Laki-laki' : 'Perempuan'}</p>
                             </div>
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           <p className="text-sm font-medium text-slate-600">{teacher.nip || '-'}</p>
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex items-center gap-2">
                             <Mail className="w-4 h-4 text-slate-400" />
                             <p className="text-sm text-slate-600">{teacher.user?.email || '-'}</p>
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex flex-wrap gap-1">
                             {teacher.subjects && teacher.subjects.length > 0 ? (
                               teacher.subjects.map((s: any) => (
                                 <span key={s.id} className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-200">
                                   {s.code}
                                 </span>
                               ))
                             ) : (
                               <span className="text-xs text-slate-400">Belum ada mapel</span>
                             )}
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                             <button 
                                 onClick={() => openEditModal(teacher)}
                                 className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all" 
                                 title="Edit Profil"
                             >
                               <Pencil className="w-4 h-4" />
                             </button>
                             <button 
                                 onClick={() => handleDelete(teacher.id, teacher.fullName)}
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
                  Menampilkan <span className="font-bold text-slate-900">{Math.min((page - 1) * limit + 1, meta.total)}</span> hingga <span className="font-bold text-slate-900">{Math.min(page * limit, meta.total)}</span> dari <span className="font-bold text-slate-900">{meta.total}</span> guru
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

        {/* ========= CREATE / EDIT TEACHER MODAL ========= */}
        <Modal isOpen={isCreateModalOpen} onClose={closeModal} title={isEditMode ? "Edit Profil Guru" : "Tambah Profil Guru Baru"} wide={true}>
            <form onSubmit={handleSubmit} className="space-y-5">
                {/* User Selection Section */}
                {!isEditMode && (
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                        <div className="flex items-center gap-2 mb-4">
                            <User className="w-5 h-5 text-[#ec5b13]" />
                            <h4 className="text-sm font-bold text-slate-900">Akun Pengguna</h4>
                        </div>
                        
                        <div className="flex gap-2 mb-4">
                            <button
                                type="button"
                                onClick={() => setCreateUserMode("select")}
                                className={cn(
                                    "flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                    createUserMode === "select"
                                        ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
                                )}
                            >
                                Pilih User Yang Ada
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreateUserMode("create")}
                                className={cn(
                                    "flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                    createUserMode === "create"
                                        ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
                                )}
                            >
                                Buat User Baru
                            </button>
                        </div>

                        {createUserMode === "select" ? (
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih User (Role: TEACHER) *</label>
                                <select 
                                    required={createUserMode === "select"}
                                    className="w-full px-4 py-2.5 bg-white border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                                    value={formData.userId}
                                    onChange={e => setFormData({...formData, userId: e.target.value})}
                                >
                                    <option value="">Pilih User</option>
                                    {teacherUsersWithoutProfile.map((u: any) => (
                                        <option key={u.id} value={u.id}>
                                            {u.name} ({u.email})
                                        </option>
                                    ))}
                                </select>
                                {teacherUsersWithoutProfile.length === 0 && (
                                    <p className="text-xs text-slate-400 mt-1">Semua user dengan role TEACHER sudah memiliki profil</p>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Username *</label>
                                        <input 
                                            required={createUserMode === "create"}
                                            type="text" 
                                            className="w-full px-4 py-2.5 bg-white border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                            placeholder="e.g. guru_matematika"
                                            value={userFormData.name}
                                            onChange={e => setUserFormData({...userFormData, name: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email *</label>
                                        <input 
                                            required={createUserMode === "create"}
                                            type="email" 
                                            className="w-full px-4 py-2.5 bg-white border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                            placeholder="e.g. guru@sekolah.id"
                                            value={userFormData.email}
                                            onChange={e => setUserFormData({...userFormData, email: e.target.value})}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password *</label>
                                    <input 
                                        required={createUserMode === "create"}
                                        type="password" 
                                        className="w-full px-4 py-2.5 bg-white border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                        placeholder="Min. 6 karakter"
                                        value={userFormData.password}
                                        onChange={e => setUserFormData({...userFormData, password: e.target.value})}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                 <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap *</label>
                     <div className="relative">
                         <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                         <input 
                             required 
                             type="text" 
                             className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                             placeholder="e.g. Budi Santoso, S.Pd."
                             value={formData.fullName}
                             onChange={e => setFormData({...formData, fullName: e.target.value})}
                         />
                     </div>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">NIP</label>
                        <div className="relative">
                            <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input 
                                type="text" 
                                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                placeholder="e.g. 198001012005011001"
                                value={formData.nip}
                                onChange={e => setFormData({...formData, nip: e.target.value})}
                            />
                        </div>
                    </div>
                     <div>
                         <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Kelamin *</label>
                         <select 
                             required
                             className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                             value={formData.gender}
                             onChange={e => setFormData({...formData, gender: e.target.value as "MALE" | "FEMALE"})}
                         >
                             <option value="MALE">Laki-laki</option>
                             <option value="FEMALE">Perempuan</option>
                         </select>
                     </div>
                 </div>

                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nomor Telepon</label>
                    <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                        <input 
                            type="text" 
                            className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                            placeholder="e.g. 081234567890"
                            value={formData.phone}
                            onChange={e => setFormData({...formData, phone: e.target.value})}
                        />
                    </div>
                </div>

                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat</label>
                    <div className="relative">
                        <MapPin className="absolute left-3 top-2 text-slate-400 w-5 h-5" />
                        <textarea 
                            className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all min-h-[80px]"
                            placeholder="Alamat lengkap guru"
                            value={formData.address}
                            onChange={e => setFormData({...formData, address: e.target.value})}
                        />
                     </div>
                 </div>

                 {/* Subject Selection */}
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Mata Pelajaran (Spesialisasi)</label>
                    <div className="bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg p-3 max-h-[150px] overflow-y-auto">
                        {subjects?.data?.length === 0 ? (
                            <p className="text-sm text-slate-400 italic">Belum ada data mata pelajaran</p>
                        ) : (
                            <div className="grid grid-cols-2 gap-2">
                                {subjects?.data?.map((subject: any) => (
                                    <label key={subject.id} className="flex items-center gap-2 p-2 hover:bg-slate-100 rounded cursor-pointer transition-colors">
                                        <input 
                                            type="checkbox"
                                            checked={formData.subjectIds.includes(subject.id)}
                                            onChange={() => toggleSubject(subject.id)}
                                            className="rounded border-slate-300 text-[#ec5b13] focus:ring-[#ec5b13]"
                                        />
                                        <div>
                                            <p className="text-sm font-medium text-slate-700 leading-none">{subject.name}</p>
                                            <p className="text-[10px] text-slate-400 mt-0.5">{subject.code}</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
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
                      {isEditMode ? "Update" : "Simpan Profil Guru"}
                  </button>
              </div>
            </form>
        </Modal>
    </div>
  );
}
