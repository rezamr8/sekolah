"use client";

import { useState } from "react";
import useSWR, { mutate } from "swr";
import { fetcher } from "@/lib/fetcher";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  DndContext, 
  DragOverlay, 
  useDraggable, 
  useDroppable,
  DragStartEvent,
  DragEndEvent,
} from "@dnd-kit/core";
import { restrictToWindowEdges } from "@dnd-kit/modifiers";
import {
  Loader2, X, Plus, Trash, Search, Calendar, Check,
  ChevronRight, ChevronLeft, Clock, User, BookOpen, GripVertical, AlertCircle
} from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// --- Configuration ---
// 45 minutes per slot
const TIME_SLOTS = [
  "07:00", "07:45", "08:30", "09:15", "10:00", "10:45", 
  "11:30", "12:15", "13:00", "13:45", "14:30"
];

const DAYS = [
  { value: "MONDAY", label: "Senin" },
  { value: "TUESDAY", label: "Selasa" },
  { value: "WEDNESDAY", label: "Rabu" },
  { value: "THURSDAY", label: "Kamis" },
  { value: "FRIDAY", label: "Jumat" },
];

// Calculate duration in slots (approximate)
function getSlotSpan(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  const diff = endMins - startMins;
  
  // 1 slot = 45 mins. 
  // If duration is 90 mins -> 2 slots.
  // If duration is 135 mins -> 3 slots.
  return Math.max(1, Math.round(diff / 45));
}

// --- Types ---
interface Schedule {
  id: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  subject: { id: string; name: string; code: string };
  teacher: { id: string; fullName: string };
}

interface Teacher {
  id: string;
  fullName: string;
  subjects: { id: string; name: string; code: string }[];
}

// --- Components ---

function DraggableTeacher({ teacher }: { teacher: Teacher }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `teacher-${teacher.id}`,
    data: { type: "teacher", teacher }
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg shadow-sm hover:border-[#ec5b13]/50 hover:shadow-md cursor-grab active:cursor-grabbing transition-all",
        isDragging ? "opacity-50" : "opacity-100"
      )}
    >
      <div className="p-1.5 bg-[#ec5b13]/10 text-[#ec5b13] rounded">
        <GripVertical className="w-4 h-4" />
      </div>
      <div>
        <p className="text-sm font-bold text-slate-800">{teacher.fullName}</p>
        <p className="text-xs text-slate-500">
          {teacher.subjects?.length > 0 
            ? teacher.subjects.map(s => s.code).join(", ") 
            : "No Subject"}
        </p>
      </div>
    </div>
  );
}

function DroppableSlot({ day, time, children, isOver }: { day: string; time: string; children?: React.ReactNode; isOver?: boolean }) {
  const { setNodeRef } = useDroppable({
    id: `${day}::${time}`,
    data: { day, time }
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "h-24 border-b border-r border-slate-200 p-1 transition-all relative group/slot", // Fixed height per slot
        isOver ? "bg-orange-50" : "bg-white hover:bg-slate-50"
      )}
    >
      {/* Time marker helper (invisible usually) */}
      <span className="absolute top-1 right-1 text-[9px] text-slate-300 opacity-0 group-hover/slot:opacity-100">{time}</span>
      {children}
    </div>
  );
}

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200 backdrop-blur-sm font-display">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 border border-[#ec5b13]/10 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-center p-5 border-b border-slate-100 bg-[#f8f6f6] flex-shrink-0">
          <h3 className="font-bold text-slate-900 text-lg">{title}</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

// --- Main Page ---

