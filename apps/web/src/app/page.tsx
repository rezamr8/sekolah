"use client";

import { authClient } from "@/lib/auth-client";
import { WelcomeHeader } from "@/components/ui/welcome-header";

export default function DashboardPage() {
    const { data: session } = authClient.useSession();

    const isTeacher = (session?.user as any)?.role === "TEACHER";

    const stats = isTeacher ? [
        { label: "Kelas Diajar", value: "8", change: "Semester Ini", color: "bg-blue-50 text-blue-700" },
        { label: "Jadwal Hari Ini", value: "3", change: "Aktif", color: "bg-purple-50 text-purple-700" },
        { label: "Tugas Aktif", value: "12", change: "Belum dinilai", color: "bg-yellow-50 text-yellow-700" },
        { label: "Jurnal Terisi", value: "95%", change: "Bulan ini", color: "bg-emerald-50 text-emerald-700" },
    ] : [
        { label: "Total Students", value: "1,240", change: "+12%", color: "bg-blue-50 text-blue-700" },
        { label: "Total Teachers", value: "85", change: "+2", color: "bg-purple-50 text-purple-700" },
        { label: "Active Classes", value: "42", change: "Stable", color: "bg-yellow-50 text-yellow-700" },
        { label: "Monthly Revenue", value: "$52,000", change: "+5%", color: "bg-emerald-50 text-emerald-700" },
    ];

    return (
        <div className="flex flex-col h-full bg-[#f8f6f6] min-h-screen font-display -m-6 lg:-m-8">
            <div className="flex-1 p-8 space-y-6">
                {/* Welcome Banner */}
                <WelcomeHeader
                    title="Welcome Back"
                    userName={session?.user?.name || 'Administrator'}
                    description={isTeacher
                        ? "Ini adalah dashboard akademik Anda. Pantau jadwal mengajar, jurnal, dan aktivitas siswa Anda hari ini dari sini."
                        : "This is your school governance dashboard. Track student performance, manage classes, and oversee daily operations from here."}
                />

                {/* Stats Grid */}
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
                    {stats.map((stat) => (
                        <div key={stat.label} className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                                    <h3 className="mt-2 text-2xl font-bold text-gray-900">{stat.value}</h3>
                                </div>
                                <div className={`rounded-lg px-2 py-1 text-xs font-semibold ${stat.color}`}>
                                    {stat.change}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                    {/* Recent Activities */}
                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-2">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Recent Activities</h3>
                            <button className="text-sm text-emerald-600 hover:text-emerald-700 font-medium">View All</button>
                        </div>
                        <div className="space-y-6">
                            {isTeacher ? (
                                <>
                                    <div className="flex gap-4">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">Jurnal Mengajar Terisi</p>
                                            <p className="text-xs text-gray-500">Kelas 10A - Matematika Lanjut • 1 jam lalu</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">Presensi Kelas Selesai</p>
                                            <p className="text-xs text-gray-500">Kelas 11A - Wali Kelas • 3 jam lalu</p>
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex gap-4">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">New student "Jane Doe" enrolled</p>
                                            <p className="text-xs text-gray-500">Registration completed for Grade 9-A • 2 mins ago</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">Grade 10 Attendance finalized</p>
                                            <p className="text-xs text-gray-500">Submitted by Mrs. H. Williams • 1 hour ago</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-4">
                                        <div className="h-10 w-10 flex-shrink-0 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-gray-900">Teacher "John Smith" requested leave</p>
                                            <p className="text-xs text-gray-500">Pending approval for Oct 15 - Oct 17 • 3 hours ago</p>
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Academic Status */}
                    <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                        <div className="mb-4">
                            <h3 className="text-lg font-bold text-gray-900">Academic Status</h3>
                        </div>
                        <div className="flex flex-col items-center justify-center py-6">
                            <div className="relative h-32 w-32">
                                <div className="absolute inset-0 flex items-center justify-center flex-col">
                                    <span className="text-3xl font-bold text-emerald-600">A+</span>
                                    <span className="text-xs text-gray-500">Overall</span>
                                </div>
                                <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 36 36">
                                    <path
                                        className="text-gray-100"
                                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                    />
                                    <path
                                        className="text-emerald-500"
                                        strokeDasharray="88, 100"
                                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="3"
                                    />
                                </svg>
                            </div>
                            <p className="mt-4 text-center text-sm text-gray-600">
                                88% of curriculum goals achieved for the semester.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
