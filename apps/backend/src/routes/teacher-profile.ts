import { Elysia, t } from "elysia";
import { prisma } from "../db";

export const teacherProfileRoutes = new Elysia({ prefix: "/teacher-profiles" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10", search } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const where: any = {};
        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { nip: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } }
            ];
        }

        const [profiles, total] = await Promise.all([
            prisma.teacherProfile.findMany({
                where,
                include: {
                    user: {
                        select: { id: true, name: true, email: true, role: true }
                    },
                    subjects: true,
                    homeroomClasses: true, // Updated from classes
                    schedules: { // Include teaching schedule summary
                        select: {
                            dayOfWeek: true,
                            startTime: true,
                            endTime: true,
                            subject: { select: { name: true } },
                            class: { select: { name: true } }
                        }
                    }
                },
                orderBy: { fullName: 'asc' },
                skip,
                take: Number(limit),
            }),
            prisma.teacherProfile.count({ where })
        ]);

        return {
            data: profiles,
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
            search: t.Optional(t.String()),
        }),
    })
    .get("/:id", async ({ params: { id } }) => {
        const profile = await prisma.teacherProfile.findUnique({
            where: { id },
            include: {
                user: {
                    select: { id: true, name: true, email: true, role: true, createdAt: true }
                },
                subjects: true,
                homeroomClasses: true,
                schedules: true
            },
        });
        if (!profile) throw new Error("Teacher profile not found");
        return profile;
    }, {
        params: t.Object({
            id: t.String(),
        }),
    })
    .post("/", async ({ body }) => {
        const { userId, fullName, nip, nuptk, gender, phone, address, employmentStatus, lastEducation, certification, subjectIds } = body as any;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error("User not found");
        // We might want to allow creating profile for user who is not yet TEACHER but will be promoted? 
        // Or enforce TEACHER role. Let's enforce for consistency.
        if (user.role !== 'TEACHER') throw new Error("User must have TEACHER role");

        const data: any = {
            userId,
            fullName,
            nip,
            nuptk,
            gender,
            phone,
            address,
            employmentStatus,
            lastEducation,
            certification
        };

        if (subjectIds && subjectIds.length > 0) {
            data.subjects = {
                connect: subjectIds.map((id: string) => ({ id }))
            };
        }

        return await prisma.teacherProfile.create({
            data,
            include: { subjects: true }
        });
    }, {
        body: t.Object({
            userId: t.String(),
            fullName: t.String(),
            nip: t.Optional(t.String()),
            nuptk: t.Optional(t.String()),
            gender: t.Union([t.Literal('MALE'), t.Literal('FEMALE')]),
            phone: t.Optional(t.String()),
            address: t.Optional(t.String()),
            employmentStatus: t.Optional(t.String()),
            lastEducation: t.Optional(t.String()),
            certification: t.Optional(t.Boolean()),
            subjectIds: t.Optional(t.Array(t.String())),
        }),
    })
    .put("/:id", async ({ params: { id }, body }) => {
        const { fullName, nip, nuptk, gender, phone, address, employmentStatus, lastEducation, certification, subjectIds } = body as any;

        const data: any = {
            ...(fullName && { fullName }),
            ...(nip !== undefined && { nip: nip || null }),
            ...(nuptk !== undefined && { nuptk: nuptk || null }),
            ...(gender && { gender }),
            ...(phone !== undefined && { phone: phone || null }),
            ...(address !== undefined && { address: address || null }),
            ...(employmentStatus !== undefined && { employmentStatus: employmentStatus || null }),
            ...(lastEducation !== undefined && { lastEducation: lastEducation || null }),
            ...(certification !== undefined && { certification }),
        };

        if (subjectIds) {
            data.subjects = {
                set: subjectIds.map((sid: string) => ({ id: sid }))
            };
        }

        return await prisma.teacherProfile.update({
            where: { id },
            data,
            include: { subjects: true }
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            fullName: t.Optional(t.String()),
            nip: t.Optional(t.Union([t.String(), t.Null()])),
            nuptk: t.Optional(t.Union([t.String(), t.Null()])),
            gender: t.Optional(t.Union([t.Literal('MALE'), t.Literal('FEMALE')])),
            phone: t.Optional(t.Union([t.String(), t.Null()])),
            address: t.Optional(t.Union([t.String(), t.Null()])),
            employmentStatus: t.Optional(t.Union([t.String(), t.Null()])),
            lastEducation: t.Optional(t.Union([t.String(), t.Null()])),
            certification: t.Optional(t.Union([t.Boolean(), t.Null()])),
            subjectIds: t.Optional(t.Array(t.String())),
        }),
    })
    .delete("/:id", async ({ params: { id } }) => {
        return await prisma.teacherProfile.delete({
            where: { id },
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
    });
