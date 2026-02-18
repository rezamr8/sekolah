"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { useDebounce } from "use-debounce";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner"; 
import { 
  Loader2, X, School, ChevronRight, UserPlus, Bell, 
  Search, Filter, Download, Pencil, Key, UserX, Trash, 
  ChevronLeft, GraduationCap, Shield, User, Users,
  Phone, MapPin, Calendar, Mail
} from "lucide-react";

const API = "http://localhost:3000";

function Modal({ isOpen, onClose, title, children, wide }: any) {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 backdrop-blur-sm font-display">
            <div className={cn(
                "bg-white rounded-xl shadow-2xl w-full overflow-hidden animate-in zoom-in-95 duration-200 border border-[#ec5b13]/10 max-h-[90vh] flex flex-col",
                wide ? "max-w-2xl" : "max-w-md"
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

const inputClass = "w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all";
const inputIconClass = "w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all";
const labelClass = "block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2";
const selectClass = "w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer";

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // User fields
  const [formData, setFormData] = useState({ name: "", email: "", role: "STUDENT", password: "" });

  // Profile fields (shared across roles)
  const [profileData, setProfileData] = useState({
    fullName: "", gender: "MALE" as "MALE" | "FEMALE",
    // Student
    nisn: "", birthPlace: "", birthDate: "", address: "", religion: "",
    // Teacher
    nip: "", phone: "",
    // Parent
    occupation: "",
  });

  // Parent data for STUDENT role
  const [parentMode, setParentMode] = useState<"existing" | "create">("create");
  const [existingParentId, setExistingParentId] = useState("");
  const [newParent, setNewParent] = useState({
    name: "", email: "", password: "", fullName: "", gender: "MALE" as "MALE" | "FEMALE",
    phone: "", occupation: "", address: ""
  });

  const listKey = `${API}/users?q=${debouncedSearch}&role=${roleFilter === 'ALL' ? '' : roleFilter}&page=${page}&limit=${limit}`;

  const { data, isLoading, error } = useSWR(listKey, fetcher);
  const { data: parentProfiles } = useSWR(`${API}/parent-profiles?limit=100`, fetcher);

  if (error) console.error("Failed to fetch users:", error);

  const users = data?.data || [];
  const meta = data?.meta || { total: 0, totalPages: 1 };

  const resetForm = () => {
    setFormData({ name: "", email: "", role: "STUDENT", password: "" });
    setProfileData({
      fullName: "", gender: "MALE", nisn: "", birthPlace: "", birthDate: "",
      address: "", religion: "", nip: "", phone: "", occupation: ""
    });
    setParentMode("create");
    setExistingParentId("");
    setNewParent({ name: "", email: "", password: "", fullName: "", gender: "MALE", phone: "", occupation: "", address: "" });
  };

  const handleCreate = async (e: React.FormEvent) => {
      e.preventDefault();

      if (!isEditMode) {
          const role = formData.role;
          // Validate profile required for non-ADMIN
          if (role !== 'ADMIN' && !profileData.fullName) {
              toast.error("Nama lengkap profil wajib diisi");
              return;
          }
          // Validate parent for STUDENT
          if (role === 'STUDENT') {
              if (parentMode === 'existing' && !existingParentId) {
                  toast.error("Wajib memilih orang tua untuk siswa");
                  return;
              }
              if (parentMode === 'create') {
                  if (!newParent.name || !newParent.email || !newParent.password) {
                      toast.error("Data akun orang tua wajib diisi (Nama, Email, Password)");
                      return;
                  }
                  if (!newParent.fullName || !newParent.phone) {
                      toast.error("Nama lengkap dan No. HP orang tua wajib diisi");
                      return;
                  }
              }
          }
          // Validate phone for PARENT role
          if (role === 'PARENT' && !profileData.phone) {
              toast.error("No. HP wajib diisi untuk orang tua");
              return;
          }
      }

      setIsSubmitting(true);
      try {
          if (isEditMode) {
              const res = await fetch(`${API}/users/${editingUserId}`, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name: formData.name, role: formData.role })
              });
              if (!res.ok) {
                  const errBody = await res.json().catch(() => null);
                  throw new Error(errBody?.error || `HTTP ${res.status}`);
              }
          } else {
              const role = formData.role;
              let profile: any = undefined;
              let parent: any = undefined;

              if (role === 'STUDENT') {
                  profile = {
                      fullName: profileData.fullName, gender: profileData.gender,
                      nisn: profileData.nisn || undefined, birthPlace: profileData.birthPlace || undefined,
                      birthDate: profileData.birthDate || undefined, address: profileData.address || undefined,
                      religion: profileData.religion || undefined,
                  };
                  if (parentMode === 'existing') {
                      parent = { mode: 'existing', existingParentId };
                  } else {
                      parent = {
                          mode: 'create',
                          newParent: {
                              name: newParent.name, email: newParent.email, password: newParent.password,
                              fullName: newParent.fullName, gender: newParent.gender,
                              phone: newParent.phone, occupation: newParent.occupation || undefined,
                              address: newParent.address || undefined,
                          }
                      };
                  }
              } else if (role === 'TEACHER') {
                  profile = {
                      fullName: profileData.fullName, gender: profileData.gender,
                      nip: profileData.nip || undefined, phone: profileData.phone || undefined,
                  };
              } else if (role === 'PARENT') {
                  profile = {
                      fullName: profileData.fullName, gender: profileData.gender,
                      phone: profileData.phone, occupation: profileData.occupation || undefined,
                      address: profileData.address || undefined,
                  };
              } else if (role === 'STAFF') {
                  profile = {
                      fullName: profileData.fullName, gender: profileData.gender,
                      phone: profileData.phone || undefined,
                  };
              }

              const res = await fetch(`${API}/users`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ ...formData, profile, parent })
              });
              if (!res.ok) {
                  const errBody = await res.json().catch(() => null);
                  throw new Error(errBody?.error || `HTTP ${res.status}`);
              }
          }
          
          mutate(listKey);
          mutate(`${API}/parent-profiles?limit=100`);
          closeModal();
          toast.success(isEditMode ? "User berhasil diupdate" : "User berhasil dibuat");
      } catch (err: any) {
          toast.error(`Error: ` + err.message);
      } finally {
          setIsSubmitting(false);
      }
  };

  const openEditModal = (user: any) => {
      setFormData({ name: user.name, email: user.email, role: user.role, password: "" });
      setEditingUserId(user.id);
      setIsEditMode(true);
      setIsCreateModalOpen(true);
  };

  const closeModal = () => {
      setIsCreateModalOpen(false);
      setIsEditMode(false);
      setEditingUserId(null);
      resetForm();
  };

  const handleDelete = async (id: string) => {
      if (!confirm("Apakah Anda yakin ingin menghapus user ini?")) return;
      try {
          const res = await fetch(`${API}/users/${id}`, { method: "DELETE" });
          if (!res.ok) {
              const errBody = await res.json().catch(() => null);
              throw new Error(errBody?.error || `HTTP ${res.status}`);
          }
          mutate(listKey);
          toast.success("User berhasil dihapus");
      } catch (err: any) {
          toast.error("Gagal menghapus user: " + err.message);
      }
  };

  const role = formData.role;

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <School className="text-white w-6 h-6" />
          </div>
          <div>
            <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
              <ol className="flex items-center space-x-1">
                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Admin Dashboard</a></li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-medium text-[#ec5b13]">Manajemen User</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Direktori User</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => { resetForm(); setIsEditMode(false); setIsCreateModalOpen(true); }}
            className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
          >
            <UserPlus className="w-5 h-5" />
            <span>Tambah User</span>
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total User</p>
            <p className="text-2xl font-bold text-slate-900">{meta.total || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Siswa</p>
            <p className="text-2xl font-bold text-[#ec5b13]">{users.filter((u: any) => u.role === 'STUDENT').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Guru</p>
            <p className="text-2xl font-bold text-purple-600">{users.filter((u: any) => u.role === 'TEACHER').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Orang Tua</p>
            <p className="text-2xl font-bold text-amber-600">{users.filter((u: any) => u.role === 'PARENT').length}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#ec5b13]/10 shadow-sm">
          <div className="flex flex-wrap items-center justify-between border-b border-[#ec5b13]/10 px-4">
            <div className="flex overflow-x-auto no-scrollbar">
              {['ALL', 'STUDENT', 'TEACHER', 'ADMIN', 'PARENT', 'STAFF'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setRoleFilter(tab); setPage(1); }}
                  className={cn(
                    "px-6 py-4 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap",
                    roleFilter === tab 
                      ? "border-[#ec5b13] text-[#ec5b13]" 
                      : "border-transparent text-slate-500 hover:text-[#ec5b13]"
                  )}
                >
                  {tab === 'ALL' ? 'Semua' : tab === 'STUDENT' ? 'Siswa' : tab === 'TEACHER' ? 'Guru' : tab === 'ADMIN' ? 'Admin' : tab === 'PARENT' ? 'Orang Tua' : 'Staff'}
                </button>
              ))}
            </div>
          </div>
          
          <div className="p-4">
            <div className="relative flex-1 min-w-[300px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
              <input 
                type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400" 
                placeholder="Cari nama, email..."
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                <p className="text-sm text-slate-500">Memuat data user...</p>
             </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">User</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Role</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-center">Tanggal Daftar</th>
                    <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ec5b13]/5">
                  {users.length === 0 ? (
                      <tr>
                          <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                              <div className="flex flex-col items-center justify-center gap-2">
                                  <UserX className="w-12 h-12 text-slate-300" />
                                  <p>Tidak ada user ditemukan.</p>
                              </div>
                          </td>
                      </tr>
                  ) : (
                    users.map((user: any) => (
                      <tr key={user.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0 text-slate-500 font-bold border border-slate-200">
                               {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-900 leading-tight">{user.name}</p>
                              <p className="text-xs text-slate-500">{user.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn(
                             "inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold uppercase border",
                             user.role === 'ADMIN' ? "bg-[#ec5b13]/10 text-[#ec5b13] border-[#ec5b13]/30" :
                             user.role === 'TEACHER' ? "bg-purple-100 text-purple-700 border-purple-200" :
                             user.role === 'STUDENT' ? "bg-blue-100 text-blue-700 border-blue-200" :
                             user.role === 'STAFF' ? "bg-slate-100 text-slate-700 border-slate-200" :
                             "bg-amber-100 text-amber-700 border-amber-200"
                          )}>
                            {user.role === 'STUDENT' ? 'SISWA' : user.role === 'TEACHER' ? 'GURU' : user.role === 'PARENT' ? 'ORANG TUA' : user.role}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-green-600">
                            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                            Aktif
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <p className="text-sm font-medium text-slate-600">
                             {new Date(user.createdAt).toLocaleDateString("id-ID", { day: 'numeric', month: 'short', year: 'numeric' })}
                          </p>
                        </td>
                         <td className="px-6 py-4">
                           <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                             <button 
                                 onClick={() => openEditModal(user)}
                                 className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all" 
                                 title="Edit"
                             >
                               <Pencil className="w-4 h-4" />
                             </button>
                             <button 
                                 onClick={() => handleDelete(user.id)}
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

            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#ec5b13]/10 bg-[#f8f6f6]">
              <div className="flex items-center gap-4">
                <p className="text-sm text-slate-500">
                  Menampilkan <span className="font-bold text-slate-900">{Math.min((page - 1) * limit + 1, meta.total)}</span> sampai <span className="font-bold text-slate-900">{Math.min(page * limit, meta.total)}</span> dari <span className="font-bold text-slate-900">{meta.total}</span> user
                </p>
                <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                    className="bg-transparent border-none text-xs font-bold text-[#ec5b13] focus:ring-0 cursor-pointer">
                  <option value="10">10 baris</option>
                  <option value="25">25 baris</option>
                  <option value="50">50 baris</option>
                </select>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                    className="p-2 rounded-lg text-slate-400 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13] disabled:opacity-30 transition-colors">
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center px-2 gap-1">
                  {Array.from({ length: Math.min(5, meta.totalPages) }, (_, i) => i + 1).map(p => (
                      <button key={p} onClick={() => setPage(p)}
                        className={cn("h-8 w-8 rounded-lg text-xs font-bold transition-all",
                            page === p ? "bg-[#ec5b13] text-white shadow-md shadow-[#ec5b13]/20" : "text-slate-500 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13]"
                        )}>{p}</button>
                  ))}
                </div>
                <button onClick={() => setPage(p => Math.min(meta.totalPages, p + 1))} disabled={page >= meta.totalPages}
                    className="p-2 rounded-lg text-slate-400 hover:bg-[#ec5b13]/10 hover:text-[#ec5b13] disabled:opacity-30 transition-colors">
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
            </>
          )}
        </div>
      </main>

      {/* ========= CREATE / EDIT MODAL ========= */}
      <Modal isOpen={isCreateModalOpen} onClose={closeModal} title={isEditMode ? "Edit User" : "Tambah User Baru"} wide={!isEditMode}>
          <form onSubmit={handleCreate} className="space-y-5">
              {/* === SECTION 1: Akun === */}
              <div className="flex items-center gap-2 mb-1">
                  <Shield className="w-4 h-4 text-[#ec5b13]" />
                  <h4 className="text-sm font-bold text-slate-900">Data Akun</h4>
              </div>

              <div className={!isEditMode ? "grid grid-cols-2 gap-4" : "space-y-4"}>
                  <div>
                      <label className={labelClass}>Nama *</label>
                      <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                          <input required type="text" className={inputIconClass} placeholder="e.g. Ahmad Budi"
                              value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                      </div>
                  </div>
                  <div>
                      <label className={labelClass}>Role *</label>
                      <div className="relative">
                          <Shield className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                          <select className={cn(inputIconClass, "appearance-none cursor-pointer")}
                              value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                              <option value="STUDENT">Siswa</option>
                              <option value="TEACHER">Guru</option>
                              <option value="PARENT">Orang Tua</option>
                              <option value="STAFF">Staff</option>
                              <option value="ADMIN">Administrator</option>
                          </select>
                      </div>
                  </div>
              </div>

              {!isEditMode && (
                  <div className="grid grid-cols-2 gap-4">
                      <div>
                          <label className={labelClass}>Email *</label>
                          <div className="relative">
                              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                              <input required type="email" className={inputIconClass} placeholder="user@sekolah.sch.id"
                                  value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
                          </div>
                      </div>
                      <div>
                          <label className={labelClass}>Password *</label>
                          <div className="relative">
                              <Key className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                              <input required type="password" className={inputIconClass} placeholder="Min. 8 karakter"
                                  value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} />
                          </div>
                      </div>
                  </div>
              )}
              {isEditMode && (
                  <div>
                      <label className={labelClass}>Email</label>
                      <input disabled type="email" className={cn(inputClass, "bg-slate-100 text-slate-500 cursor-not-allowed")} value={formData.email} />
                      <p className="text-xs text-slate-400 mt-1">Email tidak bisa diubah</p>
                  </div>
              )}

              {/* === SECTION 2: Profil (only on create, not for ADMIN) === */}
              {!isEditMode && role !== 'ADMIN' && (
                  <>
                  <div className="border-t border-slate-200 pt-5 mt-5">
                      <div className="flex items-center gap-2 mb-4">
                          <User className="w-4 h-4 text-[#ec5b13]" />
                          <h4 className="text-sm font-bold text-slate-900">
                              Data Profil {role === 'STUDENT' ? 'Siswa' : role === 'TEACHER' ? 'Guru' : role === 'PARENT' ? 'Orang Tua' : 'Staff'}
                          </h4>
                      </div>

                      <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className={labelClass}>Nama Lengkap *</label>
                                  <input required type="text" className={inputClass} placeholder="Nama lengkap"
                                      value={profileData.fullName} onChange={e => setProfileData({...profileData, fullName: e.target.value})} />
                              </div>
                              <div>
                                  <label className={labelClass}>Jenis Kelamin *</label>
                                  <select required className={selectClass} value={profileData.gender}
                                      onChange={e => setProfileData({...profileData, gender: e.target.value as "MALE" | "FEMALE"})}>
                                      <option value="MALE">Laki-laki</option>
                                      <option value="FEMALE">Perempuan</option>
                                  </select>
                              </div>
                          </div>

                          {/* Student-specific fields */}
                          {role === 'STUDENT' && (
                              <>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                      <label className={labelClass}>NISN</label>
                                      <input type="text" className={inputClass} placeholder="0012345678"
                                          value={profileData.nisn} onChange={e => setProfileData({...profileData, nisn: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>Agama</label>
                                      <input type="text" className={inputClass} placeholder="e.g. Islam"
                                          value={profileData.religion} onChange={e => setProfileData({...profileData, religion: e.target.value})} />
                                  </div>
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                      <label className={labelClass}>Tempat Lahir</label>
                                      <input type="text" className={inputClass} placeholder="e.g. Jakarta"
                                          value={profileData.birthPlace} onChange={e => setProfileData({...profileData, birthPlace: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>Tanggal Lahir</label>
                                      <input type="date" className={inputClass}
                                          value={profileData.birthDate} onChange={e => setProfileData({...profileData, birthDate: e.target.value})} />
                                  </div>
                              </div>
                              <div>
                                  <label className={labelClass}>Alamat</label>
                                  <textarea className={cn(inputClass, "min-h-[60px]")} placeholder="Alamat lengkap siswa"
                                      value={profileData.address} onChange={e => setProfileData({...profileData, address: e.target.value})} />
                              </div>
                              </>
                          )}

                          {/* Teacher-specific fields */}
                          {role === 'TEACHER' && (
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                      <label className={labelClass}>NIP</label>
                                      <input type="text" className={inputClass} placeholder="Nomor Induk Pegawai"
                                          value={profileData.nip} onChange={e => setProfileData({...profileData, nip: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>No. HP</label>
                                      <input type="tel" className={inputClass} placeholder="08xxxxxxxxxx"
                                          value={profileData.phone} onChange={e => setProfileData({...profileData, phone: e.target.value})} />
                                  </div>
                              </div>
                          )}

                          {/* Parent-specific fields */}
                          {role === 'PARENT' && (
                              <>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                      <label className={labelClass}>No. HP *</label>
                                      <input required type="tel" className={inputClass} placeholder="08xxxxxxxxxx"
                                          value={profileData.phone} onChange={e => setProfileData({...profileData, phone: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>Pekerjaan</label>
                                      <input type="text" className={inputClass} placeholder="Pekerjaan"
                                          value={profileData.occupation} onChange={e => setProfileData({...profileData, occupation: e.target.value})} />
                                  </div>
                              </div>
                              <div>
                                  <label className={labelClass}>Alamat</label>
                                  <textarea className={cn(inputClass, "min-h-[60px]")} placeholder="Alamat lengkap"
                                      value={profileData.address} onChange={e => setProfileData({...profileData, address: e.target.value})} />
                              </div>
                              </>
                          )}

                          {/* Staff-specific fields */}
                          {role === 'STAFF' && (
                              <div>
                                  <label className={labelClass}>No. HP</label>
                                  <input type="tel" className={inputClass} placeholder="08xxxxxxxxxx"
                                      value={profileData.phone} onChange={e => setProfileData({...profileData, phone: e.target.value})} />
                              </div>
                          )}
                      </div>
                  </div>
                  </>
              )}

              {/* === SECTION 3: Parent data (only for STUDENT on create) === */}
              {!isEditMode && role === 'STUDENT' && (
                  <div className="border-t border-slate-200 pt-5 mt-5">
                      <div className="flex items-center gap-2 mb-4">
                          <Users className="w-4 h-4 text-[#ec5b13]" />
                          <h4 className="text-sm font-bold text-slate-900">Data Orang Tua / Wali (Wajib)</h4>
                      </div>

                      <div className="flex gap-2 mb-4">
                          <button type="button" onClick={() => setParentMode("create")}
                              className={cn("flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                  parentMode === "create" ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20" : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30")}>
                              Buat Orang Tua Baru
                          </button>
                          <button type="button" onClick={() => setParentMode("existing")}
                              className={cn("flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                  parentMode === "existing" ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20" : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30")}>
                              Pilih Yang Sudah Ada
                          </button>
                      </div>

                      {parentMode === "existing" ? (
                          <div>
                              <label className={labelClass}>Pilih Orang Tua *</label>
                              <select className={selectClass} value={existingParentId} onChange={e => setExistingParentId(e.target.value)}>
                                  <option value="">-- Pilih Orang Tua --</option>
                                  {(parentProfiles?.data || []).map((pp: any) => (
                                      <option key={pp.id} value={pp.id}>
                                          {pp.fullName} {pp.phone ? `(${pp.phone})` : ''} - {pp.user?.email || ''}
                                      </option>
                                  ))}
                              </select>
                              {(parentProfiles?.data || []).length === 0 && (
                                  <p className="text-xs text-slate-400 mt-1">Belum ada data orang tua. Pilih &quot;Buat Orang Tua Baru&quot;.</p>
                              )}
                          </div>
                      ) : (
                          <div className="bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg p-4 space-y-3">
                              <p className="text-xs text-slate-500 mb-2">Akun dan profil orang tua akan otomatis dibuat dengan role PARENT</p>
                              
                              {/* Parent account */}
                              <div className="grid grid-cols-3 gap-3">
                                  <div>
                                      <label className={labelClass}>Nama Akun *</label>
                                      <input type="text" className={cn(inputClass, "!bg-white")} placeholder="Nama user"
                                          value={newParent.name} onChange={e => setNewParent({...newParent, name: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>Email *</label>
                                      <input type="email" className={cn(inputClass, "!bg-white")} placeholder="ortu@email.com"
                                          value={newParent.email} onChange={e => setNewParent({...newParent, email: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>Password *</label>
                                      <input type="password" className={cn(inputClass, "!bg-white")} placeholder="Min. 8 karakter"
                                          value={newParent.password} onChange={e => setNewParent({...newParent, password: e.target.value})} />
                                  </div>
                              </div>

                              {/* Parent profile */}
                              <div className="grid grid-cols-2 gap-3">
                                  <div>
                                      <label className={labelClass}>Nama Lengkap *</label>
                                      <input type="text" className={cn(inputClass, "!bg-white")} placeholder="Nama lengkap orang tua"
                                          value={newParent.fullName} onChange={e => setNewParent({...newParent, fullName: e.target.value})} />
                                  </div>
                                  <div>
                                      <label className={labelClass}>No. HP *</label>
                                      <div className="relative">
                                          <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                          <input type="tel" className={cn(inputIconClass, "!bg-white")} placeholder="08xxxxxxxxxx"
                                              value={newParent.phone} onChange={e => setNewParent({...newParent, phone: e.target.value})} />
                                      </div>
                                  </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                  <div>
                                      <label className={labelClass}>Jenis Kelamin</label>
                                      <select className={cn(selectClass, "!bg-white")} value={newParent.gender}
                                          onChange={e => setNewParent({...newParent, gender: e.target.value as "MALE" | "FEMALE"})}>
                                          <option value="MALE">Laki-laki</option>
                                          <option value="FEMALE">Perempuan</option>
                                      </select>
                                  </div>
                                  <div>
                                      <label className={labelClass}>Pekerjaan</label>
                                      <input type="text" className={cn(inputClass, "!bg-white")} placeholder="Pekerjaan"
                                          value={newParent.occupation} onChange={e => setNewParent({...newParent, occupation: e.target.value})} />
                                  </div>
                              </div>
                              <div>
                                  <label className={labelClass}>Alamat</label>
                                  <textarea className={cn(inputClass, "!bg-white min-h-[50px]")} placeholder="Alamat orang tua"
                                      value={newParent.address} onChange={e => setNewParent({...newParent, address: e.target.value})} />
                              </div>
                          </div>
                      )}
                  </div>
              )}

              {/* Submit */}
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                  <button type="button" onClick={closeModal}
                      className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                      Batal
                  </button>
                  <button type="submit" disabled={isSubmitting}
                      className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20">
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserPlus className="w-5 h-5" />}
                      {isEditMode ? "Update User" : "Buat User"}
                  </button>
              </div>
          </form>
      </Modal>
    </div>
  );
}
