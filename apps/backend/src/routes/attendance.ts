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
    .post("/bulk", async ({ body, error }) => {
        const { classId, date, records } = body;
        const recordDate = new Date(date); // Ensure consistent date

        // 1. Validate Class exists
        const classRoom = await prisma.classRoom.findUnique({ where: { id: classId } });
        if (!classRoom) return error(404, { message: "Class not found" });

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
            return error(500, { message: "Failed to record attendance", details: e });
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
    });
