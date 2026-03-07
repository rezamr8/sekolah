import {
  BookOpen,
  Calendar,
  CheckSquare,
  CreditCard,
  FileText,
  LayoutDashboard,
  Library,
  MessageCircle,
  Package,
  UserCheck,
  Users,
  CalendarDays,
  FolderKanban,
  ListTodo,
  GraduationCap,
  Briefcase,
  History,
  Settings,
  UserCog,
  Building2,
  NotebookTabs
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon?: any;
  items?: NavItem[];
  roles?: string[];
};

export const dashboardNav: NavItem[] = [
  {
    title: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Administrasi",
    href: "/admin",
    icon: Settings,
    roles: ["ADMIN"],
    items: [
      {
        title: "Manajemen User",
        href: "/admin/users",
        icon: Users,
      },
      {
        title: "Tahun Ajaran",
        href: "/admin/academic-years",
        icon: CalendarDays,
      },
      {
        title: "Kelas",
        href: "/admin/class-rooms",
        icon: FolderKanban,
      },
      {
        title: "Mata Pelajaran",
        href: "/admin/subjects",
        icon: ListTodo,
      },
      {
        title: "PPDB Online",
        href: "/admin/ppdb",
        icon: FileText,
      },
      {
        title: "Profil Sekolah",
        href: "/admin/school-profile",
        icon: Building2,
      },
    ],
  },
  {
    title: "Data Master",
    href: "/data",
    icon: UserCog,
    roles: ["ADMIN"],
    items: [
      {
        title: "Data Guru",
        href: "/admin/teachers",
        icon: Briefcase,
      },
      {
        title: "Data Siswa",
        href: "/admin/students",
        icon: GraduationCap,
      },
    ],
  },
  {
    title: "Akademik",
    href: "/admin/academic",
    icon: BookOpen,
    roles: ["ADMIN", "TEACHER"],
    items: [
      {
        title: "Jadwal Pelajaran",
        href: "/admin/academic/schedule",
        icon: Calendar,
      },
      {
        title: "Jurnal Mengajar",
        href: "/admin/academic/journals",
        icon: History,
        roles: ["TEACHER"],
      },
      {
        title: "Presensi / Absensi",
        href: "/admin/academic/attendance",
        icon: CheckSquare,
      },
      {
        title: "Laporan Kehadiran",
        href: "/admin/academic/attendance-report",
        icon: FileText,
      },
      {
        title: "Guru Inval / Absen",
        href: "/admin/academic/teacher-absence",
        icon: UserCog,
        roles: ["ADMIN", "TEACHER"],
      },
      {
        title: "E-Rapor & Penilaian",
        href: "/admin/academic/grades",
        icon: UserCheck,
      },
      {
        title: "Tugas & Penugasan",
        href: "/admin/task-assignments",
        icon: NotebookTabs,
      },
    ],
  },

  {
    title: "Area Siswa",
    href: "/student",
    icon: GraduationCap,
    roles: ["STUDENT"],
    items: [
      {
        title: "Dashboard Siswa",
        href: "/student/dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
];
