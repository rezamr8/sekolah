import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { AttendanceStatus } from "@prisma/client";

const AttendanceItemSchema = t.Object({
    studentId: t.String(),
    status: t.Union([
        t.Literal("PRESENT"),
        t.Literal("SICK"),
        t.Literal("PERMISSION"),
        t.Literal("ABSENT"),
        t.Literal("LATE")
    ]),
    notes: t.Optional(t.String())
});

export const attendanceRoutes = new Elysia({ prefix: "/attendances" })
    .get("/", async ({ query }) => {
        const { classId, date, studentId, page = "1", limit = "30" } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const whereClause = {
            ...(classId && { classId }),
            ...(studentId && { studentId }),
            ...(date && {
                date: {
                    gte: new Date(date + "T00:00:00.000Z"),
                    lte: new Date(date + "T23:59:59.999Z")
                }
            })
        };

        const [attendances, total] = await Promise.all([
            prisma.attendance.findMany({
                where: whereClause,
                include: {
                    student: { select: { fullName: true, nisn: true } }
                },
                orderBy: { date: "desc" },
                skip,
                take: Number(limit)
            }),
            prisma.attendance.count({ where: whereClause })
        ]);

        return {
            data: attendances,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / Number(limit))
            }
        };
    }, {
        query: t.Object({
            classId: t.Optional(t.String()),
            date: t.Optional(t.String()), // YYYY-MM-DD
            studentId: t.Optional(t.String()),
            page: t.Optional(t.String()),
            limit: t.Optional(t.String())
        })
    })

    // Bulk Attendance (Satu Kelas sekaligus)
    .post("/bulk", async ({ body }) => {
        const { classId, date, records } = body;
        const recordDate = new Date(date); // Ensure consistent date

        // 1. Validate Class exists
        const classRoom = await prisma.classRoom.findUnique({ where: { id: classId } });
        if (!classRoom) throw new Error("Class not found");

        // 2. Process records inside transaction
        try {
            const results = await prisma.$transaction(
                records.map(record =>
                    prisma.attendance.upsert({
                        where: {
                            studentId_date: {
                                studentId: record.studentId,
                                date: recordDate
                            }
                        },
                        update: {
                            status: record.status as AttendanceStatus,
                            notes: record.notes,
                            classId: classId // Update class context if needed
                        },
                        create: {
                            studentId: record.studentId,
                            classId: classId,
                            date: recordDate,
                            status: record.status as AttendanceStatus,
                            notes: record.notes,
                            recordedBy: "SYSTEM" // TODO: Get from auth user
                        }
                    })
                )
            );

            return { success: true, count: results.length };
        } catch (e) {
            throw new Error("Failed to record attendance");
        }
    }, {
        body: t.Object({
            classId: t.String(),
            date: t.String(), // YYYY-MM-DD
            records: t.Array(AttendanceItemSchema)
        })
    })

    // Recap Summary per Student
    .get("/summary/:studentId", async ({ params: { studentId }, query }) => {
        const { month, year } = query;

        // Filter by month/year if provided
        const dateFilter = {};
        if (month && year) {
            const startDate = new Date(Number(year), Number(month) - 1, 1);
            const endDate = new Date(Number(year), Number(month), 0);
            Object.assign(dateFilter, {
                gte: startDate,
                lte: endDate
            });
        }

        const stats = await prisma.attendance.groupBy({
            by: ['status'],
            where: {
                studentId,
                ...(month && year && { date: dateFilter })
            },
            _count: {
                status: true
            }
        });

        // Format result: { PRESENT: 20, SICK: 2, ... }
        const summary = stats.reduce((acc, curr) => {
            acc[curr.status] = curr._count.status;
            return acc;
        }, {} as Record<string, number>);

        // Calculate percentage (assuming total school days ~20-25/month)
        const total = Object.values(summary).reduce((a, b) => a + b, 0);
        const present = summary["PRESENT"] || 0;
        const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : "0";

        return {
            studentId,
            period: month && year ? `${month}/${year}` : "All Time",
            summary,
            totalDays: total,
            attendancePercentage: `${percentage}%`
        };
    }, {
        params: t.Object({ studentId: t.String() }),
        query: t.Object({
            month: t.Optional(t.String()),
            year: t.Optional(t.String())
        })
    })

    // Class-wide summary report
    .get("/class-summary/:classId", async ({ params: { classId }, query }) => {
        const { startDate, endDate } = query;

        const dateFilter: any = {};
        if (startDate && endDate) {
            dateFilter.gte = new Date(startDate + "T00:00:00.000Z");
            dateFilter.lte = new Date(endDate + "T23:59:59.999Z");
        }

        const classRoom = await prisma.classRoom.findUnique({
            where: { id: classId },
            include: {
                students: {
                    where: { status: "ACTIVE" },
                    include: { student: true }
                }
            }
        });

        if (!classRoom) throw new Error("Class not found");

        const attendances = await prisma.attendance.findMany({
            where: {
                classId,
                ...(startDate && endDate && { date: dateFilter })
            }
        });

        // Calculate Overall Class Stats
        const classStats: Record<string, number> = {
            PRESENT: 0, SICK: 0, PERMISSION: 0, ABSENT: 0, LATE: 0
        };

        attendances.forEach(a => {
            const statusKey = a.status as keyof typeof classStats;
            if (classStats[statusKey] !== undefined) {
                classStats[statusKey]++;
            }
        });

        // Group by Student
        const studentStats = classRoom.students.map(sc => {
            const studentAttendances = attendances.filter(a => a.studentId === sc.studentId);
            const stats = { PRESENT: 0, SICK: 0, PERMISSION: 0, ABSENT: 0, LATE: 0 };

            studentAttendances.forEach(a => {
                const statusKey = a.status as keyof typeof stats;
                if (stats[statusKey] !== undefined) {
                    stats[statusKey]++;
                }
            });

            const totalDays = studentAttendances.length;
            const present = stats.PRESENT;
            const percentage = totalDays > 0 ? ((present / totalDays) * 100).toFixed(1) : "0";

            return {
                student: sc.student,
                stats,
                totalDays,
                attendancePercentage: percentage
            };
        });

        // Sort students by highest absences (ABSENT)
        studentStats.sort((a, b) => b.stats.ABSENT - a.stats.ABSENT);

        return {
            classRoom: { id: classRoom.id, name: classRoom.name },
            period: startDate && endDate ? `${startDate} to ${endDate}` : "All Time",
            classStats,
            studentReports: studentStats
        };
    }, {
        params: t.Object({ classId: t.String() }),
        query: t.Object({
            startDate: t.Optional(t.String()),
            endDate: t.Optional(t.String())
        })
    });
