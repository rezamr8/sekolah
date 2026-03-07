"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { toast } from "sonner";
import { Loader2, FileText, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

const API = "http://localhost:3000";

export default function PPDBAdminPage() {
  const [statusFilter, setStatusFilter] = useState("ALL");
  const { data, isLoading } = useSWR(`${API}/ppdb?status=${statusFilter}&limit=100`, fetcher);
  const registrations = data?.data || [];

  const updateStatus = async (id: string, status: string) => {
    try {
      await fetch(`${API}/ppdb/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      mutate(`${API}/ppdb?status=${statusFilter}&limit=100`);
      toast.success("Status updated");
    } catch {
      toast.error("Failed to update");
    }
  };

  const statusColors: Record<string, string> = {
    PENDING: "bg-yellow-100 text-yellow-700",
    ACCEPTED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
    WAITING_LIST: "bg-blue-100 text-blue-700"
  };

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display -m-6 lg:-m-8">
      <nav className="bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg"><FileText className="text-white w-6 h-6" /></div>
          <h1 className="text-xl font-bold">PPDB Online - Admin</h1>
        </div>
      </nav>

      <main className="p-6">
        <div className="flex gap-2 mb-6">
          {["ALL", "PENDING", "ACCEPTED", "REJECTED", "WAITING_LIST"].map((status) => (
            <button key={status} onClick={() => setStatusFilter(status)} className={cn(
              "px-4 py-2 rounded-lg text-sm font-semibold",
              statusFilter === status ? "bg-[#ec5b13] text-white" : "bg-white border border-[#ec5b13]/10 text-slate-600 hover:bg-[#ec5b13]/5"
            )}>{status === "ALL" ? "Semua" : status}</button>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-[#ec5b13]/10 overflow-hidden">
          {isLoading ? <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-[#ec5b13]" /></div> : (
            <table className="w-full text-left">
              <thead><tr className="bg-[#f8f6f6] border-b border-[#ec5b13]/10">
                <th className="px-6 py-4 font-semibold text-xs text-slate-500">No. Daftar</th>
                <th className="px-6 py-4 font-semibold text-xs text-slate-500">Nama Siswa</th>
                <th className="px-6 py-4 font-semibold text-xs text-slate-500">Gender</th>
                <th className="px-6 py-4 font-semibold text-xs text-slate-500">Ortu/Wali</th>
                <th className="px-6 py-4 font-semibold text-xs text-slate-500">Status</th>
                <th className="px-6 py-4 font-semibold text-xs text-slate-500 text-right">Aksi</th>
              </tr></thead>
              <tbody className="divide-y divide-[#ec5b13]/5">
                {registrations.map((r: any) => (
                  <tr key={r.id} className="hover:bg-[#ec5b13]/5">
                    <td className="px-6 py-4 font-medium">{r.registrationNumber}</td>
                    <td className="px-6 py-4">{r.studentName}</td>
                    <td className="px-6 py-4">{r.gender}</td>
                    <td className="px-6 py-4 text-sm text-slate-500">{r.parentName}</td>
                    <td className="px-6 py-4"><span className={cn("px-2 py-1 rounded text-xs font-bold", statusColors[r.status])}>{r.status}</span></td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => updateStatus(r.id, "ACCEPTED")} className="p-2 rounded-lg text-green-500 hover:bg-green-100"><Check className="w-4 h-4" /></button>
                        <button onClick={() => updateStatus(r.id, "REJECTED")} className="p-2 rounded-lg text-red-500 hover:bg-red-100"><X className="w-4 h-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
