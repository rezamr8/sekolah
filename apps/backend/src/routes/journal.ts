import { Elysia, t } from "elysia";
import { prisma } from "../db";

const JournalSchema = t.Object({
    scheduleId: t.String(),
    topic: t.String(),
    notes: t.Optional(t.String()),
    evidence: t.Optional(t.String()),
});

export const journalRoutes = new Elysia({ prefix: "/journals" })
    .get("/", async ({ query }) => {
        const { teacherId, classId, dateFrom, dateTo, page = "1", limit = "10" } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const whereClause = {
            ...(teacherId && { teacherId }),
            ...(classId && { schedule: { classId } }),
            ...(dateFrom && dateTo && {
                date: {
                    gte: new Date(dateFrom),
                    lte: new Date(dateTo)
                }
            })
        };

        const [journals, total] = await Promise.all([
            prisma.teachingJournal.findMany({
                where: whereClause,
                include: {
                    teacher: { select: { fullName: true } },
                    schedule: {
                        include: {
                            subject: { select: { name: true } },
                            class: { select: { name: true } }
                        }
                    }
                },
                orderBy: { date: "desc" },
                skip,
                take: Number(limit)
            }),
            prisma.teachingJournal.count({ where: whereClause })
        ]);

        return {
            data: journals,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                totalPages: Math.ceil(total / Number(limit))
            }
        };
    }, {
        query: t.Object({
            teacherId: t.Optional(t.String()),
            classId: t.Optional(t.String()),
            dateFrom: t.Optional(t.String()),
            dateTo: t.Optional(t.String()),
            page: t.Optional(t.String()),
            limit: t.Optional(t.String())
        })
    })
    .get("/:id", async ({ params: { id } }) => {
        const journal = await prisma.teachingJournal.findUnique({
            where: { id },
            include: {
                teacher: true,
                schedule: {
                    include: {
                        subject: true,
                        class: true
                    }
                }
            }
        });

        if (!journal) throw new Error("Journal not found");
        return journal;
    }, {
        params: t.Object({ id: t.String() })
    })
    .post("/", async ({ body }) => {
        const { scheduleId, topic, notes, evidence } = body;

        const schedule = await prisma.classSchedule.findUnique({
            where: { id: scheduleId },
            include: { teacher: true }
        });

        if (!schedule) throw new Error("Schedule not found");

        try {
            return await prisma.teachingJournal.create({
                data: {
                    scheduleId,
                    teacherId: schedule.teacherId,
                    topic,
                    notes,
                    evidence,
                    date: new Date()
                }
            });
        } catch (e) {
            throw new Error("Failed to create journal");
        }
    }, {
        body: JournalSchema
    })
    .put("/:id", async ({ params: { id }, body }) => {
        try {
            return await prisma.teachingJournal.update({
                where: { id },
                data: {
                    topic: body.topic,
                    notes: body.notes,
                    evidence: body.evidence
                }
            });
        } catch (e) {
            throw new Error("Failed to update journal");
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Partial(JournalSchema)
    })
    .delete("/:id", async ({ params: { id } }) => {
        try {
            return await prisma.teachingJournal.delete({ where: { id } });
        } catch (e) {
            throw new Error("Failed to delete journal");
        }
    }, {
        params: t.Object({ id: t.String() })
    });
