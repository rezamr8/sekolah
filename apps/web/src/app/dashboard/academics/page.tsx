import { WelcomeHeader } from "@/components/ui/welcome-header";

export default function AcademicsPage() {
  return (
    <div className="space-y-8">
      <WelcomeHeader
        title="Akademik & Pembelajaran"
        description="Kelola jadwal, presensi, penilaian, dan materi pembelajaran di sini."
        variant="compact"
      />

      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-bold text-gray-900">Modul Akademik</h3>
        <p className="mt-2 text-gray-600">Fitur sedang dalam pengembangan (placeholder).</p>
      </div>
    </div>
  );
}