export default function SchedulePage() {
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedAcademicYearId, setSelectedAcademicYearId] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDragItem, setActiveDragItem] = useState<Teacher | null>(null);
  
  const [formData, setFormData] = useState({
    dayOfWeek: "MONDAY",
    startTime: "07:00",
    endTime: "07:45",
    subjectId: "",
    teacherId: ""
  });

  const { data: classesData } = useSWR(`${API}/class-rooms?limit=100`, fetcher);
  const classes = classesData?.data || [];
  const { data: academicYears } = useSWR(`${API}/academic-years`, fetcher);
  const { data: subjectsData } = useSWR(`${API}/subjects?limit=100`, fetcher);
  const subjects = subjectsData?.data || [];
  const { data: teachersData } = useSWR(`${API}/teacher-profiles?limit=100`, fetcher);
  const teachers = teachersData?.data || [];

  if (!selectedAcademicYearId && academicYears) {
    const active = academicYears.find((y: any) => y.isActive);
    if (active) setSelectedAcademicYearId(active.id);
  }

  const scheduleKey = selectedClassId && selectedAcademicYearId 
    ? `${API}/schedules?classId=${selectedClassId}&academicYearId=${selectedAcademicYearId}` 
    : null;
    
  const { data: schedules, mutate: mutateSchedules, isLoading: isLoadingSchedules } = useSWR<Schedule[]>(scheduleKey, fetcher);

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.data.current?.type === 'teacher') {
      setActiveDragItem(event.active.data.current.teacher);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragItem(null);

    if (!over) return;

    const teacher = active.data.current?.teacher;
    const [day, time] = (over.id as string).split("::");

    if (teacher && day && time) {
      if (!selectedClassId) {
        toast.error("Silakan pilih kelas terlebih dahulu");
        return;
      }
      setFormData({
        dayOfWeek: day,
        startTime: time,
        endTime: calculateEndTime(time),
        teacherId: teacher.id,
        subjectId: teacher.subjects?.length === 1 ? teacher.subjects[0].id : ""
      });
      setIsModalOpen(true);
    }
  };

  const calculateEndTime = (startTime: string) => {
    const [hours, minutes] = startTime.split(':').map(Number);
    const totalMinutes = hours * 60 + minutes + 45; 
    const newHours = Math.floor(totalMinutes / 60);
    const newMinutes = totalMinutes % 60;
    return `${String(newHours).padStart(2, '0')}:${String(newMinutes).padStart(2, '0')}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`${API}/schedules`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          classId: selectedClassId,
          academicYearId: selectedAcademicYearId
        })
      });

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText); // Use server error message directly
      }

      mutateSchedules();
      setIsModalOpen(false);
      toast.success("Jadwal berhasil ditambahkan");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus jadwal ini?")) return;
    try {
      await fetch(`${API}/schedules/${id}`, { method: "DELETE" });
      mutateSchedules();
      toast.success("Jadwal dihapus");
    } catch (err: any) {
      toast.error("Gagal menghapus jadwal");
    }
  };

  // Helper to find schedule for a specific slot
  // Updated to handle off-grid times (e.g. 08:00 starts in 07:45 slot)
  const getScheduleForSlot = (day: string, slotTime: string) => {
    if (!schedules) return null;
    
    // Parse slot time
    const [slotH, slotM] = slotTime.split(':').map(Number);
    const slotMins = slotH * 60 + slotM;
    const nextSlotMins = slotMins + 45; // Slot duration

    return schedules.find(s => {
      if (s.dayOfWeek !== day) return false;

      // Parse schedule time
      const [schH, schM] = s.startTime.split(':').map(Number);
      const schMins = schH * 60 + schM;

      // Check if schedule starts within this slot's duration
      // (inclusive start, exclusive end)
      return schMins >= slotMins && schMins < nextSlotMins;
    });
  };

  return (
    <div className="min-h-screen bg-[#f8f6f6] font-display text-slate-800 -m-6 lg:-m-8 flex flex-col h-screen overflow-hidden">
      <nav className="bg-white border-b border-[#ec5b13]/10 px-6 py-3 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-4">
          <div className="bg-[#ec5b13] p-2 rounded-lg shadow-lg shadow-orange-900/20">
            <Calendar className="text-white w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-none">Jadwal Pelajaran</h1>
            <p className="text-xs text-slate-500">Drag & Drop guru ke slot waktu</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
            <select 
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none"
                value={selectedAcademicYearId}
                onChange={e => setSelectedAcademicYearId(e.target.value)}
            >
                {academicYears?.map((y: any) => (
                    <option key={y.id} value={y.id}>{y.name} {y.isActive ? '(Aktif)' : ''}</option>
                ))}
            </select>
            <select 
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium outline-none"
                value={selectedClassId}
                onChange={e => setSelectedClassId(e.target.value)}
            >
                <option value="">Pilih Kelas</option>
                {classes.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                ))}
            </select>
        </div>
      </nav>

      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd} modifiers={[restrictToWindowEdges]}>
        <main className="flex-1 flex overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-[#ec5b13]/10 flex flex-col shrink-0 z-10">
                <div className="p-4 border-b border-slate-100">
                    <h2 className="text-sm font-bold text-slate-900 mb-2">Daftar Guru</h2>
                    <input type="text" className="w-full px-3 py-2 bg-slate-50 border rounded-lg text-xs" placeholder="Cari..." />
                </div>
                <div className="flex-1 overflow-y-auto p-3 space-y-2">
                    {teachers.map((teacher: any) => (
                        <DraggableTeacher key={teacher.id} teacher={teacher} />
                    ))}
                </div>
            </aside>

            {/* Timetable Grid - Column Based Layout */}
            <section className="flex-1 overflow-auto bg-slate-50 p-6">
                {!selectedClassId ? (
                    <div className="flex flex-col items-center justify-center h-full opacity-50">
                        <p className="text-lg font-medium text-slate-500">Pilih Kelas untuk mengatur jadwal</p>
                    </div>
                ) : (
                    <div className="min-w-[800px] flex">
                        {/* Time Column */}
                        <div className="w-20 pt-10 flex-shrink-0">
                            {TIME_SLOTS.map(time => (
                                <div key={time} className="h-24 flex items-start justify-end pr-3 pt-1">
                                    <span className="text-xs font-mono font-bold text-slate-400">{time}</span>
                                </div>
                            ))}
                        </div>

                        {/* Days Columns */}
                        <div className="flex-1 grid grid-cols-5 gap-0 border border-slate-200 bg-white rounded-lg overflow-hidden shadow-sm">
                            {DAYS.map(day => (
                                <div key={day.value} className="flex flex-col border-r border-slate-200 last:border-0">
                                    <div className="h-10 bg-slate-100 border-b border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 uppercase tracking-wider">
                                        {day.label}
                                    </div>
                                    <div className="relative">
                                        {TIME_SLOTS.map(time => {
                                            const schedule = getScheduleForSlot(day.value, time);
                                            const span = schedule ? getSlotSpan(schedule.startTime, schedule.endTime) : 1;
                                            
                                            return (
                                                <DroppableSlot key={`${day.value}-${time}`} day={day.value} time={time}>
                                                    {schedule && (
                                                        <div 
                                                            className="absolute top-1 left-1 right-1 bg-white rounded border-l-4 border-l-[#ec5b13] shadow-md hover:shadow-lg transition-all z-10 overflow-hidden"
                                                            style={{ 
                                                                height: `calc(${span * 100}% - 8px)`, // Span multiple slots 
                                                                zIndex: 20
                                                            }}
                                                        >
                                                            <div className="p-2 h-full flex flex-col">
                                                                <div className="flex justify-between items-start">
                                                                    <span className="text-[10px] font-bold text-[#ec5b13] bg-orange-50 px-1.5 py-0.5 rounded">
                                                                        {schedule.startTime}-{schedule.endTime}
                                                                    </span>
                                                                    <button onClick={() => handleDelete(schedule.id)} className="text-slate-300 hover:text-red-500">
                                                                        <X className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                                <p className="font-bold text-xs text-slate-900 mt-1 line-clamp-2">{schedule.subject.name}</p>
                                                                <p className="text-[10px] text-slate-500 mt-auto truncate flex items-center gap-1">
                                                                    <User className="w-3 h-3" />
                                                                    {schedule.teacher.fullName}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </DroppableSlot>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </section>
        </main>
        
        <DragOverlay>
            {activeDragItem ? (
               <div className="flex items-center gap-3 p-3 bg-white border border-[#ec5b13] rounded-lg shadow-xl w-64 opacity-90 rotate-3 cursor-grabbing">
                  <p className="text-sm font-bold text-slate-900">{activeDragItem.fullName}</p>
               </div>
            ) : null}
        </DragOverlay>
      </DndContext>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Konfirmasi Jadwal">
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 mb-4">
                <div className="flex items-center gap-2 mb-2">
                    <Clock className="w-4 h-4 text-[#ec5b13]" />
                    <span className="text-sm font-bold text-slate-700">
                        {DAYS.find(d => d.value === formData.dayOfWeek)?.label}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#ec5b13]" />
                    <span className="text-sm font-bold text-slate-700">
                        {teachers.find((t: any) => t.id === formData.teacherId)?.fullName}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jam Mulai</label>
                    <input 
                        type="time" 
                        required
                        className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm"
                        value={formData.startTime}
                        onChange={e => setFormData({...formData, startTime: e.target.value})}
                    />
                </div>
                <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Jam Selesai</label>
                    <input 
                        type="time" 
                        required
                        className="w-full px-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg text-sm"
                        value={formData.endTime}
                        onChange={e => setFormData({...formData, endTime: e.target.value})}
                    />
                </div>
            </div>

            <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Mata Pelajaran *</label>
                <div className="relative">
                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <select 
                        required
                        className="w-full pl-9 pr-4 py-2.5 bg-[#f8f6f6] border border-[#ec5b13]/10 rounded-lg focus:ring-2 focus:ring-[#ec5b13]/20 focus:border-[#ec5b13] outline-none text-sm cursor-pointer"
                        value={formData.subjectId}
                        onChange={e => setFormData({...formData, subjectId: e.target.value})}
                    >
                        <option value="">Pilih Mata Pelajaran</option>
                        {(() => {
                            const selectedTeacher = teachers.find((t: any) => t.id === formData.teacherId);
                            // Filter subjects based on teacher, or show all if teacher has no specific subjects assigned
                            const availableSubjects = (selectedTeacher?.subjects && selectedTeacher.subjects.length > 0) 
                                ? selectedTeacher.subjects 
                                : subjects; // Fallback to all if empty

                            return availableSubjects.map((s: any) => (
                                <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                            ));
                        })()}
                    </select>
                </div>
                {(() => {
                     const selectedTeacher = teachers.find((t: any) => t.id === formData.teacherId);
                     if (selectedTeacher && (!selectedTeacher.subjects || selectedTeacher.subjects.length === 0)) {
                         return <p className="text-[10px] text-amber-500 mt-1">* Guru ini belum memiliki spesialisasi mapel, menampilkan semua mapel.</p>
                     }
                     return null;
                })()}
            </div>

            <div className="flex gap-3 pt-4 border-t border-slate-100 mt-6">
                <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-700 rounded-lg font-bold hover:bg-slate-50 transition-all text-sm"
                    disabled={isSubmitting}
                >
                    Batal
                </button>
                <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="flex-1 bg-[#ec5b13] text-white px-4 py-2.5 rounded-lg font-bold hover:bg-[#ec5b13]/90 transition-all shadow-lg shadow-[#ec5b13]/20 flex items-center justify-center gap-2 text-sm"
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            Menyimpan...
                        </>
                    ) : (
                        <>
                            <Check className="w-4 h-4" />
                            Simpan Jadwal
                        </>
                    )}
                </button>
            </div>
        </form>
      </Modal>
    </div>
  );
}
