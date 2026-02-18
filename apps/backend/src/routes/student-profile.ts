import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { unlink } from "fs/promises";
import { join } from "path";

export const studentProfileRoutes = new Elysia({ prefix: "/student-profiles" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10", search, classId } = query;
        const skip = (Number(page) - 1) * Number(limit);

        const where: any = {};
        if (search) {
            where.OR = [
                { fullName: { contains: search, mode: 'insensitive' } },
                { nisn: { contains: search, mode: 'insensitive' } },
                { user: { name: { contains: search, mode: 'insensitive' } } },
                { user: { email: { contains: search, mode: 'insensitive' } } }
            ];
        }

        const [profiles, total] = await Promise.all([
            prisma.studentProfile.findMany({
                where,
                include: {
                    user: {
                        select: { id: true, name: true, email: true, role: true }
                    },
                    classHistory: {
                        where: { status: "ACTIVE" },
                        include: {
                            class: {
                                select: { id: true, name: true, level: true }
                            }
                        },
                        take: 1
                    },
                    parents: {
                        include: {
                            parent: {
                                select: {
                                    id: true,
                                    fullName: true,
                                    gender: true,
                                    phone: true,
                                    occupation: true,
                                    user: {
                                        select: { email: true }
                                    }
                                }
                            }
                        }
                    }
                },
                orderBy: { fullName: 'asc' },
                skip,
                take: Number(limit),
            }),
            prisma.studentProfile.count({ where })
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
            classId: t.Optional(t.String()),
        }),
    })
    .get("/:id", async ({ params: { id } }) => {
        const profile = await prisma.studentProfile.findUnique({
            where: { id },
            include: {
                user: {
                    select: { id: true, name: true, email: true, role: true, createdAt: true }
                },
                classHistory: {
                    where: { status: "ACTIVE" },
                    include: {
                        class: {
                            include: {
                                academicYear: true
                            }
                        }
                    },
                    take: 1
                },
                parents: {
                    include: {
                        parent: {
                            select: {
                                id: true,
                                fullName: true,
                                gender: true,
                                phone: true,
                                occupation: true,
                                address: true,
                                user: {
                                    select: { email: true }
                                }
                            }
                        }
                    }
                }
            },
        });
        if (!profile) throw new Error("Student profile not found");
        return profile;
    }, {
        params: t.Object({
            id: t.String(),
        }),
    })
    .post("/", async ({ body }) => {
        const { userId, fullName, nisn, gender, photo, birthPlace, birthDate, address, religion } = body;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) throw new Error("User not found");
        if (user.role !== 'STUDENT') throw new Error("User must have STUDENT role");

        return await prisma.studentProfile.create({
            data: {
                userId,
                fullName,
                nisn,
                gender,
                photo,
                birthPlace,
                birthDate: birthDate ? new Date(birthDate) : null,
                address,
                religion,
            },
        });
    }, {
        body: t.Object({
            userId: t.String(),
            fullName: t.String(),
            nisn: t.Optional(t.String()),
            gender: t.Union([t.Literal('MALE'), t.Literal('FEMALE')]),
            photo: t.Optional(t.String()),
            birthPlace: t.Optional(t.String()),
            birthDate: t.Optional(t.String()),
            address: t.Optional(t.String()),
            religion: t.Optional(t.String()),
        }),
    })
    .put("/:id", async ({ params: { id }, body }) => {
        const { fullName, nisn, gender, photo, birthPlace, birthDate, address, religion, classId } = body;

        return await prisma.studentProfile.update({
            where: { id },
            data: {
                ...(fullName && { fullName }),
                ...(nisn !== undefined && { nisn: nisn || null }),
                ...(gender && { gender }),
                ...(photo !== undefined && { photo: photo || null }),
                ...(birthPlace !== undefined && { birthPlace: birthPlace || null }),
                ...(birthDate !== undefined && { birthDate: birthDate ? new Date(birthDate) : null }),
                ...(address !== undefined && { address: address || null }),
                ...(religion !== undefined && { religion: religion || null }),
                ...(classId !== undefined && { classId: classId || null }),
            },
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            fullName: t.Optional(t.String()),
            nisn: t.Optional(t.Union([t.String(), t.Null()])),
            gender: t.Optional(t.Union([t.Literal('MALE'), t.Literal('FEMALE')])),
            photo: t.Optional(t.Union([t.String(), t.Null()])),
            birthPlace: t.Optional(t.Union([t.String(), t.Null()])),
            birthDate: t.Optional(t.Union([t.String(), t.Null()])),
            address: t.Optional(t.Union([t.String(), t.Null()])),
            religion: t.Optional(t.Union([t.String(), t.Null()])),
            classId: t.Optional(t.Union([t.String(), t.Null()])),
        }),
    })
    .delete("/:id", async ({ params: { id } }) => {
        const profile = await prisma.studentProfile.findUnique({ where: { id } });
        
        // Delete photo file if exists
        if (profile?.photo) {
            const photoPath = join(process.cwd(), 'public', profile.photo);
            try {
                await unlink(photoPath);
            } catch (err) {
                // File might not exist, ignore error
            }
        }
        
        return await prisma.studentProfile.delete({
            where: { id },
        });
    }, {
        params: t.Object({
            id: t.String(),
        }),
    })
    .post("/:id/upload-photo", async ({ params: { id }, body }) => {
        const student = await prisma.studentProfile.findUnique({ where: { id } });
        if (!student) throw new Error("Student profile not found");
        
        const photo = body.file;
        if (!photo || !photo.name) throw new Error("No file uploaded");
        
        // Create unique filename
        const ext = photo.name.split('.').pop();
        const filename = `student-${id}-${Date.now()}.${ext}`;
        const filePath = join(process.cwd(), 'public', 'uploads', 'photos', filename);
        
        // Save file
        await Bun.write(filePath, photo);
        
        // Delete old photo if exists
        if (student.photo) {
            const oldPath = join(process.cwd(), 'public', student.photo);
            try {
                await unlink(oldPath);
            } catch (err) {
                // File might not exist, ignore error
            }
        }
        
        // Update profile with new photo path
        const updated = await prisma.studentProfile.update({
            where: { id },
            data: { photo: `/uploads/photos/${filename}` }
        });
        
        return { success: true, photo: updated.photo };
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            file: t.File()
        })
    })
    .post("/:id/parents", async ({ params: { id }, body }) => {
        const { parentIds, relationship } = body;
        
        const student = await prisma.studentProfile.findUnique({ where: { id } });
        if (!student) throw new Error("Student profile not found");
        
        // Link parents to student
        const links = parentIds.map((parentId: string) => ({
            studentId: id,
            parentId: parentId,
            relationship: relationship || "WALI"
        }));
        
        await prisma.studentParent.createMany({
            data: links,
            skipDuplicates: true
        });
        
        return { success: true, count: parentIds.length };
    }, {
        params: t.Object({
            id: t.String(),
        }),
        body: t.Object({
            parentIds: t.Array(t.String()),
            relationship: t.Optional(t.String())
        })
    })
    .delete("/:id/parents/:parentId", async ({ params: { id, parentId } }) => {
        await prisma.studentParent.deleteMany({
            where: {
                studentId: id,
                parentId: parentId
            }
        });
        
        return { success: true };
    }, {
        params: t.Object({
            id: t.String(),
            parentId: t.String(),
        }),
    });
