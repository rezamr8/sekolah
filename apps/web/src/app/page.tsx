"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";
import { BookOpen, Calendar, Users, GraduationCap, School, ClipboardList } from "lucide-react";

export default function Dashboard() {
  const { data: academicYear, isLoading } = useQuery({
    queryKey: ["academic-year-active"],
    queryFn: async () => {
      try {
        const res = await api.get("/academic-years/active");
        return res.data;
      } catch (e) {
        return null; // Handle error gracefully
      }
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white p-6 rounded-xl shadow-sm border gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Sistem Informasi Sekolah</h1>
            <p className="text-gray-500">Dashboard Manajemen Terpadu</p>
          </div>
          <div className="text-right flex flex-col items-end">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Tahun Ajaran Aktif</p>
            {isLoading ? (
              <div className="h-6 w-32 bg-gray-200 animate-pulse rounded"></div>
            ) : academicYear ? (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-emerald-100 text-emerald-800 border border-emerald-200">
                {academicYear.name} ({academicYear.semester === 'ODD' ? 'Ganjil' : 'Genap'})
              </span>
            ) : (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-200">
                Belum diatur
              </span>
            )}
          </div>
        </div>

        {/* Menu Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Guru Section */}
          <div className="col-span-full">
            <h2 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2 border-b pb-2">
              <BookOpen className="w-5 h-5 text-blue-600" />
              Menu Guru
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MenuCard 
                href="/journals"
                title="Jurnal Mengajar"
                description="Isi catatan harian KBM sesuai jadwal."
                icon={<BookOpen className="w-6 h-6 text-blue-600" />}
                color="blue"
              />
              <MenuCard 
                href="/attendance"
                title="Absensi Siswa"
                description="Rekap kehadiran siswa di kelas."
                icon={<Users className="w-6 h-6 text-indigo-600" />}
                color="indigo"
              />
              <MenuCard 
                href="/schedules"
                title="Jadwal Saya"
                description="Lihat jadwal mengajar mingguan."
                icon={<Calendar className="w-6 h-6 text-purple-600" />}
                color="purple"
              />
            </div>
          </div>

          {/* Admin Section */}
          <div className="col-span-full mt-4">
            <h2 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2 border-b pb-2">
              <School className="w-5 h-5 text-orange-600" />
              Menu Admin
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <MenuCard 
                href="/admin/academic-years"
                title="Tahun Ajaran"
                description="Atur periode akademik sekolah."
                icon={<Calendar className="w-6 h-6 text-orange-600" />}
                color="orange"
              />
              <MenuCard 
                href="/admin/classes"
                title="Manajemen Kelas"
                description="Atur rombel dan wali kelas."
                icon={<School className="w-6 h-6 text-emerald-600" />}
                color="emerald"
              />
              <MenuCard 
                href="/admin/students"
                title="Data Siswa"
                description="Database induk siswa (NISN)."
                icon={<GraduationCap className="w-6 h-6 text-teal-600" />}
                color="teal"
              />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

function MenuCard({ href, title, description, icon, color }: { href: string, title: string, description: string, icon: React.ReactNode, color: string }) {
  const colorClasses = {
    blue: "group-hover:border-blue-200 group-hover:bg-blue-50",
    indigo: "group-hover:border-indigo-200 group-hover:bg-indigo-50",
    purple: "group-hover:border-purple-200 group-hover:bg-purple-50",
    orange: "group-hover:border-orange-200 group-hover:bg-orange-50",
    emerald: "group-hover:border-emerald-200 group-hover:bg-emerald-50",
    teal: "group-hover:border-teal-200 group-hover:bg-teal-50",
  }[color] || "group-hover:border-gray-200 group-hover:bg-gray-50";

  return (
    <Link 
      href={href}
      className={`block p-6 bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-all duration-200 group ${colorClasses}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="p-3 bg-gray-50 rounded-lg group-hover:bg-white group-hover:shadow-sm transition-all border border-transparent group-hover:border-gray-100">
          {icon}
        </div>
      </div>
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 leading-relaxed">{description}</p>
    </Link>
  );
}
