"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import Link from "next/link";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { Calendar, Plus, History, Clock } from "lucide-react";

export default function JournalsPage() {
  // Fetch Schedules for Today (Simulation: Fetch all monday schedules for now since seed is MONDAY)
  // In real app, we filter by current dayOfWeek
  const { data: schedules, isLoading: loadingSchedules } = useQuery({
    queryKey: ["schedules-today"],
    queryFn: async () => {
      const res = await api.get("/schedules"); // Need to filter by teacherId in real auth context
      return res.data.data; // Assuming API returns { data: [] }
    },
  });

  // Fetch Journal History
  const { data: journals, isLoading: loadingJournals } = useQuery({
    queryKey: ["journals-history"],
    queryFn: async () => {
      const res = await api.get("/journals");
      return res.data.data;
    },
  });

  return (
    <div className="font-display">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Jurnal Mengajar</h1>
            <p className="text-slate-500">
              {format(new Date(), "EEEE, d MMMM yyyy", { locale: idLocale })}
            </p>
          </div>
        </div>

        {/* Section: Jadwal Hari Ini */}
        <section className="mb-10">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#ec5b13]" />
            Jadwal Pelajaran Hari Ini
          </h2>
          
          {loadingSchedules ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-24 bg-slate-200 animate-pulse rounded-xl"></div>
              ))}
            </div>
          ) : schedules?.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-300">
              <p className="text-slate-500">Tidak ada jadwal mengajar hari ini.</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {schedules?.map((schedule: any) => (
                <div key={schedule.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center hover:border-[#ec5b13]/50 transition-colors">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="bg-orange-100 text-[#ec5b13] text-xs font-bold px-2 py-1 rounded">
                        {schedule.startTime} - {schedule.endTime}
                      </span>
                      <h3 className="font-bold text-slate-900">{schedule.subject.name}</h3>
                    </div>
                    <p className="text-slate-600 text-sm">
                      Kelas: <span className="font-medium text-slate-800">{schedule.class.name}</span>
                    </p>
                  </div>
                  
                  <Link 
                    href={`/dashboard/academic/journals/create/${schedule.id}`}
                    className="flex items-center gap-2 bg-[#ec5b13] hover:bg-[#d64e0c] text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-lg shadow-orange-900/20"
                  >
                    <Plus className="w-4 h-4" />
                    Isi Jurnal
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Section: Riwayat Jurnal */}
        <section>
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <History className="w-5 h-5 text-slate-600" />
            Riwayat Jurnal Terakhir
          </h2>

          {loadingJournals ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-slate-200 animate-pulse rounded-xl"></div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3">Tanggal</th>
                    <th className="px-6 py-3">Mapel / Kelas</th>
                    <th className="px-6 py-3">Materi</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {journals?.map((journal: any) => (
                    <tr key={journal.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 text-slate-600">
                        {format(new Date(journal.date), "dd MMM yyyy", { locale: idLocale })}
                      </td>
                      <td className="px-6 py-3">
                        <div className="font-bold text-slate-900">{journal.schedule.subject.name}</div>
                        <div className="text-xs text-slate-500">{journal.schedule.class.name}</div>
                      </td>
                      <td className="px-6 py-3 text-slate-800">{journal.topic}</td>
                      <td className="px-6 py-3">
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-bold bg-green-100 text-green-800">
                          Selesai
                        </span>
                      </td>
                    </tr>
                  ))}
                  {journals?.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                        Belum ada riwayat jurnal.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
