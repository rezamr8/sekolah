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
    href: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Administrasi Utama",
    href: "/admin",
    items: [
      {
        title: "Manajemen User",
        href: "/admin/users",
        icon: Users,
      },
      {
        title: "Data Guru",
        href: "/teachers",
        icon: Briefcase,
      },
      {
        title: "Profil Siswa",
        href: "/students",
        icon: GraduationCap,
      },
      {
        title: "Tahun Ajaran",
        href: "/academic-years",
        icon: CalendarDays,
      },
      {
        title: "Kelas",
        href: "/class-rooms",
        icon: FolderKanban,
      },
      {
        title: "Mata Pelajaran",
        href: "/subjects",
        icon: ListTodo,
      },
      {
        title: "PPDB Online",
        href: "/admin/ppdb",
        icon: FileText,
      },
    ],
  },
  {
    title: "Akademik & Belajar",
    href: "/academic",
    items: [
      {
        title: "Jadwal Pelajaran",
        href: "/academic/schedule",
        icon: Calendar,
      },
      {
        title: "Jurnal Mengajar",
        href: "/academic/journals",
        icon: History,
      },
      {
        title: "Presensi / Absensi",
        href: "/academic/attendance",
        icon: CheckSquare,
      },
      {
        title: "E-Rapor & Penilaian",
        href: "/academic/grades",
        icon: UserCheck,
      },
      {
        title: "LMS & Tugas",
        href: "/academic/lms",
        icon: BookOpen,
      },
    ],
  },
  {
    title: "Keuangan (SPP)",
    href: "/finance",
    items: [
      {
        title: "Tagihan & SPP",
        href: "/finance/billing",
        icon: CreditCard,
      },
      {
        title: "Laporan Keuangan",
        href: "/finance/reports",
        icon: FileText,
      },
    ],
  },
  {
    title: "Komunikasi",
    href: "/communication",
    items: [
      {
        title: "Portal Orang Tua",
        href: "/communication/portal",
        icon: MessageCircle,
      },
      {
        title: "Pengumuman",
        href: "/communication/announcements",
        icon: MessageCircle,
      },
    ],
  },
  {
    title: "Sarana & Prasarana",
    href: "/assets",
    items: [
      {
        title: "Perpustakaan",
        href: "/assets/library",
        icon: Library,
      },
      {
        title: "Inventaris Aset",
        href: "/assets/inventory",
        icon: Package,
      },
    ],
  },
];
