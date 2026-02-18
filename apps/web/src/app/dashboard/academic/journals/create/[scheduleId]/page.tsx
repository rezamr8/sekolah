"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Save, ArrowLeft, Camera } from "lucide-react";

export default function CreateJournalPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const scheduleId = params.scheduleId as string;

  const [formData, setFormData] = useState({
    topic: "",
    notes: "",
    evidence: ""
  });

  // Fetch Schedule Details
  const { data: schedule, isLoading } = useQuery({
    queryKey: ["schedule", scheduleId],
    queryFn: async () => {
      const res = await api.get(`/schedules/${scheduleId}`);
      return res.data;
    },
  });

  // Mutation to Create Journal
  const mutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      return await api.post("/journals", {
        scheduleId,
        ...data
      });
    },
    onSuccess: () => {
      toast.success("Jurnal berhasil disimpan!");
      queryClient.invalidateQueries({ queryKey: ["journals-history"] });
      router.push("/dashboard/academic/journals");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Gagal menyimpan jurnal");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.topic) return toast.error("Topik materi harus diisi");
    mutation.mutate(formData);
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 font-display">Loading info jadwal...</div>;
  }

  return (
    <div className="font-display">
      <div className="max-w-3xl mx-auto">
        
        <Link href="/dashboard/academic/journals" className="inline-flex items-center text-slate-500 hover:text-slate-900 mb-6 transition-colors font-medium text-sm">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Kembali ke Jurnal
        </Link>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Header Info */}
          <div className="bg-[#ec5b13] p-6 text-white">
            <h1 className="text-xl font-bold mb-1">Input Jurnal Mengajar</h1>
            <div className="flex flex-wrap gap-4 text-orange-100 text-sm mt-2">
              <span className="bg-white/20 px-2 py-1 rounded font-medium">
                {schedule?.subject?.name}
              </span>
              <span className="bg-white/20 px-2 py-1 rounded font-medium">
                Kelas {schedule?.class?.name}
              </span>
              <span className="bg-white/20 px-2 py-1 rounded font-medium">
                {schedule?.startTime} - {schedule?.endTime}
              </span>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Topik / Materi Pembelajaran <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.topic}
                onChange={(e) => setFormData({...formData, topic: e.target.value})}
                placeholder="Contoh: Aljabar Linear - Pertemuan 1"
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all text-slate-800"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Catatan / Kendala (Opsional)
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                placeholder="Catatan khusus mengenai siswa atau kendala teknis..."
                rows={4}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all resize-none text-slate-800"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Bukti Foto Kegiatan
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Camera className="absolute left-3 top-3 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={formData.evidence}
                    onChange={(e) => setFormData({...formData, evidence: e.target.value})}
                    placeholder="https://..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all text-slate-800"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-1">Masukkan URL gambar (fitur upload segera hadir).</p>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <button
                type="submit"
                disabled={mutation.isPending}
                className="w-full bg-[#ec5b13] hover:bg-[#d64e0c] text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-orange-900/10"
              >
                {mutation.isPending ? (
                  "Menyimpan..."
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Simpan Jurnal
                  </>
                )}
              </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
}
