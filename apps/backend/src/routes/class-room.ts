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
        const { page = "1", limit = "10", academicYearId, level } = query;
        const skip = (Number(page) - 1) * Number(limit);
        
        const whereClause = {
            ...(academicYearId && { academicYearId }),
            ...(level && { level: Number(level) }),
        };

        const [classes, total] = await Promise.all([
            prisma.classRoom.findMany({
                where: whereClause,
                include: {
                    academicYear: true,
                    teacher: true,
                    _count: {
                        select: { students: true }, // Count active students via relation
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
        }),
    })
    .get("/:id", async ({ params: { id }, error }) => {
        const data = await prisma.classRoom.findUnique({
            where: { id },
            include: {
                academicYear: true,
                teacher: true,
                students: {
                    where: { status: "ACTIVE" }, // Only active students
                    include: {
                        student: true // Include student profile details
                    }
                },
            },
        });
        if (!data) return error(404, { message: "Class Room not found" });
        return data;
    }, {
        params: t.Object({ id: t.String() }),
    })
    .post("/", async ({ body, error }) => {
        const { name, level, curriculum, academicYearId, teacherId } = body;
        
        // Verify academic year exists
        const academicYear = await prisma.academicYear.findUnique({
            where: { id: academicYearId },
        });
        if (!academicYear) return error(400, { message: "Tahun ajaran tidak ditemukan" });
        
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
            return error(500, { message: "Failed to create class", details: e });
        }
    }, {
        body: ClassRoomSchema,
    })
    .put("/:id", async ({ params: { id }, body, error }) => {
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
            return error(500, { message: "Failed to update class", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Partial(ClassRoomSchema),
    })
    .delete("/:id", async ({ params: { id }, error }) => {
        // Check if class has students
        const hasStudents = await prisma.studentClass.count({
            where: { classId: id }
        });
        
        if (hasStudents > 0) {
            return error(400, { message: "Cannot delete class with students. Empty the class first." });
        }

        try {
            return await prisma.classRoom.delete({ where: { id } });
        } catch (e) {
            return error(500, { message: "Failed to delete class", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
    })
    
    // --- Member Management (Rombel) ---

    // Add students to class
    .post("/:id/enroll", async ({ params: { id }, body, error }) => {
        const { studentIds } = body;
        
        // 1. Get Class Info
        const classRoom = await prisma.classRoom.findUnique({ where: { id } });
        if (!classRoom) return error(404, { message: "Class not found" });
        
        // 2. Check if students are already enrolled in ANY class for THIS Academic Year
        // Logic: Find active enrollments for these students in classes that share the same academicYearId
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
            return error(400, { 
                message: `Beberapa siswa sudah terdaftar di kelas lain pada tahun ajaran ini: ${conflictNames}`,
                conflicts: existingEnrollments
            });
        }
        
        // 3. Enroll Students
        try {
            // Using transaction to ensure all or nothing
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
            return error(500, { message: "Failed to enroll students", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Object({ studentIds: t.Array(t.String()) }),
    })

    // Remove student from class (Soft delete / status change)
    .delete("/:id/students/:studentId", async ({ params: { id, studentId }, query, error }) => {
        const { permanent } = query;

        try {
            if (permanent === 'true') {
                await prisma.studentClass.deleteMany({
                    where: { classId: id, studentId }
                });
            } else {
                await prisma.studentClass.updateMany({
                    where: { classId: id, studentId },
                    data: { status: "DROPPED" } // Mark as dropped instead of deleting history
                });
            }
            return { success: true };
        } catch (e) {
            return error(500, { message: "Failed to remove student", details: e });
        }
    }, {
        params: t.Object({ id: t.String(), studentId: t.String() }),
        query: t.Object({ permanent: t.Optional(t.String()) })
    })

    // Get available students (Not enrolled in any class for specific Academic Year)
    .get("/available-students", async ({ query }) => {
        const { academicYearId, search } = query;
        if (!academicYearId) return [];

        // Find students who HAVE active enrollment in this academic year
        const enrolledStudentIds = await prisma.studentClass.findMany({
            where: {
                status: "ACTIVE",
                class: { academicYearId }
            },
            select: { studentId: true }
        }).then(res => res.map(r => r.studentId));

        // Find students NOT in that list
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
