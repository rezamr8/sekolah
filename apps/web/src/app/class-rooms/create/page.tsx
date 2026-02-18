"use client";

import ClassRoomForm, { ClassRoomData } from "@/components/ClassRoomForm";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CreateClassRoomPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (data: Omit<ClassRoomData, "id">) => {
        setLoading(true);
        try {
            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/class-rooms`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(data),
            });

            if (!res.ok) throw new Error("Gagal menyimpan data");

            router.push("/dashboard/class-rooms");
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
            <h1 className="mb-6 text-2xl font-bold">Tambah Kelas</h1>
            <ClassRoomForm onSubmit={handleSubmit} loading={loading} />
        </div>
    );
}
