"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Save, ArrowLeft, Camera, UploadCloud, X } from "lucide-react";

export default function CreateJournalPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const scheduleId = params.scheduleId as string;

  const [formData, setFormData] = useState({
    topic: "",
    notes: ""
  });

  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);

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
    mutationFn: async () => {
      const form = new FormData();
      form.append("scheduleId", scheduleId);
      form.append("topic", formData.topic);
      if (formData.notes) form.append("notes", formData.notes);

      evidenceFiles.forEach((file) => {
        form.append("evidenceFiles", file);
      });

      return await api.post("/journals", form, {
        headers: { "Content-Type": "multipart/form-data" }
      });
    },
    onSuccess: () => {
      toast.success("Jurnal berhasil disimpan!");
      queryClient.invalidateQueries({ queryKey: ["journals-history"] });
      router.push("/admin/academic/journals");
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || "Gagal menyimpan jurnal");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.topic) return toast.error("Topik materi harus diisi");
    mutation.mutate();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setEvidenceFiles(prev => [...prev, ...Array.from(e.target.files as FileList)]);
    }
  };

  const removeFile = (index: number) => {
    setEvidenceFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (isLoading) {
    return <div className="p-8 text-center text-slate-500 font-display">Loading info jadwal...</div>;
  }

  return (
    <div className="font-display">
      <div className="max-w-3xl mx-auto">

        <Link href="/admin/academic/journals" className="inline-flex items-center text-slate-500 hover:text-slate-900 mb-6 transition-colors font-medium text-sm">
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
                onChange={(e) => setFormData({ ...formData, topic: e.target.value })}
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
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Catatan khusus mengenai siswa atau kendala teknis..."
                rows={4}
                className="w-full px-4 py-2.5 rounded-lg border border-slate-200 focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none transition-all resize-none text-slate-800"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Bukti Foto Kegiatan (Opsional)
              </label>
              <div className="flex items-center justify-center w-full">
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-slate-300 border-dashed rounded-lg cursor-pointer bg-slate-50 hover:bg-slate-100 transition-colors">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <UploadCloud className="w-8 h-8 text-slate-400 mb-2" />
                    <p className="mb-1 text-sm text-slate-500 font-semibold">Klik untuk unggah foto kegiatan</p>
                    <p className="text-xs text-slate-500">Maks. batas file 5MB per gambar (Bisa lebih dari 1 file)</p>
                  </div>
                  <input type="file" className="hidden" multiple accept="image/*" onChange={handleFileChange} />
                </label>
              </div>

              {/* Preview List */}
              {evidenceFiles.length > 0 && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {evidenceFiles.map((file, idx) => (
                    <div key={idx} className="relative group bg-slate-100 rounded-lg p-2.5 flex items-center gap-3 border border-slate-200 shadow-sm">
                      <div className="bg-white p-1.5 rounded-md text-orange-600 shadow-sm">
                        <Camera className="w-4 h-4" />
                      </div>
                      <div className="flex-1 truncate text-xs font-medium text-slate-700">
                        {file.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="p-1.5 hover:bg-red-100 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-slate-100">
              <div className="mb-5 bg-orange-50 border border-orange-100 p-4 rounded-lg text-center">
                <p className="text-sm text-slate-600">
                  Anda akan mengirimkan jurnal untuk mata pelajaran:
                </p>
                <div className="font-bold text-slate-800 mt-1 text-base">
                  {schedule?.subject?.name} <span className="text-slate-500 font-normal mx-1">&bull;</span> Kelas {schedule?.class?.name}
                </div>
              </div>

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
