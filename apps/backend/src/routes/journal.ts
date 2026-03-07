import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { format } from "date-fns";

const JournalSchema = t.Object({
    scheduleId: t.String(),
    topic: t.String(),
    notes: t.Optional(t.String()),
    evidence: t.Optional(t.String()),
});

export const journalRoutes = new Elysia({ prefix: "/journals" })
    // Get teacher's own schedules + their substitute schedules for a day
    .get("/my-schedules", async ({ query, set, headers, request }) => {
        let user;
        try {
            const session = await auth.api.getSession({
                headers: request.headers
            });
            user = session?.user;
        } catch (e) {
            console.error("Session fetch error:", e);
        }

        console.log("Entering /my-schedules. User parameter is:", user?.email);
        if (!user) {
            set.status = 401;
            return { error: "Unauthorized", message: "Silakan login terlebih dahulu" };
        }

        const teacherProfile = await prisma.teacherProfile.findFirst({
            where: { userId: user.id }
        });

        const { academicYearId, dayOfWeek, date } = query;
        console.log("GET /my-schedules -> User:", user.email, "| Query:", query);
        const where: any = {};

        // Filter by active academic year if not explicitly provided
        if (academicYearId) {
            where.academicYearId = academicYearId;
        } else {
            const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
            if (activeYear) {
                where.academicYearId = activeYear.id;
            }
        }

        if (dayOfWeek) where.dayOfWeek = dayOfWeek;

        if (teacherProfile) {
            const targetDate = date ? new Date(date + "T12:00:00") : new Date();
            const startOfDay = new Date(new Date(targetDate).setUTCHours(0, 0, 0, 0));
            const endOfDay = new Date(new Date(targetDate).setUTCHours(23, 59, 59, 999));

            where.OR = [
                { teacherId: teacherProfile.id }, // Their own schedules
                {
                    substituteAssignments: {
                        some: {
                            substituteTeacherId: teacherProfile.id,
                            absence: { date: { gte: startOfDay, lte: endOfDay } }
                        }
                    }
                } // Schedules where they substitute on that date
            ];
        }

        const schedules = await prisma.classSchedule.findMany({
            where,
            include: {
                subject: { select: { id: true, name: true, code: true } },
                class: { select: { id: true, name: true, level: true } },
                academicYear: { select: { id: true, name: true, isActive: true } },
            },
            orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }]
        });

        return { data: schedules, teacherId: teacherProfile?.id || null };
    }, {
        query: t.Object({ academicYearId: t.Optional(t.String()), dayOfWeek: t.Optional(t.String()), date: t.Optional(t.String()) })
    })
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
    .post("/", async ({ body, request, set }: any) => {
        let user;
        const session = await auth.api.getSession({ headers: request.headers });
        user = session?.user;
        if (!user) return { error: "Unauthorized" };

        const { scheduleId, topic, notes, evidenceFiles } = body;

        const schedule = await prisma.classSchedule.findUnique({
            where: { id: scheduleId },
            include: { teacher: true }
        });

        if (!schedule) throw new Error("Schedule not found");

        let teacherId = schedule.teacherId;

        // Substitute Check
        const role = user?.role?.toUpperCase() || "";
        if (role === "TEACHER") {
            const teacherProfile = await prisma.teacherProfile.findFirst({
                where: { userId: user.id }
            });
            if (teacherProfile && teacherProfile.id !== schedule.teacherId) {
                // Check if they are a substitute for this schedule at any time
                // This allows teachers to fill journals retrospectively
                const isSub = await prisma.substituteAssignment.findFirst({
                    where: {
                        scheduleId: scheduleId,
                        substituteTeacherId: teacherProfile.id,
                    }
                });

                if (isSub) {
                    teacherId = teacherProfile.id; // Override the scheduled teacher with substitute
                } else {
                    set.status = 403;
                    return { error: "Anda tidak memiliki kewenangan (bukan guru pengampu/inval) untuk jadwal ini." };
                }
            } else if (teacherProfile) {
                teacherId = teacherProfile.id;
            }
        }

        console.log("POST /journals Attempt:", {
            scheduleId,
            scheduleTeacherId: schedule.teacherId,
            teacherId,
            userRole: user?.role,
            userId: user?.id,
            topic
        });

        try {
            const files = Array.isArray(evidenceFiles) ? evidenceFiles : (evidenceFiles ? [evidenceFiles] : []);

            let teacherProfile = await prisma.teacherProfile.findFirst({
                where: { id: teacherId }
            });
            const teacherName = teacherProfile?.fullName?.replace(/[^a-zA-Z0-9]/g, '_') || 'Tamu';
            const now = new Date();
            const yearFolder = format(now, "yyyy");
            const monthFolder = format(now, "MM");
            const uploadDir = join(process.cwd(), `public/uploads/journals/${teacherName}/${yearFolder}/${monthFolder}`);

            await mkdir(uploadDir, { recursive: true });

            const uploadedUrls = [];
            for (const file of files) {
                if (file && file.size > 0 && file.name) {
                    const arrayBuffer = await file.arrayBuffer();
                    const buffer = Buffer.from(arrayBuffer);
                    const safeName = Date.now() + "_" + file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
                    const filePath = join(uploadDir, safeName);
                    await writeFile(filePath, buffer);
                    uploadedUrls.push(`/uploads/journals/${teacherName}/${yearFolder}/${monthFolder}/${safeName}`);
                }
            }

            const evidenceToSave = uploadedUrls.length > 0 ? JSON.stringify(uploadedUrls) : null;

            return await prisma.teachingJournal.create({
                data: {
                    scheduleId,
                    teacherId,
                    topic,
                    notes,
                    evidence: evidenceToSave,
                    date: new Date()
                }
            });
        } catch (e: any) {
            console.error("[Journal Create Error]", e);
            throw new Error(e.message || "Failed to create journal");
        }
    })
    .put("/:id", async ({ params: { id }, body, request, set }: any) => {
        let user;
        const session = await auth.api.getSession({ headers: request.headers });
        user = session?.user;
        if (!user) return { error: "Unauthorized" };

        try {
            const currentJournal = await prisma.teachingJournal.findUnique({
                where: { id },
                include: { teacher: true }
            });
            if (!currentJournal) throw new Error("Journal not found");

            const existingEvidence = Array.isArray(body.existingEvidence) ? body.existingEvidence : (body.existingEvidence ? [body.existingEvidence] : []);
            const newFiles = Array.isArray(body.evidenceFiles) ? body.evidenceFiles : (body.evidenceFiles ? [body.evidenceFiles] : []);

            let uploadedUrls = [...existingEvidence];
            if (newFiles.length > 0) {
                const teacherName = currentJournal.teacher?.fullName?.replace(/[^a-zA-Z0-9]/g, '_') || 'Tamu';
                const now = new Date();
                const yearFolder = format(now, "yyyy");
                const monthFolder = format(now, "MM");
                const uploadDir = join(process.cwd(), `public/uploads/journals/${teacherName}/${yearFolder}/${monthFolder}`);
                await mkdir(uploadDir, { recursive: true });

                for (const file of newFiles) {
                    if (file && file.size > 0 && file.name) {
                        const arrayBuffer = await file.arrayBuffer();
                        const buffer = Buffer.from(arrayBuffer);
                        const safeName = Date.now() + "_" + file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
                        const filePath = join(uploadDir, safeName);
                        await writeFile(filePath, buffer);
                        uploadedUrls.push(`/uploads/journals/${teacherName}/${yearFolder}/${monthFolder}/${safeName}`);
                    }
                }
            }

            const evidenceToSave = uploadedUrls.length > 0 ? JSON.stringify(uploadedUrls) : null;

            return await prisma.teachingJournal.update({
                where: { id },
                data: {
                    topic: body.topic,
                    notes: body.notes,
                    evidence: evidenceToSave
                }
            });
        } catch (e) {
            console.error("[Journal Update Error]", e);
            throw new Error("Failed to update journal");
        }
    })
    .delete("/:id", async ({ params: { id }, request, set }: any) => {
        let user;
        const session = await auth.api.getSession({ headers: request.headers });
        user = session?.user;
        if (!user) return { error: "Unauthorized" };

        try {
            return await prisma.teachingJournal.delete({ where: { id } });
        } catch (e) {
            throw new Error("Failed to delete journal");
        }
    }, {
        params: t.Object({ id: t.String() })
    });
