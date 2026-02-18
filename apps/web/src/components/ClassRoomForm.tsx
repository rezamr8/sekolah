"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AcademicYearData } from "./AcademicYearForm";

export type ClassRoomData = {
    id?: string;
    name: string;
    level: number;
    academicYearId: string;
    teacherId?: string; // Optional for now
};

interface ClassRoomFormProps {
    initialData?: ClassRoomData;
    onSubmit: (data: Omit<ClassRoomData, "id">) => Promise<void>;
    loading?: boolean;
}

export default function ClassRoomForm({
    initialData,
    onSubmit,
    loading = false,
}: ClassRoomFormProps) {
    const router = useRouter();
    const [formData, setFormData] = useState<Omit<ClassRoomData, "id">>({
        name: initialData?.name || "",
        level: initialData?.level || 10,
        academicYearId: initialData?.academicYearId || "",
        teacherId: initialData?.teacherId || undefined,
    });
    const [academicYears, setAcademicYears] = useState<AcademicYearData[]>([]);

    useEffect(() => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/academic-years`)
            .then((res) => res.json())
            .then((data) => setAcademicYears(data))
            .catch((err) => console.error(err));
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await onSubmit(formData);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 bg-white p-6 shadow rounded-lg max-w-2xl mx-auto">
            <div>
                <label className="block text-sm font-medium text-gray-700">Nama Kelas</label>
                <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                    placeholder="Contoh: X IPA 1"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700">Tingkat</label>
                <select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                >
                    <option value={10}>10</option>
                    <option value={11}>11</option>
                    <option value={12}>12</option>
                </select>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700">Tahun Ajaran</label>
                <select
                    required
                    value={formData.academicYearId}
                    onChange={(e) => setFormData({ ...formData, academicYearId: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm p-2 border"
                >
                    <option value="">Pilih Tahun Ajaran</option>
                    {academicYears.map((ay) => (
                        <option key={ay.id} value={ay.id || ""}>
                            {ay.name} ({ay.semester}) {ay.isActive ? "(Aktif)" : ""}
                        </option>
                    ))}
                </select>
            </div>

            <div className="flex justify-end gap-3">
                <button
                    type="button"
                    onClick={() => router.back()}
                    className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                >
                    Batal
                </button>
                <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex justify-center rounded-md border border-transparent bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50"
                >
                    {loading ? "Menyimpan..." : "Simpan"}
                </button>
            </div>
        </form>
    );
}
