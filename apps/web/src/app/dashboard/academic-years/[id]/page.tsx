"use client";

import AcademicYearForm, { AcademicYearData } from "@/components/AcademicYearForm";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function EditAcademicYearPage({ params }: { params: { id: string } }) {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [initialData, setInitialData] = useState<AcademicYearData | null>(null);

    useEffect(() => {
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/academic-years/${params.id}`)
            .then((res) => res.json())
            .then((data) => setInitialData(data))
            .catch((err) => console.error(err));
    }, [params.id]);

    const handleSubmit = async (data: Omit<AcademicYearData, "id">) => {
        setLoading(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/academic-years/${params.id}`, {
                method: "PATCH",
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

    if (!initialData) return <div>Loading...</div>;

    return (
        <div>
            <h1 className="mb-6 text-2xl font-bold">Edit Tahun Ajaran</h1>
            <AcademicYearForm initialData={initialData} onSubmit={handleSubmit} loading={loading} />
        </div>
    );
}
