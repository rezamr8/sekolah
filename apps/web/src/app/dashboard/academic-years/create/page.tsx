"use client";

import AcademicYearForm, { AcademicYearData } from "@/components/AcademicYearForm";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CreateAcademicYearPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (data: Omit<AcademicYearData, "id">) => {
        setLoading(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/academic-years`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });

            if (!res.ok) throw new Error("Gagal menyimpan data");

            router.push("/dashboard/academic-years");
            router.refresh();
        } catch (error) {
            console.error(error);
            alert("Terjadi kesalahan saat menyimpan data");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div>
            <h1 className="mb-6 text-2xl font-bold">Tambah Tahun Ajaran</h1>
            <AcademicYearForm onSubmit={handleSubmit} loading={loading} />
        </div>
    );
}
