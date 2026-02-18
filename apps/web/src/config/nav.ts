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
  School,
  UserCheck,
  Users,
  CalendarDays,
  FolderKanban,
  ListTodo,
  GraduationCap,
  Briefcase,
  History
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon?: any;
  items?: NavItem[];
};

export const dashboardNav: NavItem[] = [
  {
    title: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Administrasi Utama",
    href: "/dashboard/admin",
    items: [
      {
        title: "Manajemen User",
        href: "/dashboard/admin/users",
        icon: Users,
      },
      {
        title: "Data Guru",
        href: "/dashboard/teachers",
        icon: Briefcase,
      },
      {
        title: "Profil Siswa",
        href: "/dashboard/students",
        icon: GraduationCap,
      },
      {
        title: "Tahun Ajaran",
        href: "/dashboard/academic-years",
        icon: CalendarDays,
      },
      {
        title: "Kelas",
        href: "/dashboard/class-rooms",
        icon: FolderKanban,
      },
      {
        title: "Mata Pelajaran",
        href: "/dashboard/subjects",
        icon: ListTodo,
      },
      {
        title: "PPDB Online",
        href: "/dashboard/admin/ppdb",
        icon: FileText,
      },
    ],
  },
  {
    title: "Akademik & Belajar",
    href: "/dashboard/academic",
    items: [
      {
        title: "Jadwal Pelajaran",
        href: "/dashboard/academic/schedule",
        icon: Calendar,
      },
      {
        title: "Jurnal Mengajar",
        href: "/dashboard/academic/journals",
        icon: History,
      },
      {
        title: "Presensi / Absensi",
        href: "/dashboard/academic/attendance",
        icon: CheckSquare,
      },
      {
        title: "E-Rapor & Penilaian",
        href: "/dashboard/academic/grades",
        icon: UserCheck,
      },
      {
        title: "LMS & Tugas",
        href: "/dashboard/academic/lms",
        icon: BookOpen,
      },
    ],
  },
  {
    title: "Keuangan (SPP)",
    href: "/dashboard/finance",
    items: [
      {
        title: "Tagihan & SPP",
        href: "/dashboard/finance/billing",
        icon: CreditCard,
      },
      {
        title: "Laporan Keuangan",
        href: "/dashboard/finance/reports",
        icon: FileText,
      },
    ],
  },
  {
    title: "Komunikasi",
    href: "/dashboard/communication",
    items: [
      {
        title: "Portal Orang Tua",
        href: "/dashboard/communication/portal",
        icon: MessageCircle,
      },
      {
        title: "Pengumuman",
        href: "/dashboard/communication/announcements",
        icon: MessageCircle,
      },
    ],
  },
  {
    title: "Sarana & Prasarana",
    href: "/dashboard/assets",
    items: [
      {
        title: "Perpustakaan",
        href: "/dashboard/assets/library",
        icon: Library,
      },
      {
        title: "Inventaris Aset",
        href: "/dashboard/assets/inventory",
        icon: Package,
      },
    ],
  },
];
