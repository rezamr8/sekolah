"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { toast } from "sonner";
import { Loader2, Building2, Save } from "lucide-react";

const API = "http://localhost:3000";

export default function SchoolProfilePage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    phone: "",
    email: "",
    principalName: "",
    vision: "",
    mission: ""
  });

  const { data, isLoading } = useSWR(`${API}/school-profile`, fetcher);

  // If data exists, populate form
  if (data?.data && !isLoading && formData.name === "") {
    const profile = data.data;
    setFormData({
      name: profile.name || "",
      address: profile.address || "",
      phone: profile.phone || "",
      email: profile.email || "",
      principalName: profile.principalName || "",
      vision: profile.vision || "",
      mission: profile.mission || ""
    });
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await fetch(`${API}/school-profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      toast.success("Profil sekolah berhasil disimpan");
      mutate(`${API}/school-profile`);
    } catch {
      toast.error("Gagal menyimpan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display -m-6 lg:-m-8">
      <nav className="bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center gap-4">
        <div className="bg-[#ec5b13] p-2 rounded-lg">
          <Building2 className="text-white w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold">Profil Sekolah</h1>
      </nav>

      <main className="p-6">
        <div className="max-w-3xl">
          {isLoading ? (
            <div className="flex justify-center p-12">
              <Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" />
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-[#ec5b13]/10 p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">Nama Sekolah</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                    value={formData.name}
                    onChange={e => handleChange("name", e.target.value)}
                    placeholder="SMA Negeri 1..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">Nomor Telepon</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                    value={formData.phone}
                    onChange={e => handleChange("phone", e.target.value)}
                    placeholder="021-xxx..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">Email</label>
                  <input
                    type="email"
                    className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                    value={formData.email}
                    onChange={e => handleChange("email", e.target.value)}
                    placeholder="sekolah@email.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-600 mb-2">Nama Kepala Sekolah</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                    value={formData.principalName}
                    onChange={e => handleChange("principalName", e.target.value)}
                    placeholder="Dr. Nama Kepala Sekolah"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Alamat</label>
                <textarea
                  className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                  rows={3}
                  value={formData.address}
                  onChange={e => handleChange("address", e.target.value)}
                  placeholder="Jl. Pendidikan No. xxx, Kota..."
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Visi</label>
                <textarea
                  className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                  rows={3}
                  value={formData.vision}
                  onChange={e => handleChange("vision", e.target.value)}
                  placeholder="Visi sekolah..."
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Misi</label>
                <textarea
                  className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg"
                  rows={4}
                  value={formData.mission}
                  onChange={e => handleChange("mission", e.target.value)}
                  placeholder="1. Misi pertama...&#10;2. Misi kedua..."
                />
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 bg-[#ec5b13] text-white px-6 py-2.5 rounded-lg font-semibold disabled:opacity-50"
                >
                  {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                  {isSubmitting ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
