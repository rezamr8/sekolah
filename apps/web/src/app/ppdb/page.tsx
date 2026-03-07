"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Send, CheckCircle } from "lucide-react";

const API = "http://localhost:3000";

export default function PPDBRegistrationPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [formData, setFormData] = useState({
    studentName: "",
    studentNisn: "",
    gender: "LAKI_LAKI",
    birthPlace: "",
    birthDate: "",
    address: "",
    religion: "ISLAM",
    parentName: "",
    parentPhone: "",
    parentOccupation: "",
    schoolOrigin: "",
    graduationYear: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API}/ppdb`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (data.success) {
        setIsSuccess(true);
        toast.success("Pendaftaran berhasil! Catat nomor registrasi Anda: " + data.registration.registrationNumber);
      } else {
        toast.error(data.error || "Pendaftaran gagal");
      }
    } catch {
      toast.error("Terjadi kesalahan");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (isSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#ec5b13] to-orange-400 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-800 mb-2">Pendaftaran Berhasil!</h1>
          <p className="text-slate-600 mb-6">Terima kasih telah mendaftar. Silakan catat nomor registrasi Anda untuk seguimiento.</p>
          <button onClick={() => { setIsSuccess(false); setFormData({
            studentName: "",
            studentNisn: "",
            gender: "LAKI_LAKI",
            birthPlace: "",
            birthDate: "",
            address: "",
            religion: "ISLAM",
            parentName: "",
            parentPhone: "",
            parentOccupation: "",
            schoolOrigin: "",
            graduationYear: ""
          }); }} className="text-[#ec5b13] font-semibold hover:underline">
            Daftar lagi
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#ec5b13] to-orange-400 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">PPDB Online</h1>
          <p className="text-white/80">Penerimaan Peserta Didik Baru Tahun Ajaran 2026/2027</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-2xl p-8 space-y-8">
          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-4 pb-2 border-b border-slate-200">Data Siswa</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Nama Lengkap <span className="text-red-500">*</span></label>
                <input required type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.studentName} onChange={e => handleChange("studentName", e.target.value)} placeholder="Nama lengkap siswa" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">NISN</label>
                <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.studentNisn} onChange={e => handleChange("studentNisn", e.target.value)} placeholder="Nomor NISN" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Jenis Kelamin <span className="text-red-500">*</span></label>
                <select required className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.gender} onChange={e => handleChange("gender", e.target.value)}>
                  <option value="LAKI_LAKI">Laki-laki</option>
                  <option value="PEREMPUAN">Perempuan</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Tempat Lahir</label>
                <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.birthPlace} onChange={e => handleChange("birthPlace", e.target.value)} placeholder="Kota lahir" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Tanggal Lahir</label>
                <input type="date" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.birthDate} onChange={e => handleChange("birthDate", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Agama</label>
                <select className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.religion} onChange={e => handleChange("religion", e.target.value)}>
                  <option value="ISLAM">Islam</option>
                  <option value="KRISTEN">Kristen</option>
                  <option value="KATOLIK">Katolik</option>
                  <option value="HINDU">Hindu</option>
                  <option value="BUDHA">Budha</option>
                  <option value="KONGHUCU">Konghucu</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-slate-600 mb-2">Alamat</label>
                <textarea className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" rows={2} value={formData.address} onChange={e => handleChange("address", e.target.value)} placeholder="Alamat lengkap siswa" />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-4 pb-2 border-b border-slate-200">Data Orang Tua</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Nama Orang Tua/Wali</label>
                <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.parentName} onChange={e => handleChange("parentName", e.target.value)} placeholder="Nama ayah/ibu/wali" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Nomor Telepon</label>
                <input type="tel" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.parentPhone} onChange={e => handleChange("parentPhone", e.target.value)} placeholder="Nomor HP aktif" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-bold text-slate-600 mb-2">Pekerjaan Orang Tua</label>
                <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.parentOccupation} onChange={e => handleChange("parentOccupation", e.target.value)} placeholder="Pekerjaan ayah/ibu" />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-slate-800 mb-4 pb-2 border-b border-slate-200">Data Sekolah Asal</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Nama Sekolah Asal</label>
                <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.schoolOrigin} onChange={e => handleChange("schoolOrigin", e.target.value)} placeholder="Nama SMP/MTs asal" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-600 mb-2">Tahun Lulus</label>
                <input type="number" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg" value={formData.graduationYear} onChange={e => handleChange("graduationYear", e.target.value)} placeholder="Tahun lulus" />
              </div>
            </div>
          </div>

          <div className="pt-4">
            <button type="submit" disabled={isSubmitting} className="w-full flex items-center justify-center gap-2 bg-[#ec5b13] text-white px-6 py-3 rounded-xl font-bold text-lg disabled:opacity-50">
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
              {isSubmitting ? "Mengirim..." : "Kirim Pendaftaran"}
            </button>
          </div>
        </form>

        <p className="text-center text-white/70 mt-6 text-sm">
          Atau hubungi kami di: info@sekolah.sch.id | (021) 123-4567
        </p>
      </div>
    </div>
  );
}
