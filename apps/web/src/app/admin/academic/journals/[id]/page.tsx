"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useParams } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { ArrowLeft, Calendar, Clock, BookOpen, User, Image as ImageIcon } from "lucide-react";

export default function ViewJournalPage() {
    const params = useParams();
    const id = params.id as string;

    const { data: journal, isLoading } = useQuery({
        queryKey: ["journal", id],
        queryFn: async () => {
            const res = await api.get(`/journals/${id}`);
            return res.data;
        },
    });

    if (isLoading) {
        return <div className="p-8 text-center text-slate-500 font-display">Memuat detail jurnal...</div>;
    }

    if (!journal) {
        return (
            <div className="font-display max-w-3xl mx-auto text-center py-12">
                <h2 className="text-2xl font-bold text-slate-700">Jurnal Tidak Ditemukan</h2>
                <Link href="/admin/academic/journals" className="text-[#ec5b13] hover:underline mt-4 inline-block">
                    Kembali ke Riwayat Jurnal
                </Link>
            </div>
        );
    }

    let evidenceUrls: string[] = [];
    try {
        if (journal.evidence) {
            const parsed = JSON.parse(journal.evidence);
            if (Array.isArray(parsed)) {
                evidenceUrls = parsed;
            } else {
                evidenceUrls = [journal.evidence];
            }
        }
    } catch (e) {
        evidenceUrls = journal.evidence ? [journal.evidence] : [];
    }

    return (
        <div className="font-display">
            <div className="max-w-4xl mx-auto">
                <Link href="/admin/academic/journals" className="inline-flex items-center text-slate-500 hover:text-slate-900 mb-6 transition-colors font-medium text-sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Kembali ke Daftar Jurnal
                </Link>

                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    {/* Header */}
                    <div className="bg-slate-900 p-6 md:p-8 text-white relative overflow-hidden">
                        <div className="absolute top-0 right-0 p-8 opacity-10">
                            <BookOpen className="w-48 h-48 -mr-12 -mt-12 rotate-12" />
                        </div>

                        <div className="relative z-10">
                            <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold mb-4 backdrop-blur-sm shadow-sm">
                                <Calendar className="w-3.5 h-3.5 mr-2" />
                                {format(new Date(journal.date), "EEEE, dd MMMM yyyy", { locale: idLocale })}
                            </span>
                            <h1 className="text-2xl md:text-3xl font-bold mb-2 text-white">
                                {journal.schedule?.subject?.name}
                            </h1>
                            <div className="flex flex-wrap items-center gap-4 text-slate-300 text-sm">
                                <div className="flex items-center gap-1.5">
                                    <span className="font-medium bg-white/10 px-2 py-0.5 rounded text-white">Kelas {journal.schedule?.class?.name}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Clock className="w-4 h-4" />
                                    <span>{journal.schedule?.startTime} - {journal.schedule?.endTime}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 md:p-8">
                        <div className="mb-8 p-4 bg-orange-50 border border-orange-100 rounded-xl flex items-start gap-4">
                            <div className="p-3 bg-white rounded-lg shadow-sm text-orange-500">
                                <User className="w-6 h-6" />
                            </div>
                            <div>
                                <p className="text-xs font-bold text-orange-400 uppercase tracking-wider mb-0.5">Guru Pengajar / Inval</p>
                                <p className="text-slate-900 font-bold">{journal.teacher?.fullName}</p>
                                {journal.teacher?.nip && <p className="text-xs text-slate-500 mt-0.5">NIP: {journal.teacher.nip}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="md:col-span-2 space-y-8">
                                <section>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Materi / Topik Pembelajaran</h3>
                                    <div className="text-base font-medium text-slate-800 bg-slate-50 border border-slate-100 p-4 rounded-xl">
                                        {journal.topic}
                                    </div>
                                </section>

                                <section>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Catatan & Kendala</h3>
                                    {journal.notes ? (
                                        <div className="text-slate-700 bg-white border border-slate-200 p-4 rounded-xl whitespace-pre-wrap leading-relaxed text-sm">
                                            {journal.notes}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-slate-400 italic">Tidak ada catatan</p>
                                    )}
                                </section>
                            </div>

                            <div className="md:col-span-1 border-t md:border-t-0 md:border-l border-slate-100 pt-6 md:pt-0 md:pl-8">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                                    <ImageIcon className="w-4 h-4" /> Bukti Kegiatan
                                </h3>

                                {evidenceUrls.length > 0 ? (
                                    <div className="grid grid-cols-2 lg:grid-cols-1 gap-3">
                                        {evidenceUrls.map((url, idx) => (
                                            <a
                                                key={idx}
                                                href={`http://localhost:3000${url}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group block rounded-xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition-all relative cursor-zoom-in"
                                                title="Klik untuk memperbesar gambar"
                                            >
                                                <img
                                                    src={`http://localhost:3000${url}`}
                                                    alt="Bukti"
                                                    className="w-full h-32 md:h-40 object-cover group-hover:scale-105 transition-transform duration-300"
                                                    onError={(e) => {
                                                        // Fallback in case link is an external text url
                                                        if (!url.startsWith('/')) {
                                                            (e.target as HTMLImageElement).src = url;
                                                        }
                                                    }}
                                                />
                                            </a>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center p-6 bg-slate-50 border border-slate-100 rounded-xl">
                                        <ImageIcon className="w-8 h-8 text-slate-300 mx-auto mb-2 opacity-50" />
                                        <p className="text-xs text-slate-500">Tidak ada foto dilampirkan</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
