"use client";

import Link from "next/link";
import {
  Users, CalendarDays, FolderKanban, ListTodo, FileText,
  Briefcase, GraduationCap, BookOpen, Settings, School,
  ClipboardList, UserCog
} from "lucide-react";

const adminItems = [
  {
    title: "Manajemen User",
    href: "/admin/users",
    icon: Users,
    description: "Kelola user dan role"
  },
  {
    title: "Tahun Ajaran",
    href: "/admin/academic-years",
    icon: CalendarDays,
    description: "Kelola tahun ajaran"
  },
  {
    title: "Kelas",
    href: "/admin/class-rooms",
    icon: FolderKanban,
    description: "Kelola kelas dan rombel"
  },
  {
    title: "Mata Pelajaran",
    href: "/admin/subjects",
    icon: ListTodo,
    description: "Kelola mata pelajaran"
  },
  {
    title: "PPDB Online",
    href: "/admin/ppdb",
    icon: FileText,
    description: "Kelola penerimaan siswa baru"
  },
  {
    title: "Profil Sekolah",
    href: "/admin/school-profile",
    icon: School,
    description: "Kelola informasi sekolah"
  },
  {
    title: "Data Guru",
    href: "/admin/teachers",
    icon: Briefcase,
    description: "Kelola data guru"
  },
  {
    title: "Data Siswa",
    href: "/admin/students",
    icon: GraduationCap,
    description: "Kelola data siswa"
  },
  {
    title: "Tugas & Penugasan",
    href: "/admin/task-assignments",
    icon: ClipboardList,
    description: "Kelola tugas siswa"
  },
];

import { authClient } from "@/lib/auth-client";

export default function AdminDashboard() {
  const { data: session } = authClient.useSession();
  const isAdmin = (session?.user as any)?.role === "ADMIN";

  const visibleItems = isAdmin ? adminItems : adminItems.filter(item =>
    ["/admin/teachers", "/admin/students", "/admin/task-assignments"].includes(item.href)
  );

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
      <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <Settings className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Admin Dashboard</h1>
            <p className="text-xs text-slate-500 mt-1">Kelola semua aspek sekolah</p>
          </div>
        </div>
      </nav>

      <main className="p-6 max-w-[1600px] mx-auto">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-900">Selamat Datang di Admin Panel</h2>
          <p className="text-slate-500 mt-1">Pilih menu di bawah untuk mengelola data</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white rounded-xl border border-[#ec5b13]/10 p-6 hover:shadow-xl hover:shadow-[#ec5b13]/10 transition-all duration-300 hover:-translate-y-1"
              >
                <div className="flex items-start justify-between">
                  <div className="bg-[#ec5b13]/10 p-3 rounded-lg group-hover:bg-[#ec5b13] transition-colors">
                    <Icon className="w-6 h-6 text-[#ec5b13] group-hover:text-white transition-colors" />
                  </div>
                </div>
                <h3 className="font-bold text-slate-900 mt-4 group-hover:text-[#ec5b13] transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  {item.description}
                </p>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
