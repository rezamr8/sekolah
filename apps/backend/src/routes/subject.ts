import { Elysia, t } from "elysia";
import { prisma } from "../db";

export const subjectRoutes = new Elysia({ prefix: "/subjects" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10", type, search, teacherId, date } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const where: any = {};
        if (type) {
            where.type = type;
        }

        const conditions: any[] = [];

        if (teacherId) {
            const targetDate = date ? new Date(date + "T12:00:00") : new Date();
            const startOfDay = new Date(new Date(targetDate).setUTCHours(0, 0, 0, 0));
            const endOfDay = new Date(new Date(targetDate).setUTCHours(23, 59, 59, 999));

            // Only include schedules from the active academic year
            const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
            const yearFilter = activeYear ? { academicYearId: activeYear.id } : {};

            conditions.push({
                OR: [
                    { teachers: { some: { id: teacherId } } },
                    { schedules: { some: { teacherId, ...yearFilter } } },
                    { schedules: { some: { ...yearFilter, substituteAssignments: { some: { substituteTeacherId: teacherId, absence: { date: { gte: startOfDay, lte: endOfDay } } } } } } }
                ]
            });
        }
        if (search) {
            conditions.push({
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { code: { contains: search, mode: 'insensitive' } },
                ]
            });
        }

        if (conditions.length > 0) {
            where.AND = conditions;
        }

        const [subjects, total] = await Promise.all([
            prisma.subject.findMany({
                where,
                skip,
                take: Number(limit),
                orderBy: { code: "asc" },
                include: {
                    _count: {
                        select: { teachers: true }
                    }
                }
            }),
            prisma.subject.count({ where })
        ]);

        return {
            data: subjects,
            meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
        };
    }, {
        query: t.Object({
            page: t.Optional(t.String()),
            limit: t.Optional(t.String()),
            type: t.Optional(t.String()),
            search: t.Optional(t.String()),
            teacherId: t.Optional(t.String()),
            date: t.Optional(t.String()),
        })
    })
    .get("/:id", async ({ params: { id } }) => {
        const subject = await prisma.subject.findUnique({
            where: { id },
            include: {
                teachers: true
            }
        });
        if (!subject) throw new Error("Subject not found");
        return subject;
    }, {
        params: t.Object({
            id: t.String(),
        }),
    })
    .post("/", async ({ body }) => {
        const { code, name, description } = body;

        return await prisma.subject.create({
            data: {
                code,
                name,
                description
            }
        });
    }, {
        body: t.Object({
            code: t.String(),
            name: t.String(),
            description: t.Optional(t.String())
        })
    })
    .put("/:id", async ({ params: { id }, body }) => {
        const { code, name, description } = body;

        return await prisma.subject.update({
            where: { id },
            data: {
                ...(code && { code }),
                ...(name && { name }),
                ...(description !== undefined && { description })
            }
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            code: t.Optional(t.String()),
            name: t.Optional(t.String()),
            description: t.Optional(t.String())
        })
    })
    .delete("/:id", async ({ params: { id } }) => {
        return await prisma.subject.delete({
            where: { id }
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
    });
