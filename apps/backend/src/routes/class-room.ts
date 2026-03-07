import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { CurriculumType } from "@prisma/client";

const ClassRoomSchema = t.Object({
    name: t.String(),
    level: t.Numeric(),
    curriculum: t.Optional(t.Union([t.Literal("K13"), t.Literal("MERDEKA"), t.Literal("CAMBRIDGE")])),
    academicYearId: t.String(),
    teacherId: t.Optional(t.String()),
});

export const classRoomRoutes = new Elysia({ prefix: "/class-rooms" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10", academicYearId, level, teacherId, userId, date, activeYear } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const whereClause: any = {
            ...(level && { level: Number(level) }),
        };

        let actualTeacherId = teacherId;
        if (userId && !actualTeacherId) {
            const profile = await prisma.teacherProfile.findUnique({ where: { userId } });
            if (profile) actualTeacherId = profile.id;
        }

        let currentActiveYear = null;
        if (activeYear === "true" || actualTeacherId) {
            currentActiveYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
        }

        if (activeYear === "true" && !actualTeacherId) {
            if (currentActiveYear) {
                whereClause.academicYearId = currentActiveYear.id;
            }
        } else if (academicYearId) {
            whereClause.academicYearId = academicYearId;
        }

        if (actualTeacherId) {
            const targetDate = date ? new Date(date + "T12:00:00") : new Date();
            const startOfDay = new Date(new Date(targetDate).setUTCHours(0, 0, 0, 0));
            const endOfDay = new Date(new Date(targetDate).setUTCHours(23, 59, 59, 999));

            const yearFilter = currentActiveYear ? { academicYearId: currentActiveYear.id } : {};

            whereClause.OR = [
                { teacherId: actualTeacherId, ...yearFilter }, // Homeroom in active year only
                { schedules: { some: { teacherId: actualTeacherId, ...yearFilter } } },
                { schedules: { some: { ...yearFilter, substituteAssignments: { some: { substituteTeacherId: actualTeacherId, absence: { date: { gte: startOfDay, lte: endOfDay } } } } } } }
            ];
        }

        const [classes, total] = await Promise.all([
            prisma.classRoom.findMany({
                where: whereClause,
                include: {
                    academicYear: true,
                    teacher: true,
                    _count: {
                        select: { students: true },
                    },
                },
                orderBy: { name: "asc" },
                skip,
                take: Number(limit),
            }),
            prisma.classRoom.count({ where: whereClause })
        ]);

        return {
            data: classes,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / Number(limit))
            }
        };
    }, {
        query: t.Object({
            page: t.Optional(t.String()),
            limit: t.Optional(t.String()),
            academicYearId: t.Optional(t.String()),
            level: t.Optional(t.String()),
            teacherId: t.Optional(t.String()),
            userId: t.Optional(t.String()),
            date: t.Optional(t.String()),
            activeYear: t.Optional(t.String()),
        }),
    })
    .get("/:id", async ({ params: { id } }) => {
        const data = await prisma.classRoom.findUnique({
            where: { id },
            include: {
                academicYear: true,
                teacher: true,
                students: {
                    where: { status: "ACTIVE" },
                    include: {
                        student: true
                    }
                },
            },
        });
        if (!data) throw new Error("Class Room not found");
        return data;
    }, {
        params: t.Object({ id: t.String() }),
    })
    .post("/", async ({ body }) => {
        const { name, level, curriculum, academicYearId, teacherId } = body;

        const academicYear = await prisma.academicYear.findUnique({
            where: { id: academicYearId },
        });
        if (!academicYear) throw new Error("Tahun ajaran tidak ditemukan");

        try {
            return await prisma.classRoom.create({
                data: {
                    name,
                    level,
                    curriculum: (curriculum as CurriculumType) || "MERDEKA",
                    academicYearId,
                    teacherId,
                },
            });
        } catch (e) {
            throw new Error("Failed to create class");
        }
    }, {
        body: ClassRoomSchema,
    })
    .put("/:id", async ({ params: { id }, body }) => {
        try {
            return await prisma.classRoom.update({
                where: { id },
                data: {
                    name: body.name,
                    level: body.level,
                    curriculum: body.curriculum as CurriculumType,
                    academicYearId: body.academicYearId,
                    teacherId: body.teacherId,
                },
            });
        } catch (e) {
            throw new Error("Failed to update class");
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Partial(ClassRoomSchema),
    })
    .delete("/:id", async ({ params: { id } }) => {
        const hasStudents = await prisma.studentClass.count({
            where: { classId: id }
        });

        if (hasStudents > 0) {
            throw new Error("Cannot delete class with students. Empty the class first.");
        }

        try {
            return await prisma.classRoom.delete({ where: { id } });
        } catch (e) {
            throw new Error("Failed to delete class");
        }
    }, {
        params: t.Object({ id: t.String() }),
    })

    .post("/:id/enroll", async ({ params: { id }, body }) => {
        const { studentIds } = body;

        const classRoom = await prisma.classRoom.findUnique({ where: { id } });
        if (!classRoom) throw new Error("Class not found");

        const existingEnrollments = await prisma.studentClass.findMany({
            where: {
                studentId: { in: studentIds },
                status: "ACTIVE",
                class: {
                    academicYearId: classRoom.academicYearId
                }
            },
            include: { student: true, class: true }
        });

        if (existingEnrollments.length > 0) {
            const conflictNames = existingEnrollments.map(e => `${e.student.fullName} (in ${e.class.name})`).join(", ");
            throw new Error(`Beberapa siswa sudah terdaftar di kelas lain pada tahun ajaran ini: ${conflictNames}`);
        }

        try {
            const result = await prisma.$transaction(
                studentIds.map(studentId =>
                    prisma.studentClass.create({
                        data: {
                            studentId,
                            classId: id,
                            status: "ACTIVE"
                        }
                    })
                )
            );
            return { success: true, enrolled: result.length };
        } catch (e) {
            throw new Error("Failed to enroll students");
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Object({ studentIds: t.Array(t.String()) }),
    })

    .delete("/:id/students/:studentId", async ({ params: { id, studentId }, query }) => {
        const { permanent } = query;

        try {
            if (permanent === 'true') {
                await prisma.studentClass.deleteMany({
                    where: { classId: id, studentId }
                });
            } else {
                await prisma.studentClass.updateMany({
                    where: { classId: id, studentId },
                    data: { status: "DROPPED" }
                });
            }
            return { success: true };
        } catch (e) {
            throw new Error("Failed to remove student");
        }
    }, {
        params: t.Object({ id: t.String(), studentId: t.String() }),
        query: t.Object({ permanent: t.Optional(t.String()) })
    })

    .get("/available-students", async ({ query }) => {
        const { academicYearId, search } = query;
        if (!academicYearId) return [];

        const enrolledStudentIds = await prisma.studentClass.findMany({
            where: {
                status: "ACTIVE",
                class: { academicYearId }
            },
            select: { studentId: true }
        }).then(res => res.map(r => r.studentId));

        const students = await prisma.studentProfile.findMany({
            where: {
                id: { notIn: enrolledStudentIds },
                ...(search && {
                    OR: [
                        { fullName: { contains: search, mode: 'insensitive' } },
                        { nisn: { contains: search } }
                    ]
                })
            },
            take: 20
        });

        return students;
    }, {
        query: t.Object({
            academicYearId: t.String(),
            search: t.Optional(t.String())
        })
    });
