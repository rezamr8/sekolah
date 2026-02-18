"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { useDebounce } from "use-debounce";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { 
  Loader2, X, ChevronRight, GraduationCap, Plus, 
  Pencil, Trash, ChevronLeft, Search, User, Calendar, 
  MapPin, UserPlus, Eye, Mail, Image, Users as UsersIcon,
  Upload, Link2, Unlink, UserCircle, Phone, Check, FolderKanban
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
  nisn: "",
  gender: "MALE" as "MALE" | "FEMALE",
  photo: "",
  birthPlace: "",
  birthDate: "",
  address: "",
  religion: "",
  classId: ""
};

const defaultParentFormData = {
  userId: "",
  email: "",
  password: "",
  name: "",
  fullName: "",
  gender: "MALE" as "MALE" | "FEMALE",
  phone: "",
  occupation: "",
  address: "",
  relationship: "AYAH"
};

export default function StudentsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebounce(search, 500);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [classFilter, setClassFilter] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isParentModalOpen, setIsParentModalOpen] = useState(false);
  const [isCreateParentOpen, setIsCreateParentOpen] = useState(false);
  const [selectedStudentForParents, setSelectedStudentForParents] = useState<any>(null);
  const [selectedParentIds, setSelectedParentIds] = useState<string[]>([]);
  const [isPhotoUploading, setIsPhotoUploading] = useState(false);
  const [isSubmittingParent, setIsSubmittingParent] = useState(false);
  
  // Search & Pagination state for selecting parents
  const [parentSearchQuery, setParentSearchQuery] = useState("");
  const [debouncedParentSearch] = useDebounce(parentSearchQuery, 500);
  const [parentPage, setParentPage] = useState(1);
  
  // State for editing relationship in Parent Modal
  const [editingRelationship, setEditingRelationship] = useState<{parentId: string, relationship: string} | null>(null);

  // Parent form for standalone parent modal
  const [parentFormData, setParentFormData] = useState({ ...defaultParentFormData });

  // Student form
  const [formData, setFormData] = useState({ ...defaultFormData });

  // Parent section in create student modal
  const [createParentMode, setCreateParentMode] = useState<"select" | "create">("select");
  const [selectedExistingParentId, setSelectedExistingParentId] = useState("");
  const [selectedExistingRelationship, setSelectedExistingRelationship] = useState("AYAH"); // New State
  const [inlineParentData, setInlineParentData] = useState({ ...defaultParentFormData });

  // --- SWR Queries ---

  const studentListKey = `${API}/student-profiles?page=${page}&limit=${limit}&search=${encodeURIComponent(debouncedSearch)}${classFilter ? `&classId=${classFilter}` : ''}`;

  const { data, isLoading, error } = useSWR(studentListKey, fetcher);
  
  const parentListKey = `${API}/parent-profiles?page=${parentPage}&limit=10&search=${encodeURIComponent(debouncedParentSearch)}`;
  const { data: parentProfiles, isLoading: isLoadingParents } = useSWR(parentListKey, fetcher);

  const { data: users } = useSWR(`${API}/users?role=STUDENT`, fetcher);
  const { data: classes } = useSWR(`${API}/class-rooms`, fetcher);
  const { data: allUsers } = useSWR(`${API}/users?limit=100`, fetcher);

  // Fetch all students to know which parent IDs are already linked to any student
  const allStudentListKey = `${API}/student-profiles?limit=1000`;
  const { data: allStudentData } = useSWR(allStudentListKey, fetcher);

  // --- Derived data ---

  // Set of parent IDs that are already linked to any student
  const linkedParentIds = new Set<string>(
    (allStudentData?.data || []).flatMap((s: any) =>
      (s.parents || []).map((p: any) => p.parentId)
    )
  );

  // Users with role PARENT that don't have a ParentProfile yet (for creating new parent profiles)
  const usersWithoutParentProfile = allUsers?.data?.filter((u: any) => 
    u.role === 'PARENT' && !parentProfiles?.data?.some((pp: any) => pp.userId === u.id)
  ) || [];

  if (error) console.error("Gagal memuat data siswa:", error);

  const students = data?.data || [];
  const meta = data?.meta || { total: 0, totalPages: 1 };

  const studentUsersWithoutProfile = users?.data?.filter((u: any) => 
    !students.some((s: any) => s.userId === u.id)
  ) || [];

  // --- Handlers ---

  const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      
      // Validate parent on create
      if (!isEditMode) {
          if (createParentMode === "select" && !selectedExistingParentId) {
              toast.error("Wajib memilih orang tua untuk siswa baru");
              return;
          }
          if (createParentMode === "create") {
              if (!inlineParentData.userId || !inlineParentData.fullName || !inlineParentData.phone) {
                  toast.error("Data orang tua wajib diisi (User, Nama, No. HP)");
                  return;
              }
          }
      }

      setIsSubmitting(true);
      try {
          const url = isEditMode ? `${API}/student-profiles/${editingId}` : `${API}/student-profiles`;
          const method = isEditMode ? "PUT" : "POST";
          
          const bodyData: any = {
            userId: formData.userId,
            fullName: formData.fullName,
            nisn: formData.nisn || undefined,
            gender: formData.gender,
            photo: formData.photo || undefined,
            birthPlace: formData.birthPlace || undefined,
            birthDate: formData.birthDate || undefined,
            address: formData.address || undefined,
            religion: formData.religion || undefined,
          };

          // Include classId when editing (allow setting or clearing)
          if (isEditMode) {
            bodyData.classId = formData.classId || null;
          }
          
          const res = await fetch(url, {
              method,
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(bodyData)
          });
          
          if (!res.ok) throw new Error(await res.text());
          const studentResult = await res.json();

          // Link parent on create
          if (!isEditMode && studentResult.id) {
              let parentProfileId = "";

              if (createParentMode === "select") {
                  parentProfileId = selectedExistingParentId;
              } else {
                  // Create new parent profile first
                  // Filter out fields not needed for parent-profile creation
                  const { email, password, name, relationship, ...profilePayload } = inlineParentData;

                  const parentRes = await fetch(`${API}/parent-profiles`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify(profilePayload)
                  });
                  if (!parentRes.ok) {
                      const errText = await parentRes.text();
                      toast.error("Siswa dibuat, tapi gagal membuat orang tua: " + errText);
                      throw new Error(errText);
                  }
                  const parentResult = await parentRes.json();
                  parentProfileId = parentResult.id;
              }

              // Link the parent to the student
              if (parentProfileId) {
                  const relationship = createParentMode === "select" 
                      ? selectedExistingRelationship 
                      : inlineParentData.relationship;

                  const linkRes = await fetch(`${API}/student-profiles/${studentResult.id}/parents`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ 
                          parentIds: [parentProfileId],
                          relationship: relationship || "AYAH"
                      })
                  });
                  if (!linkRes.ok) {
                      toast.error("Siswa dibuat, tapi gagal menautkan orang tua");
                  }
              }
          }
          
          mutate(studentListKey);
          mutate(allStudentListKey);
          mutate(`${API}/users?role=STUDENT`);
          mutate(parentListKey);
          mutate(`${API}/users?limit=100`);
          
          closeModal();
          toast.success(isEditMode ? "Profil siswa berhasil diupdate" : "Profil siswa berhasil dibuat");
      } catch (err: any) {
          toast.error(`Error ${isEditMode ? "mengupdate" : "membuat"} profil siswa: ` + err.message);
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleDelete = async (id: string, name: string) => {
      if (!confirm(`Apakah Anda yakin ingin menghapus profil ${name}?`)) return;
      try {
          const res = await fetch(`${API}/student-profiles/${id}`, { method: "DELETE" });
          if (!res.ok) throw new Error(await res.text());
          
          mutate(studentListKey);
          mutate(allStudentListKey);
          toast.success("Profil siswa berhasil dihapus");
      } catch (err: any) {
          toast.error("Gagal menghapus profil: " + err.message);
      }
  };

  const openEditModal = (student: any) => {
      setFormData({
        userId: student.userId,
        fullName: student.fullName,
        nisn: student.nisn || "",
        gender: student.gender,
        photo: student.photo || "",
        birthPlace: student.birthPlace || "",
        birthDate: student.birthDate ? new Date(student.birthDate).toISOString().split('T')[0] : "",
        address: student.address || "",
        religion: student.religion || "",
        classId: student.classId || ""
      });
      setEditingId(student.id);
      setIsEditMode(true);
      setIsCreateModalOpen(true);
  };

  const openCreateModal = () => {
      setFormData({ ...defaultFormData });
      setCreateParentMode("select");
      setSelectedExistingParentId("");
      setParentSearchQuery("");
      setInlineParentData({ ...defaultParentFormData });
      setIsEditMode(false);
      setIsCreateModalOpen(true);
  };

  const closeModal = () => {
      setIsCreateModalOpen(false);
      setIsEditMode(false);
      setEditingId(null);
      setFormData({ ...defaultFormData });
      setCreateParentMode("select");
      setSelectedExistingParentId("");
      setParentSearchQuery("");
      setInlineParentData({ ...defaultParentFormData });
  };

  const openParentModal = (student: any) => {
      setSelectedStudentForParents(student);
      setSelectedParentIds([]);
      setEditingRelationship(null);
      setParentSearchQuery("");
      setParentPage(1);
      setIsParentModalOpen(true);
      setIsCreateParentOpen(false);
  };

  const closeParentModal = () => {
      setIsParentModalOpen(false);
      setSelectedStudentForParents(null);
      setSelectedParentIds([]);
      setEditingRelationship(null);
      setIsCreateParentOpen(false);
  };

  const handleUploadPhoto = async (studentId: string, file: File) => {
      if (!file) {
          toast.error("Pilih foto terlebih dahulu");
          return;
      }
      
      setIsPhotoUploading(true);
      try {
          const fd = new FormData();
          fd.append("file", file);
          
          const res = await fetch(`${API}/student-profiles/${studentId}/upload-photo`, {
              method: "POST",
              body: fd
          });
          
          if (!res.ok) throw new Error(await res.text());
          
          mutate(studentListKey);
          toast.success("Foto berhasil diupload");
      } catch (err: any) {
          toast.error("Gagal upload foto: " + err.message);
      } finally {
          setIsPhotoUploading(false);
      }
  };

  const handleLinkParents = async () => {
      if (!selectedStudentForParents || selectedParentIds.length === 0) return;
      
      setIsSubmitting(true);
      try {
          const res = await fetch(`${API}/student-profiles/${selectedStudentForParents.id}/parents`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ parentIds: selectedParentIds })
          });
          
          if (!res.ok) throw new Error(await res.text());
          
          mutate(studentListKey);
          mutate(allStudentListKey);
          mutate(parentListKey);
          closeParentModal();
          toast.success("Orang tua berhasil ditautkan");
      } catch (err: any) {
          toast.error("Gagal menautkan orang tua: " + err.message);
      } finally {
          setIsSubmitting(false);
      }
  };

  const handleCreateParent = async (e: React.FormEvent) => {
      e.preventDefault();
      setIsSubmittingParent(true);
      try {
          // Create USER + PROFILE + PARENT role all at once
          const res = await fetch(`${API}/users`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                  name: parentFormData.name,
                  email: parentFormData.email,
                  password: parentFormData.password,
                  role: "PARENT",
                  profile: {
                      fullName: parentFormData.fullName,
                      gender: parentFormData.gender,
                      phone: parentFormData.phone,
                      occupation: parentFormData.occupation,
                      address: parentFormData.address
                  }
              })
          });
          
          if (!res.ok) {
              const errBody = await res.json().catch(() => null);
              throw new Error(errBody?.error || await res.text());
          }
          const createResult = await res.json();
          
          // Link the new parent to the selected student using profile.id
          // The API might return the profile inside 'profile' or directly if it's a profile creation endpoint.
          // Based on the code, it calls /users which likely returns { id, profile: { id, ... } }
          const parentProfileId = createResult.profile?.id || createResult.data?.profile?.id;

          if (selectedStudentForParents && parentProfileId) {
              const linkRes = await fetch(`${API}/student-profiles/${selectedStudentForParents.id}/parents`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ 
                      parentIds: [parentProfileId],
                      relationship: parentFormData.relationship || "AYAH"
                  })
              });
              
              if (!linkRes.ok) {
                  const errText = await linkRes.text();
                  toast.error("Orang tua dibuat, tapi gagal menautkan: " + errText);
              } else {
                  // Manually update selectedStudentForParents to reflect the new link immediately
                   const newParentObj = {
                      parentId: parentProfileId,
                      relationship: parentFormData.relationship || "AYAH",
                      parent: {
                          id: parentProfileId,
                          fullName: parentFormData.fullName,
                          gender: parentFormData.gender,
                          phone: parentFormData.phone,
                          user: { email: parentFormData.email }
                      }
                  };
                  
                  setSelectedStudentForParents((prev: any) => ({
                      ...prev,
                      parents: [...(prev?.parents || []), newParentObj]
                  }));
              }
          } else {
              if (!parentProfileId) toast.error("Gagal mendapatkan ID profil orang tua baru");
          }
          
          mutate(parentListKey);
          mutate(`${API}/users?limit=100`);
          mutate(studentListKey);
          mutate(allStudentListKey);
          setIsCreateParentOpen(false);
          setParentFormData({ ...defaultParentFormData });
          toast.success("Orang tua berhasil ditambahkan dan ditautkan");
      } catch (err: any) {
          toast.error("Gagal membuat orang tua: " + err.message);
      } finally {
          setIsSubmittingParent(false);
      }
  };

  const handleUnlinkParent = async (studentId: string, parentId: string, parentName: string) => {
      if (!confirm(`Apakah Anda yakin ingin memutus hubungan dengan ${parentName}?`)) return;
      
      try {
          const res = await fetch(`${API}/student-profiles/${studentId}/parents/${parentId}`, {
              method: "DELETE"
          });
          
          if (!res.ok) throw new Error(await res.text());
          
          // Update local state for immediate UI feedback in the modal
          if (selectedStudentForParents && selectedStudentForParents.id === studentId) {
              setSelectedStudentForParents((prev: any) => ({
                  ...prev,
                  parents: prev.parents.filter((p: any) => p.parentId !== parentId)
              }));
          }

          mutate(studentListKey);
          mutate(allStudentListKey);
          mutate(parentListKey);
          toast.success("Orang tua berhasil diputuskan");
      } catch (err: any) {
          toast.error("Gagal memutuskan orang tua: " + err.message);
      }
  };

  const handleUpdateRelationship = async (studentId: string, parentId: string) => {
      if (!editingRelationship || editingRelationship.parentId !== parentId) return;
      
      try {
          // Since PATCH might not be supported, we'll unlink and re-link with new relationship
          
          // 1. Unlink existing
          const deleteRes = await fetch(`${API}/student-profiles/${studentId}/parents/${parentId}`, {
              method: "DELETE"
          });
          
          if (!deleteRes.ok) {
             throw new Error("Gagal menghapus status lama: " + await deleteRes.text());
          }

          // 2. Re-link with new relationship
          const linkRes = await fetch(`${API}/student-profiles/${studentId}/parents`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ 
                  parentIds: [parentId],
                  relationship: editingRelationship.relationship 
              })
          });

          if (!linkRes.ok) {
              throw new Error("Gagal update status baru: " + await linkRes.text());
          }
          
          mutate(studentListKey);
          mutate(allStudentListKey);
          
          // Update local state for immediate feedback in modal
          if (selectedStudentForParents) {
              const updatedParents = selectedStudentForParents.parents.map((p: any) => 
                  p.parentId === parentId ? { ...p, relationship: editingRelationship.relationship } : p
              );
              setSelectedStudentForParents({ ...selectedStudentForParents, parents: updatedParents });
          }
          
          setEditingRelationship(null);
          toast.success("Status hubungan berhasil diupdate");
      } catch (err: any) {
          toast.error("Gagal update status: " + err.message);
      }
  };

  const toggleParentSelection = (parentId: string) => {
      setSelectedParentIds(prev => 
          prev.includes(parentId) 
              ? prev.filter(id => id !== parentId) 
              : [...prev, parentId]
      );
  };

  const getPhotoUrl = (photo: string | null) => {
      if (!photo) return null;
      if (photo.startsWith("http")) return photo;
      return `${API}${photo}`;
  };

  // --- Render ---

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <GraduationCap className="text-white w-6 h-6" />
          </div>
          <div>
            <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
              <ol className="flex items-center space-x-1">
                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Manajemen Akademik</a></li>
                <li className="flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="font-medium text-[#ec5b13]">Profil Siswa</span>
                </li>
              </ol>
            </nav>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Manajemen Profil Siswa</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={openCreateModal}
            className="flex items-center gap-2 bg-[#ec5b13] text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20"
          >
            <Plus className="w-5 h-5" />
            <span>Tambah Profil</span>
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Siswa</p>
            <p className="text-2xl font-bold text-slate-900">{meta.total || 0}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Laki-laki</p>
            <p className="text-2xl font-bold text-[#ec5b13]">{students.filter((s: any) => s.gender === 'MALE').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Perempuan</p>
            <p className="text-2xl font-bold text-slate-900">{students.filter((s: any) => s.gender === 'FEMALE').length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Belum Punya Profil</p>
            <p className="text-2xl font-bold text-amber-500">{studentUsersWithoutProfile.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-[#ec5b13]/10 shadow-sm cursor-pointer hover:border-[#ec5b13]/30 transition-colors" onClick={() => { setClassFilter("none"); setPage(1); }}>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Belum Ada Kelas</p>
            <p className="text-2xl font-bold text-red-500">{students.filter((s: any) => !s.classId).length}</p>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 p-4 shadow-sm">
            <div className="flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[300px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                  <input 
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all placeholder:text-slate-400" 
                    placeholder="Cari nama, NISN, email..."
                  />
                </div>
                <select 
                    value={classFilter}
                    onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}
                    className="bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg px-4 py-2.5 text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all appearance-none cursor-pointer min-w-[180px]"
                >
                    <option value="">Semua Kelas</option>
                    <option value="none">Belum Ada Kelas</option>
                    {classes?.data?.map((cls: any) => (
                        <option key={cls.id} value={cls.id}>
                            {cls.name}
                        </option>
                    ))}
                </select>
            </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden shadow-sm min-h-[400px]">
          {isLoading ? (
             <div className="flex flex-col items-center justify-center h-64 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
                <p className="text-sm text-slate-500">Memuat data siswa...</p>
             </div>
          ) : (
            <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Siswa</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">NISN</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Orang Tua</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Email</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider">Kelas</th>
                     <th className="px-6 py-4 font-semibold text-xs text-slate-500 uppercase tracking-wider text-right">Aksi</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-[#ec5b13]/5">
                   {students.length === 0 ? (
                       <tr>
                           <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                               <div className="flex flex-col items-center justify-center gap-2">
                                   <GraduationCap className="w-12 h-12 text-slate-300" />
                                   <p>Belum ada data siswa.</p>
                               </div>
                           </td>
                       </tr>
                   ) : (
                     students.map((student: any) => (
                       <tr key={student.id} className="hover:bg-[#ec5b13]/5 transition-colors group">
                         <td className="px-6 py-4">
                           <div className="flex items-center gap-3">
                             <div className="relative">
                               {student.photo ? (
                                 <img 
                                   src={getPhotoUrl(student.photo)!} 
                                   alt={student.fullName}
                                   className="h-10 w-10 rounded-lg object-cover border-2 border-white shadow-sm"
                                 />
                               ) : (
                                 <div className={cn(
                                   "h-10 w-10 rounded-lg flex items-center justify-center flex-shrink-0 font-bold border",
                                   student.gender === 'FEMALE' 
                                     ? "bg-pink-50 text-pink-600 border-pink-200" 
                                     : "bg-blue-50 text-blue-600 border-blue-200"
                                 )}>
                                    {student.fullName.charAt(0).toUpperCase()}
                                 </div>
                               )}
                               <label className={cn(
                                 "absolute -bottom-1 -right-1 bg-[#ec5b13] text-white rounded-full p-1 cursor-pointer hover:bg-[#ec5b13]/90 transition-colors shadow-sm",
                                 isPhotoUploading && "opacity-50 cursor-not-allowed"
                               )}>
                                  <input 
                                    type="file" 
                                    accept="image/*"
                                    className="hidden"
                                    disabled={isPhotoUploading}
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) {
                                            handleUploadPhoto(student.id, file);
                                        }
                                    }}
                                  />
                                 {isPhotoUploading ? (
                                   <Loader2 className="w-3 h-3 animate-spin" />
                                 ) : (
                                   <Upload className="w-3 h-3" />
                                 )}
                               </label>
                             </div>
                             <div>
                               <p className="font-bold text-slate-900 leading-tight">{student.fullName}</p>
                               <p className="text-xs text-slate-500 capitalize">{student.gender === 'MALE' ? 'Laki-laki' : 'Perempuan'}</p>
                             </div>
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           <p className="text-sm font-medium text-slate-600">{student.nisn || '-'}</p>
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex flex-col gap-1">
                             {student.parents && student.parents.length > 0 ? (
                               student.parents.map((p: any) => (
                                 <div key={p.parentId} className="flex items-center justify-between gap-2 group/parent">
                                   <div className="flex items-center gap-2">
                                     <div className={cn(
                                       "h-8 w-8 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0",
                                       p.parent.gender === 'FEMALE' 
                                         ? "bg-pink-100 text-pink-700" 
                                         : "bg-blue-100 text-blue-700"
                                     )}>
                                       {p.parent.fullName.charAt(0)}
                                     </div>
                                     <div>
                                         <p className="text-xs text-slate-700 font-medium leading-tight">{p.parent.fullName}</p>
                                         <p className="text-[10px] text-slate-400 font-bold uppercase leading-tight mt-0.5">{p.relationship || 'WALI'}</p>
                                     </div>
                                   </div>
                                   <button 
                                     onClick={(e) => {
                                         e.stopPropagation();
                                         handleUnlinkParent(student.id, p.parentId, p.parent.fullName);
                                     }}
                                     className="opacity-0 group-hover/parent:opacity-100 p-1 rounded hover:bg-red-500/10 text-slate-400 hover:text-red-500 transition-all"
                                     title="Putuskan hubungan"
                                   >
                                     <Unlink className="w-3 h-3" />
                                   </button>
                                 </div>
                               ))
                             ) : (
                               <span className="text-xs text-slate-400">Belum ada</span>
                             )}
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex items-center gap-2">
                             <Mail className="w-4 h-4 text-slate-400" />
                             <p className="text-sm text-slate-600">{student.user?.email || '-'}</p>
                           </div>
                         </td>
                         <td className="px-6 py-4">
                           {student.class ? (
                             <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold uppercase border bg-[#ec5b13]/10 text-[#ec5b13] border-[#ec5b13]/30">
                               {student.class.name}
                             </span>
                           ) : (
                             <span className="text-xs text-slate-400">Belum ada kelas</span>
                           )}
                         </td>
                         <td className="px-6 py-4">
                           <div className="flex items-center justify-end gap-2 opacity-60 group-hover:opacity-100 transition-opacity">
                             <button 
                                 onClick={() => openParentModal(student)}
                                 className="p-2 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-500/10 transition-all" 
                                 title="Kelola Orang Tua"
                             >
                               <UsersIcon className="w-4 h-4" />
                             </button>
                             <button 
                                 onClick={() => openEditModal(student)}
                                 className="p-2 rounded-lg text-slate-400 hover:text-[#ec5b13] hover:bg-[#ec5b13]/10 transition-all" 
                                 title="Edit Profil"
                             >
                               <Pencil className="w-4 h-4" />
                             </button>
                             <button 
                                 onClick={() => handleDelete(student.id, student.fullName)}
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
                  Menampilkan <span className="font-bold text-slate-900">{Math.min((page - 1) * limit + 1, meta.total)}</span> hingga <span className="font-bold text-slate-900">{Math.min(page * limit, meta.total)}</span> dari <span className="font-bold text-slate-900">{meta.total}</span> siswa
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

        {/* ========= CREATE / EDIT STUDENT MODAL ========= */}
        <Modal isOpen={isCreateModalOpen} onClose={closeModal} title={isEditMode ? "Edit Profil Siswa" : "Tambah Profil Siswa Baru"} wide={!isEditMode}>
            <form onSubmit={handleSubmit} className="space-y-5">
                {!isEditMode && (
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih User (Role: STUDENT) *</label>
                        <select 
                            required
                            className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                            value={formData.userId}
                            onChange={e => setFormData({...formData, userId: e.target.value})}
                        >
                            <option value="">Pilih User</option>
                            {studentUsersWithoutProfile.map((u: any) => (
                                <option key={u.id} value={u.id}>
                                    {u.name} ({u.email})
                                </option>
                            ))}
                        </select>
                        {studentUsersWithoutProfile.length === 0 && (
                            <p className="text-xs text-slate-400 mt-1">Semua user dengan role STUDENT sudah memiliki profil</p>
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
                             placeholder="e.g. Siti Aminah"
                             value={formData.fullName}
                             onChange={e => setFormData({...formData, fullName: e.target.value})}
                         />
                     </div>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">NISN</label>
                    <div className="relative">
                        <UserPlus className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                        <input 
                            type="text" 
                            className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                            placeholder="e.g. 0012345678"
                            value={formData.nisn}
                            onChange={e => setFormData({...formData, nisn: e.target.value})}
                        />
                    </div>
                </div>
                 <div className="grid grid-cols-2 gap-4">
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
                     <div>
                         <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Agama</label>
                         <input 
                             type="text" 
                             className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                             placeholder="e.g. Islam"
                             value={formData.religion}
                             onChange={e => setFormData({...formData, religion: e.target.value})}
                         />
                     </div>
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tempat Lahir</label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input 
                                type="text" 
                                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                placeholder="e.g. Jakarta"
                                value={formData.birthPlace}
                                onChange={e => setFormData({...formData, birthPlace: e.target.value})}
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Tanggal Lahir</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input 
                                type="date" 
                                className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all"
                                value={formData.birthDate}
                                onChange={e => setFormData({...formData, birthDate: e.target.value})}
                            />
                        </div>
                    </div>
                 </div>
                 <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat</label>
                    <div className="relative">
                        <MapPin className="absolute left-3 top-2 text-slate-400 w-5 h-5" />
                        <textarea 
                            className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all min-h-[80px]"
                            placeholder="Alamat lengkap siswa"
                            value={formData.address}
                            onChange={e => setFormData({...formData, address: e.target.value})}
                        />
                     </div>
                 </div>
                 <div>
                     <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Kelas</label>
                     <div className="relative">
                         <FolderKanban className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                         <select
                             className="w-full pl-10 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                             value={formData.classId}
                             onChange={e => setFormData({...formData, classId: e.target.value})}
                         >
                             <option value="">Belum Ada Kelas</option>
                             {classes?.data?.map((cls: any) => (
                                 <option key={cls.id} value={cls.id}>
                                     {cls.name}
                                 </option>
                             ))}
                         </select>
                     </div>
                 </div>

                {/* ======= PARENT SECTION (only on create) ======= */}
                {!isEditMode && (
                    <div className="border-t border-slate-200 pt-5 mt-5">
                        <div className="flex items-center gap-2 mb-4">
                            <UsersIcon className="w-5 h-5 text-[#ec5b13]" />
                            <h4 className="text-sm font-bold text-slate-900">Data Orang Tua / Wali (Wajib)</h4>
                        </div>

                        {/* Toggle between select existing vs create new */}
                        <div className="flex gap-2 mb-4">
                            <button
                                type="button"
                                onClick={() => setCreateParentMode("select")}
                                className={cn(
                                    "flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                    createParentMode === "select"
                                        ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
                                )}
                            >
                                Pilih Orang Tua Yang Ada
                            </button>
                            <button
                                type="button"
                                onClick={() => setCreateParentMode("create")}
                                className={cn(
                                    "flex-1 text-xs font-bold py-2 px-3 rounded-lg border transition-all",
                                    createParentMode === "create"
                                        ? "bg-[#ec5b13] text-white border-[#ec5b13] shadow-md shadow-[#ec5b13]/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:border-[#ec5b13]/30"
                                )}
                            >
                                Buat Orang Tua Baru
                            </button>
                        </div>

                        {createParentMode === "select" ? (
                            <div className="space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih Orang Tua *</label>
                                    
                                    {/* Search Input */}
                                    <div className="relative mb-2">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                        <input 
                                            type="text" 
                                            className="w-full pl-9 pr-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="Cari nama orang tua..."
                                            value={parentSearchQuery}
                                            onChange={(e) => setParentSearchQuery(e.target.value)}
                                        />
                                    </div>

                                    <select 
                                        className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                                        value={selectedExistingParentId}
                                        onChange={e => setSelectedExistingParentId(e.target.value)}
                                    >
                                        <option value="">Pilih Orang Tua</option>
                                        {(parentProfiles?.data || [])
                                            .filter((pp: any) => !linkedParentIds.has(pp.id))
                                            .map((pp: any) => (
                                            <option key={pp.id} value={pp.id}>
                                                {pp.fullName} {pp.phone ? `(${pp.phone})` : ''} - {pp.user?.email || ''}
                                            </option>
                                        ))}
                                    </select>
                                    {(() => {
                                        const allOnPage = parentProfiles?.data || [];
                                        const available = allOnPage.filter((pp: any) => !linkedParentIds.has(pp.id));
                                        if (available.length === 0) {
                                            return (
                                                <p className="text-xs text-slate-400 mt-1">
                                                    {allOnPage.length > 0
                                                        ? "Semua orang tua di halaman ini sudah terhubung dengan siswa lain."
                                                        : parentSearchQuery
                                                            ? "Tidak ditemukan. Coba kata kunci lain."
                                                            : "Belum ada data orang tua."}
                                                </p>
                                            );
                                        }
                                        return null;
                                    })()}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status Hubungan</label>
                                    <select 
                                        className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm transition-all appearance-none cursor-pointer"
                                        value={selectedExistingRelationship}
                                        onChange={e => setSelectedExistingRelationship(e.target.value)}
                                    >
                                        <option value="AYAH">Ayah</option>
                                        <option value="IBU">Ibu</option>
                                        <option value="WALI">Wali</option>
                                    </select>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg p-4 space-y-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pilih User *</label>
                                    <select 
                                        className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none appearance-none cursor-pointer"
                                        value={inlineParentData.userId}
                                        onChange={e => setInlineParentData({...inlineParentData, userId: e.target.value})}
                                    >
                                        <option value="">Pilih User</option>
                                        {usersWithoutParentProfile.map((u: any) => (
                                            <option key={u.id} value={u.id}>
                                                {u.name} ({u.email})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap *</label>
                                        <input 
                                            type="text"
                                            className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="Nama orang tua"
                                            value={inlineParentData.fullName}
                                            onChange={e => setInlineParentData({...inlineParentData, fullName: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">No. HP *</label>
                                        <input 
                                            type="tel"
                                            className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="08xxxxxxxxxx"
                                            value={inlineParentData.phone}
                                            onChange={e => setInlineParentData({...inlineParentData, phone: e.target.value})}
                                        />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Kelamin</label>
                                        <select 
                                            className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none appearance-none cursor-pointer"
                                            value={inlineParentData.gender}
                                            onChange={e => setInlineParentData({...inlineParentData, gender: e.target.value as "MALE" | "FEMALE"})}
                                        >
                                            <option value="MALE">Laki-laki</option>
                                            <option value="FEMALE">Perempuan</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status Hubungan</label>
                                        <select 
                                            className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none appearance-none cursor-pointer"
                                            value={inlineParentData.relationship}
                                            onChange={e => setInlineParentData({...inlineParentData, relationship: e.target.value})}
                                        >
                                            <option value="AYAH">Ayah</option>
                                            <option value="IBU">Ibu</option>
                                            <option value="WALI">Wali</option>
                                        </select>
                                    </div>
                                </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pekerjaan</label>
                                        <input 
                                            type="text"
                                            className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="Pekerjaan"
                                            value={inlineParentData.occupation}
                                            onChange={e => setInlineParentData({...inlineParentData, occupation: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat</label>
                                    <textarea 
                                        className="w-full px-3 py-2 bg-white border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none min-h-[60px]"
                                        placeholder="Alamat orang tua"
                                        value={inlineParentData.address}
                                        onChange={e => setInlineParentData({...inlineParentData, address: e.target.value})}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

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
                        disabled={isSubmitting || (!isEditMode && !formData.userId)}
                        className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
                    >
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-5 h-5" />}
                        {isEditMode ? "Update Profil" : "Buat Profil Siswa"}
                    </button>
                </div>
            </form>
        </Modal>

        {/* ========= PARENT MANAGEMENT MODAL ========= */}
        <Modal isOpen={isParentModalOpen} onClose={closeParentModal} title={`Kelola Orang Tua - ${selectedStudentForParents?.fullName}`}>
            <div className="space-y-5">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                        <UserCircle className="w-8 h-8 text-blue-600" />
                        <div>
                            <p className="font-semibold text-blue-900">{selectedStudentForParents?.fullName}</p>
                            <p className="text-sm text-blue-600">{selectedStudentForParents?.nisn || 'Tanpa NISN'}</p>
                        </div>
                    </div>
                </div>

                {/* Currently linked parents */}
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                        Orang Tua Terhubung ({selectedStudentForParents?.parents?.length || 0})
                    </label>
                    <div className="max-h-48 overflow-y-auto border border-[#ec5b13]/10 rounded-lg">
                        {selectedStudentForParents?.parents && selectedStudentForParents.parents.length > 0 ? (
                            selectedStudentForParents.parents.map((p: any) => (
                                <div key={p.parentId} className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50 group/linked hover:bg-slate-100 transition-colors">
                                    <div className="flex items-center gap-3 flex-1">
                                        <div className={cn(
                                            "h-9 w-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                                            p.parent.gender === 'FEMALE' 
                                                ? "bg-pink-100 text-pink-700" 
                                                : "bg-blue-100 text-blue-700"
                                        )}>
                                            {p.parent.fullName.charAt(0)}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center flex-wrap gap-2">
                                                <p className="font-medium text-slate-900 truncate max-w-[150px]">{p.parent.fullName}</p>
                                                
                                                {/* Relationship Editor */}
                                                {editingRelationship?.parentId === p.parentId ? (
                                                    <div className="flex items-center gap-1 animate-in fade-in duration-200">
                                                        <select 
                                                            className="text-[10px] h-6 bg-white border border-slate-300 rounded px-1 outline-none focus:border-[#ec5b13] focus:ring-1 focus:ring-[#ec5b13]/20"
                                                            value={editingRelationship?.relationship || 'AYAH'}
                                                            onChange={(e) => editingRelationship && setEditingRelationship({...editingRelationship, relationship: e.target.value})}
                                                            onClick={(e) => e.stopPropagation()}
                                                            autoFocus
                                                        >
                                                            <option value="AYAH">Ayah</option>
                                                            <option value="IBU">Ibu</option>
                                                            <option value="WALI">Wali</option>
                                                        </select>
                                                        <button 
                                                            onClick={() => handleUpdateRelationship(selectedStudentForParents.id, p.parentId)}
                                                            className="h-6 w-6 flex items-center justify-center text-green-600 hover:bg-green-100 rounded transition-colors"
                                                            title="Simpan"
                                                        >
                                                            <Check className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button 
                                                            onClick={() => setEditingRelationship(null)}
                                                            className="h-6 w-6 flex items-center justify-center text-slate-400 hover:bg-slate-200 hover:text-slate-600 rounded transition-colors"
                                                            title="Batal"
                                                        >
                                                            <X className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => setEditingRelationship({parentId: p.parentId, relationship: p.relationship || 'AYAH'})}
                                                        className="text-[10px] bg-slate-200 text-slate-600 hover:bg-slate-300 px-2 py-0.5 rounded-full font-medium flex items-center gap-1 transition-all group/badge"
                                                        title="Klik untuk ubah status"
                                                    >
                                                        {p.relationship || 'WALI'}
                                                        <Pencil className="w-2.5 h-2.5 opacity-0 group-hover/badge:opacity-100 -mr-1 transition-opacity" />
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-500 truncate">{p.parent.phone || '-'}</p>
                                        </div>
                                    </div>
                                    
                                    {!editingRelationship && (
                                        <button 
                                            onClick={() => handleUnlinkParent(selectedStudentForParents.id, p.parentId, p.parent.fullName)}
                                            className="opacity-0 group-hover/linked:opacity-100 p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-all"
                                            title="Putuskan hubungan"
                                        >
                                            <Unlink className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            ))
                        ) : (
                            <p className="text-sm text-slate-500 text-center py-4">Belum ada orang tua yang terhubung</p>
                        )}
                    </div>
                </div>

                {/* Link existing or create new */}
                {selectedStudentForParents?.parents?.length >= 3 ? (
                     <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
                        <p className="text-sm font-medium text-amber-800">
                            Maksimal 3 orang tua/wali (Ayah, Ibu, & Wali) sudah tercapai.
                        </p>
                        <p className="text-xs text-amber-600 mt-1">
                            Putuskan hubungan salah satu orang tua/wali terlebih dahulu jika ingin mengganti.
                        </p>
                     </div>
                ) : (
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                            Tambah Orang Tua
                        </label>
                        <button 
                            type="button"
                            onClick={() => {
                                setParentFormData({ ...defaultParentFormData });
                                setIsCreateParentOpen(!isCreateParentOpen);
                            }}
                            className="flex items-center gap-1.5 text-xs font-bold text-[#ec5b13] bg-[#ec5b13]/10 px-3 py-1.5 rounded-lg hover:bg-[#ec5b13]/20 transition-colors"
                        >
                            <Plus className="w-3 h-3" />
                            {isCreateParentOpen ? "Batal Buat Baru" : "Buat Orang Tua Baru"}
                        </button>
                    </div>
                    {isCreateParentOpen ? (
                        <form onSubmit={handleCreateParent} className="bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg p-4 space-y-4">
                            {/* Account Data */}
                            <div className="bg-white border border-[#ec5b13]/10 rounded-lg p-3 space-y-3">
                                <h5 className="text-xs font-bold text-[#ec5b13] uppercase tracking-wider">Data Akun</h5>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Akun *</label>
                                    <input 
                                        required
                                        type="text"
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                        placeholder="Nama User"
                                        value={parentFormData.name}
                                        onChange={e => setParentFormData({...parentFormData, name: e.target.value})}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Email *</label>
                                        <input 
                                            required
                                            type="email"
                                            className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="email@example.com"
                                            value={parentFormData.email}
                                            onChange={e => setParentFormData({...parentFormData, email: e.target.value})}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Password *</label>
                                        <input 
                                            required
                                            type="password"
                                            className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="******"
                                            value={parentFormData.password}
                                            onChange={e => setParentFormData({...parentFormData, password: e.target.value})}
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Profile Data */}
                            <div className="bg-white border border-[#ec5b13]/10 rounded-lg p-3 space-y-3">
                                <h5 className="text-xs font-bold text-[#ec5b13] uppercase tracking-wider">Data Profil</h5>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Nama Lengkap *</label>
                                    <input 
                                        required
                                        type="text"
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                        placeholder="Nama lengkap orang tua"
                                        value={parentFormData.fullName}
                                        onChange={e => setParentFormData({...parentFormData, fullName: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">No. HP *</label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                        <input 
                                            required
                                            type="tel"
                                            className="w-full pl-9 pr-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                            placeholder="08xxxxxxxxxx"
                                            value={parentFormData.phone}
                                            onChange={e => setParentFormData({...parentFormData, phone: e.target.value})}
                                        />
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jenis Kelamin</label>
                                    <select 
                                        required
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none appearance-none cursor-pointer"
                                        value={parentFormData.gender}
                                        onChange={e => setParentFormData({...parentFormData, gender: e.target.value as "MALE" | "FEMALE"})}
                                    >
                                        <option value="MALE">Laki-laki</option>
                                        <option value="FEMALE">Perempuan</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Pekerjaan</label>
                                    <input 
                                        type="text"
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                        placeholder="Pekerjaan orang tua"
                                        value={parentFormData.occupation}
                                        onChange={e => setParentFormData({...parentFormData, occupation: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Alamat</label>
                                    <textarea 
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none min-h-[60px]"
                                        placeholder="Alamat lengkap"
                                        value={parentFormData.address}
                                        onChange={e => setParentFormData({...parentFormData, address: e.target.value})}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Status Hubungan</label>
                                    <select 
                                        className="w-full px-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none appearance-none cursor-pointer"
                                        value={parentFormData.relationship}
                                        onChange={e => setParentFormData({...parentFormData, relationship: e.target.value})}
                                    >
                                        <option value="AYAH">Ayah</option>
                                        <option value="IBU">Ibu</option>
                                        <option value="WALI">Wali</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <button 
                                    type="button"
                                    onClick={() => setIsCreateParentOpen(false)}
                                    className="px-4 py-2 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                                >
                                    Batal
                                </button>
                                <button 
                                    type="submit"
                                    disabled={isSubmittingParent}
                                    className="px-4 py-2 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
                                >
                                    {isSubmittingParent ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                    Buat & Tautkan
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="space-y-3">
                            {/* Search & Filter */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                                <input 
                                    type="text" 
                                    className="w-full pl-9 pr-3 py-2 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none"
                                    placeholder="Cari nama, email, atau no. HP..."
                                    value={parentSearchQuery}
                                    onChange={(e) => { setParentSearchQuery(e.target.value); setParentPage(1); }}
                                />
                            </div>

                            <div className="max-h-64 overflow-y-auto border border-[#ec5b13]/10 rounded-lg min-h-[150px]">
                                {isLoadingParents ? (
                                    <div className="flex flex-col items-center justify-center h-40 gap-3">
                                        <Loader2 className="w-6 h-6 animate-spin text-[#ec5b13]" />
                                        <p className="text-xs text-slate-500">Memuat data orang tua...</p>
                                    </div>
                                ) : (
                                    (() => {
                                        const unlinkedParents = parentProfiles?.data?.filter((pp: any) => 
                                            !linkedParentIds.has(pp.id)
                                        ) || [];

                                        return unlinkedParents.length > 0 ? (
                                            unlinkedParents.map((pp: any) => (
                                                <div 
                                                    key={pp.id}
                                                    onClick={() => toggleParentSelection(pp.id)}
                                                    className={cn(
                                                        "flex items-center gap-3 px-4 py-3 border-b border-slate-100 transition-colors group/item cursor-pointer",
                                                        selectedParentIds.includes(pp.id) ? "bg-[#ec5b13]/10" : "hover:bg-[#ec5b13]/5"
                                                    )}
                                                >
                                                    <div className="flex items-center justify-center w-5 h-5 shrink-0">
                                                        <input 
                                                            type="checkbox" 
                                                            checked={selectedParentIds.includes(pp.id)}
                                                            onChange={() => {}}
                                                            className="rounded border-[#ec5b13]/30 text-[#ec5b13] focus:ring-[#ec5b13] bg-transparent cursor-pointer w-4 h-4"
                                                        />
                                                    </div>
                                                    
                                                    <div className={cn(
                                                        "h-8 w-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                                                        pp.gender === 'FEMALE' ? "bg-pink-100 text-pink-700" : "bg-blue-100 text-blue-700"
                                                    )}>
                                                        {pp.fullName.charAt(0)}
                                                    </div>
                                                    
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-medium text-slate-900 text-sm truncate">{pp.fullName}</p>
                                                        <p className="text-xs text-slate-500 truncate">
                                                            {pp.phone || '-'} <span className="mx-1">•</span> {pp.user?.email || '-'}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="flex flex-col items-center justify-center h-40 text-center px-4">
                                                <p className="text-sm font-medium text-slate-900">
                                                    {parentProfiles?.data?.length > 0 ? "Semua orang tua di halaman ini sudah terhubung." : "Tidak ada data orang tua."}
                                                </p>
                                                <p className="text-xs text-slate-500 mt-1">
                                                    {parentSearchQuery ? "Coba ubah kata kunci pencarian Anda." : "Gunakan pencarian atau navigasi halaman."}
                                                </p>
                                            </div>
                                        );
                                    })()
                                )}
                            </div>
                            
                            {/* Pagination */}
                            <div className="flex items-center justify-between px-1">
                                <span className="text-xs text-slate-500 font-medium">
                                    Halaman {parentProfiles?.meta?.page || parentPage} dari {parentProfiles?.meta?.totalPages || 1}
                                </span>
                                <div className="flex gap-2">
                                    <button
                                        disabled={parentPage === 1 || isLoadingParents}
                                        onClick={() => setParentPage(p => Math.max(1, p - 1))}
                                        className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-slate-600"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        disabled={parentPage >= (parentProfiles?.meta?.totalPages || 1) || isLoadingParents}
                                        onClick={() => setParentPage(p => p + 1)}
                                        className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all text-slate-600"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
                )}

                <div className="flex justify-end gap-3 pt-6 border-t border-slate-100 mt-6">
                    <button 
                        type="button" 
                        onClick={closeParentModal}
                        className="px-5 py-2.5 text-sm font-bold text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                        Tutup
                    </button>
                    {!isCreateParentOpen && selectedParentIds.length > 0 && (
                        <button 
                            type="button" 
                            onClick={handleLinkParents}
                            disabled={isSubmitting}
                            className="px-5 py-2.5 text-sm font-bold text-white bg-[#ec5b13] rounded-lg hover:bg-[#ec5b13]/90 disabled:opacity-50 flex items-center gap-2 transition-all shadow-lg shadow-[#ec5b13]/20"
                        >
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-5 h-5" />}
                            Tautkan ({selectedParentIds.length})
                        </button>
                    )}
                </div>
            </div>
        </Modal>
      </main>
    </div>
  );
}
