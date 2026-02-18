"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { toast } from "sonner";
import { 
    Loader2, Plus, Calendar, BookOpen, User, Check, Trash, Eye, PenLine, ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

const ASSESSMENT_TYPES = [
    { value: "FORMATIVE", label: "Tugas / UH (Formatif)" },
    { value: "SUMMATIVE", label: "UTS / UAS (Sumatif)" },
    { value: "PROJECT", label: "Proyek (P5)" },
];

export default function GradesPage() {
    const [selectedClassId, setSelectedClassId] = useState("");
    const [selectedSubjectId, setSelectedSubjectId] = useState("");
    const [isCreating, setIsCreating] = useState(false);
    const [selectedAssessment, setSelectedAssessment] = useState<any>(null);
    
    const { data: classesData } = useSWR(`${API}/class-rooms`, fetcher);
    const classes = classesData?.data || classesData || [];

    const { data: subjectsData } = useSWR(`${API}/subjects`, fetcher);
    const subjects = subjectsData?.data || subjectsData || [];

    const { data: assessmentsData, mutate: mutateAssessments } = useSWR(
        selectedClassId ? `${API}/assessments/class/${selectedClassId}` : null,
        fetcher
    );
    const assessments = assessmentsData?.data || assessmentsData || [];

    const filteredAssessments = selectedSubjectId 
        ? assessments.filter((a: any) => a.subjectId === selectedSubjectId)
        : assessments;

    const { data: assessmentDetail, mutate: mutateDetail } = useSWR(
        selectedAssessment ? `${API}/assessments/${selectedAssessment.id}` : null,
        fetcher
    );

    const { data: classData } = useSWR(
        selectedClassId ? `${API}/class-rooms/${selectedClassId}` : null,
        fetcher
    );
    const students = classData?.students?.map((s: any) => s.student) || [];

    const { data: activeYear } = useSWR(`${API}/academic-years/active`, fetcher);
    
    const [newAssessment, setNewAssessment] = useState({
        title: "",
        type: "FORMATIVE",
        date: new Date().toISOString().split('T')[0],
    });

    const [gradesInput, setGradesInput] = useState<Record<string, number>>({});
    const [feedbackInput, setFeedbackInput] = useState<Record<string, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleCreateAssessment = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedClassId || !selectedSubjectId) {
            toast.error("Pilih Kelas dan Mapel terlebih dahulu");
            return;
        }

        setIsSubmitting(true);
        try {

            await fetch(`${API}/assessments`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...newAssessment,
                    classId: selectedClassId,
                    subjectId: selectedSubjectId,
                    teacherId: "teacher-id-placeholder", // TODO: Replace with real auth user
                    academicYearId: activeYear?.id,
                })
            });
            mutateAssessments();
            setIsCreating(false);
            setNewAssessment({ title: "", type: "FORMATIVE", date: new Date().toISOString().split('T')[0] });
            toast.success("Penilaian berhasil dibuat");
        } catch (error) {
            toast.error("Gagal membuat penilaian");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSaveGrades = async () => {
        if (!selectedAssessment) return;

        const gradesToSave = Object.entries(gradesInput).map(([studentId, score]) => ({
            studentId,
            score,
            feedback: feedbackInput[studentId] || ""
        }));

        setIsSubmitting(true);
        try {
            await fetch(`${API}/assessments/${selectedAssessment.id}/grades`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ grades: gradesToSave })
            });
            mutateDetail();
            toast.success("Nilai berhasil disimpan");
            setSelectedAssessment(null);
        } catch (error) {
            toast.error("Gagal menyimpan nilai");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openGrading = (assessment: any) => {
        setSelectedAssessment(assessment);
    };

    if (assessmentDetail && selectedAssessment && Object.keys(gradesInput).length === 0) {
        const existingGrades: Record<string, number> = {};
        const existingFeedback: Record<string, string> = {};
        
        assessmentDetail.grades.forEach((g: any) => {
            existingGrades[g.studentId] = g.score;
            if (g.feedback) existingFeedback[g.studentId] = g.feedback;
        });

        if (Object.keys(existingGrades).length > 0) {
             setGradesInput(existingGrades);
             setFeedbackInput(existingFeedback);
        }
    }

    return (
        <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8">
            {/* Page Header */}
            <nav className="relative bg-white border-b border-[#ec5b13]/10 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
                <div className="flex items-center gap-4">
                    <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
                        <User className="text-white w-6 h-6" />
                    </div>
                    <div>
                        <nav aria-label="Breadcrumb" className="flex text-xs text-slate-500 mb-0.5">
                            <ol className="flex items-center space-x-1">
                                <li><a className="hover:text-[#ec5b13] transition-colors" href="#">Akademik</a></li>
                                <li className="flex items-center gap-1">
                                    <ChevronRight className="w-3 h-3" />
                                    <span className="font-medium text-[#ec5b13]">E-Rapor & Penilaian</span>
                                </li>
                            </ol>
                        </nav>
                        <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">Input Nilai & E-Rapor</h1>
                    </div>
                </div>
            </nav>

            <main className="p-6 max-w-[1600px] mx-auto space-y-6">
                {/* Filters */}
                <div className="bg-white p-4 rounded-xl shadow-sm border border-[#ec5b13]/10 flex gap-4">
                    <select 
                        className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-[#ec5b13]/20"
                        value={selectedClassId}
                        onChange={e => setSelectedClassId(e.target.value)}
                    >
                        <option value="">Pilih Kelas</option>
                        {classes.map((c: any) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                    </select>
                    
                    <select 
                        className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none focus:ring-2 focus:ring-[#ec5b13]/20"
                        value={selectedSubjectId}
                        onChange={e => setSelectedSubjectId(e.target.value)}
                    >
                        <option value="">Pilih Mata Pelajaran</option>
                        {subjects.map((s: any) => (
                            <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                        ))}
                    </select>

                    <button 
                        onClick={() => setIsCreating(true)}
                        disabled={!selectedClassId || !selectedSubjectId}
                        className="ml-auto flex items-center gap-2 bg-[#ec5b13] text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-[#ec5b13]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Buat Penilaian Baru
                    </button>
                </div>

                {/* Create Assessment Form */}
                {isCreating && (
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-[#ec5b13]/20 mb-6 animate-in fade-in slide-in-from-top-4">
                        <h3 className="font-bold text-lg mb-4">Buat Penilaian Baru</h3>
                        <form onSubmit={handleCreateAssessment} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="col-span-2">
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Judul Penilaian</label>
                                <input 
                                    type="text" 
                                    required
                                    placeholder="Contoh: UH 1 - Aljabar"
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#ec5b13]"
                                    value={newAssessment.title}
                                    onChange={e => setNewAssessment({...newAssessment, title: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Jenis</label>
                                <select 
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#ec5b13]"
                                    value={newAssessment.type}
                                    onChange={e => setNewAssessment({...newAssessment, type: e.target.value})}
                                >
                                    {ASSESSMENT_TYPES.map(t => (
                                        <option key={t.value} value={t.value}>{t.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Tanggal</label>
                                <input 
                                    type="date" 
                                    required
                                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#ec5b13]"
                                    value={newAssessment.date}
                                    onChange={e => setNewAssessment({...newAssessment, date: e.target.value})}
                                />
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    type="button"
                                    onClick={() => setIsCreating(false)}
                                    className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 font-bold text-sm hover:bg-slate-50"
                                >
                                    Batal
                                </button>
                                <button 
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="px-4 py-2 bg-[#ec5b13] text-white rounded-lg font-bold text-sm hover:bg-[#ec5b13]/90 disabled:opacity-50"
                                >
                                    {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : "Simpan"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Content Area */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* List of Assessments */}
                    <div className="lg:col-span-1 space-y-4">
                        <h3 className="font-bold text-slate-700">Daftar Penilaian</h3>
                        {filteredAssessments.length === 0 ? (
                            <div className="p-8 text-center bg-white rounded-xl border border-dashed border-slate-300">
                                <p className="text-slate-500 text-sm">Belum ada penilaian.</p>
                            </div>
                        ) : (
                            filteredAssessments.map((assessment: any) => (
                                <div 
                                    key={assessment.id}
                                    onClick={() => openGrading(assessment)}
                                    className={cn(
                                        "bg-white p-4 rounded-xl border shadow-sm cursor-pointer hover:border-[#ec5b13] transition-all group",
                                        selectedAssessment?.id === assessment.id ? "border-[#ec5b13] ring-1 ring-[#ec5b13]" : "border-slate-200"
                                    )}
                                >
                                    <div className="flex justify-between items-start mb-2">
                                        <span className={cn(
                                            "text-[10px] font-bold px-2 py-1 rounded",
                                            assessment.type === 'FORMATIVE' ? "bg-blue-100 text-blue-700" :
                                            assessment.type === 'SUMMATIVE' ? "bg-purple-100 text-purple-700" :
                                            "bg-amber-100 text-amber-700"
                                        )}>
                                            {ASSESSMENT_TYPES.find(t => t.value === assessment.type)?.label}
                                        </span>
                                        <span className="text-xs text-slate-400 flex items-center gap-1">
                                            <Calendar className="w-3 h-3" />
                                            {format(new Date(assessment.date), "dd MMM yyyy", { locale: idLocale })}
                                        </span>
                                    </div>
                                    <h4 className="font-bold text-slate-900 group-hover:text-[#ec5b13] transition-colors">{assessment.title}</h4>
                                    <p className="text-xs text-slate-500 mt-1">{assessment.subject.name}</p>
                                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                                        <User className="w-3 h-3" />
                                        <span>{assessment._count?.grades || 0} Siswa Dinilai</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Grading Area */}
                    <div className="lg:col-span-2">
                        {selectedAssessment ? (
                            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                                <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                                    <div>
                                        <h3 className="font-bold text-slate-900">Input Nilai: {selectedAssessment.title}</h3>
                                        <p className="text-xs text-slate-500">Kelas: {selectedAssessment.class?.name} • Mapel: {selectedAssessment.subject?.name}</p>
                                    </div>
                                    <button 
                                        onClick={handleSaveGrades}
                                        disabled={isSubmitting}
                                        className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-green-700 disabled:opacity-50 transition-all"
                                    >
                                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                        Simpan Nilai
                                    </button>
                                </div>
                                
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left">
                                        <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                                            <tr>
                                                <th className="px-6 py-3 w-10">#</th>
                                                <th className="px-6 py-3">Nama Siswa</th>
                                                <th className="px-6 py-3 w-32">Nilai (0-100)</th>
                                                <th className="px-6 py-3">Feedback / Catatan</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {students.map((student: any, index: number) => (
                                                <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                                                    <td className="px-6 py-3 text-slate-400 text-xs">{index + 1}</td>
                                                    <td className="px-6 py-3 font-medium text-slate-900">{student.fullName}</td>
                                                    <td className="px-6 py-3">
                                                        <input 
                                                            type="number" 
                                                            min="0"
                                                            max="100"
                                                            className="w-full px-3 py-1.5 border border-slate-300 rounded focus:border-[#ec5b13] focus:ring-1 focus:ring-[#ec5b13] outline-none text-center font-mono font-bold"
                                                            value={gradesInput[student.id] ?? ""}
                                                            onChange={(e) => setGradesInput({
                                                                ...gradesInput,
                                                                [student.id]: parseFloat(e.target.value)
                                                            })}
                                                            placeholder="0"
                                                        />
                                                    </td>
                                                    <td className="px-6 py-3">
                                                        <input 
                                                            type="text" 
                                                            className="w-full px-3 py-1.5 border border-slate-300 rounded focus:border-[#ec5b13] focus:ring-1 focus:ring-[#ec5b13] outline-none text-xs"
                                                            value={feedbackInput[student.id] || ""}
                                                            onChange={(e) => setFeedbackInput({
                                                                ...feedbackInput,
                                                                [student.id]: e.target.value
                                                            })}
                                                            placeholder="Berikan catatan..."
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full flex flex-col items-center justify-center p-12 text-center bg-white rounded-xl border border-slate-200 border-dashed opacity-75">
                                <div className="bg-slate-100 p-4 rounded-full mb-4">
                                    <PenLine className="w-8 h-8 text-slate-400" />
                                </div>
                                <h3 className="font-bold text-slate-900">Pilih Penilaian</h3>
                                <p className="text-slate-500 text-sm mt-1 max-w-xs mx-auto">
                                    Klik salah satu penilaian di sebelah kiri untuk mulai menginput nilai siswa.
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
