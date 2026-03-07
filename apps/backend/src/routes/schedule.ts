import { Elysia, t } from "elysia";
import { prisma } from "../db";

export const scheduleRoutes = new Elysia({ prefix: "/schedules" })
    .get("/", async ({ query }) => {
        const { classId, teacherId, academicYearId } = query;

        const where: any = {};
        if (classId) where.classId = classId;
        if (teacherId) where.teacherId = teacherId;
        if (academicYearId) where.academicYearId = academicYearId;

        return await prisma.classSchedule.findMany({
            where,
            include: {
                subject: true,
                class: true,
                teacher: true,
                academicYear: true,
            },
            orderBy: {
                dayOfWeek: 'asc',
                // Note: String sorting for days might not be ideal (Monday, Tuesday...), 
                // but acceptable for now or handle in frontend
            }
        });
    }, {
        query: t.Object({
            classId: t.Optional(t.String()),
            teacherId: t.Optional(t.String()),
            academicYearId: t.Optional(t.String()),
            dayOfWeek: t.Optional(t.String()),
        })
    })
    .post("/", async ({ body, set }) => {
        const { dayOfWeek, startTime, endTime, subjectId, classId, teacherId, academicYearId } = body;

        // Overlap check
        // Same Class OR Same Teacher
        // Same Day
        // Overlapping Time: (StartA < EndB) and (EndA > StartB)

        // 1. Check Class Conflict
        const classConflict = await prisma.classSchedule.findFirst({
            where: {
                academicYearId,
                dayOfWeek,
                classId,
                AND: [
                    { startTime: { lt: endTime } },
                    { endTime: { gt: startTime } }
                ]
            },
            include: { subject: true }
        });

        if (classConflict) {
            set.status = 409;
            return `Bentrok Kelas: Kelas ini sudah ada mapel "${classConflict.subject.code}" pada jam ${classConflict.startTime}-${classConflict.endTime}.`;
        }

        // 2. Check Teacher Conflict
        const teacherConflict = await prisma.classSchedule.findFirst({
            where: {
                academicYearId,
                dayOfWeek,
                teacherId,
                AND: [
                    { startTime: { lt: endTime } },
                    { endTime: { gt: startTime } }
                ]
            },
            include: { class: true }
        });

        if (teacherConflict) {
            set.status = 409;
            return `Bentrok Guru: Guru ini sedang mengajar di "${teacherConflict.class.name}" pada jam ${teacherConflict.startTime}-${teacherConflict.endTime}.`;
        }

        return await prisma.classSchedule.create({
            data: {
                dayOfWeek,
                startTime,
                endTime,
                subjectId,
                classId,
                teacherId,
                academicYearId
            },
            include: {
                subject: true,
                class: true,
                teacher: true,
                academicYear: true,
            }
        });
    }, {
        body: t.Object({
            dayOfWeek: t.String(),
            startTime: t.String(), // "HH:MM"
            endTime: t.String(),   // "HH:MM"
            subjectId: t.String(),
            classId: t.String(),
            teacherId: t.String(),
            academicYearId: t.String(),
        })
    })
    .get("/:id", async ({ params: { id }, set }) => {
        const schedule = await prisma.classSchedule.findUnique({
            where: { id },
            include: {
                subject: true,
                class: true,
                teacher: true,
                academicYear: true,
            },
        });
        if (!schedule) {
            set.status = 404;
            return { error: "Schedule not found" };
        }
        return schedule;
    }, {
        params: t.Object({ id: t.String() })
    })
    .delete("/:id", async ({ params: { id }, set }) => {
        try {
            return await prisma.classSchedule.delete({
                where: { id }
            });
        } catch (e) {
            set.status = 404;
            return "Schedule not found";
        }
    }, {
        params: t.Object({
            id: t.String()
        })
    });
