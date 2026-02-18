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
  History,
  Settings,
  ClipboardList,
  UserCog
} from "lucide-react";

export type NavItem = {
  title: string;
  href: string;
  icon?: any;
  items?: NavItem[];
  roles?: string[];
};

const iconProps = { className: "w-5 h-5" };

export const dashboardNav: NavItem[] = [
  {
    title: "Overview",
    href: "/",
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
    title: "Data Master",
    href: "/data",
    icon: UserCog,
    roles: ["ADMIN"],
    items: [
      {
        title: "Data Guru",
        href: "/teachers",
        icon: Briefcase,
      },
      {
        title: "Data Siswa",
        href: "/students",
        icon: GraduationCap,
      },
    ],
  },
  {
    title: "Akademik",
    href: "/academic",
    icon: BookOpen,
    roles: ["ADMIN", "TEACHER"],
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
        roles: ["TEACHER"],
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
    ],
  },
  {
    title: "Keuangan",
    href: "/finance",
    icon: CreditCard,
    roles: ["ADMIN"],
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
    icon: MessageCircle,
    roles: ["ADMIN", "TEACHER"],
    items: [
      {
        title: "Pengumuman",
        href: "/communication/announcements",
        icon: MessageCircle,
      },
    ],
  },
  {
    title: "Sarana",
    href: "/assets",
    icon: Package,
    roles: ["ADMIN"],
    items: [
      {
        title: "Perpustakaan",
        href: "/assets/library",
        icon: Library,
      },
      {
        title: "Inventaris",
        href: "/assets/inventory",
        icon: Package,
      },
    ],
  },
];
