import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { SemesterType } from "@prisma/client";

const AcademicYearSchema = t.Object({
    name: t.String(),
    semester: t.Union([t.Literal("ODD"), t.Literal("EVEN")]),
    startDate: t.String({ format: "date" }), // Expect ISO string YYYY-MM-DD
    endDate: t.String({ format: "date" }),
    isActive: t.Optional(t.Boolean()),
});

export const academicYearRoutes = new Elysia({ prefix: "/academic-years" })
    .get("/", async () => {
        return await prisma.academicYear.findMany({
            orderBy: { startDate: "desc" },
        });
    })
    .get("/active", async () => {
        const active = await prisma.academicYear.findFirst({
            where: { isActive: true },
        });
        if (!active) throw new Error("No active academic year found");
        return active;
    })
    .get("/:id", async ({ params: { id } }) => {
        const data = await prisma.academicYear.findUnique({
            where: { id },
            include: { classes: true },
        });
        if (!data) throw new Error("Academic Year not found");
        return data;
    }, {
        params: t.Object({ id: t.String() }),
    })
    .post("/", async ({ body }) => {
        const { name, semester, startDate, endDate, isActive } = body;

        try {
            return await prisma.$transaction(async (tx) => {
                if (isActive) {
                    await tx.academicYear.updateMany({
                        where: { isActive: true },
                        data: { isActive: false },
                    });
                }

                return await tx.academicYear.create({
                    data: {
                        name,
                        semester: semester as SemesterType,
                        startDate: new Date(startDate),
                        endDate: new Date(endDate),
                        isActive: isActive || false,
                    },
                });
            });
        } catch (e) {
            throw new Error("Failed to create academic year");
        }
    }, {
        body: AcademicYearSchema,
    })
    .put("/:id", async ({ params: { id }, body }) => {
        const { name, semester, startDate, endDate, isActive } = body;

        try {
            return await prisma.$transaction(async (tx) => {
                if (isActive) {
                    await tx.academicYear.updateMany({
                        where: { isActive: true, id: { not: id } },
                        data: { isActive: false },
                    });
                }

                return await tx.academicYear.update({
                    where: { id },
                    data: {
                        name,
                        semester: semester as SemesterType,
                        startDate: new Date(startDate),
                        endDate: new Date(endDate),
                        isActive,
                    },
                });
            });
        } catch (e) {
            throw new Error("Failed to update academic year");
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: AcademicYearSchema,
    })
    .patch("/:id/active", async ({ params: { id } }) => {
        const exists = await prisma.academicYear.findUnique({ where: { id } });
        if (!exists) throw new Error("Academic Year not found");

        try {
            return await prisma.$transaction(async (tx) => {
                await tx.academicYear.updateMany({
                    where: { id: { not: id } },
                    data: { isActive: false },
                });

                return await tx.academicYear.update({
                    where: { id },
                    data: { isActive: true },
                });
            });
        } catch (e) {
            throw new Error("Failed to activate academic year");
        }
    }, {
        params: t.Object({ id: t.String() }),
    })
    .delete("/:id", async ({ params: { id } }) => {
        try {
            return await prisma.academicYear.delete({
                where: { id },
            });
        } catch (e) {
            throw new Error("Failed to delete academic year");
        }
    }, {
        params: t.Object({ id: t.String() }),
    });
