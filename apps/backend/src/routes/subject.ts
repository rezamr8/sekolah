import { Elysia, t } from "elysia";
import { prisma } from "../db";

export const subjectRoutes = new Elysia({ prefix: "/subjects" })
    .get("/", async ({ query }) => {
        const { page = "1", limit = "10" } = query;
        const skip = (Number(page) - 1) * Number(limit);
        
        const [subjects, total] = await Promise.all([
            prisma.subject.findMany({
                skip,
                take: Number(limit),
                orderBy: { code: "asc" },
                include: {
                    _count: {
                        select: { teachers: true }
                    }
                }
            }),
            prisma.subject.count()
        ]);

        return {
            data: subjects,
            meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
        };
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
