import { Elysia, t } from "elysia";
import { prisma } from "../db";

export const parentProfileRoutes = new Elysia({ prefix: "/parent-profiles" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10", search } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const where: any = {};
        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } }
            ];
        }

        const [profiles, total] = await Promise.all([
            prisma.parentProfile.findMany({
                where,
                include: {
                    user: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { fullName: 'asc' },
                skip,
                take: Number(limit),
            }),
            prisma.parentProfile.count({ where })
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
        const profile = await prisma.parentProfile.findUnique({
            where: { id },
            include: {
                user: {
                    select: { id: true, name: true, email: true, role: true }
                },
                students: {
                    include: {
                        student: {
                            select: {
                                id: true,
                                fullName: true,
                                nisn: true
                            }
                        }
                    }
                }
            },
        });
        if (!profile) throw new Error("Parent profile not found");
        return profile;
    }, {
        params: t.Object({
            id: t.String(),
        }),
    })
    .post("/", async ({ body }) => {
        const { userId, fullName, gender, phone, occupation, address } = body;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error("User not found");
        
        // Update user role to PARENT if not already PARENT
        if (user.role !== 'PARENT') {
            await prisma.user.update({
                where: { id: userId },
                data: { role: 'PARENT' }
            });
        }

        // Check if parent profile already exists for this user
        const existingParent = await prisma.parentProfile.findUnique({ where: { userId } });
        if (existingParent) {
            throw new Error("User already has a parent profile");
        }

        return await prisma.parentProfile.create({
            data: {
                userId,
                fullName,
                gender,
                phone,
                occupation,
                address,
            },
        });
    }, {
        body: t.Object({
            userId: t.String(),
            fullName: t.String(),
            gender: t.Union([t.Literal('MALE'), t.Literal('FEMALE')]),
            phone: t.Optional(t.String()),
            occupation: t.Optional(t.String()),
            address: t.Optional(t.String()),
        }),
    })
    .put("/:id", async ({ params: { id }, body }) => {
        const { fullName, gender, phone, occupation, address } = body;

        return await prisma.parentProfile.update({
            where: { id },
            data: {
                ...(fullName && { fullName }),
                ...(gender && { gender }),
                ...(phone !== undefined && { phone: phone || null }),
                ...(occupation !== undefined && { occupation: occupation || null }),
                ...(address !== undefined && { address: address || null }),
            },
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            fullName: t.Optional(t.String()),
            gender: t.Optional(t.Union([t.Literal('MALE'), t.Literal('FEMALE')])),
            phone: t.Optional(t.Union([t.String(), t.Null()])),
            occupation: t.Optional(t.Union([t.String(), t.Null()])),
            address: t.Optional(t.Union([t.String(), t.Null()])),
        }),
    })
    .delete("/:id", async ({ params: { id } }) => {
        return await prisma.parentProfile.delete({
            where: { id },
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
    });
