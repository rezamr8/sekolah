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
    .get("/active", async ({ error }) => {
        const active = await prisma.academicYear.findFirst({
            where: { isActive: true },
        });
        if (!active) return error(404, { message: "No active academic year found" });
        return active;
    })
    .get("/:id", async ({ params: { id }, error }) => {
        const data = await prisma.academicYear.findUnique({
            where: { id },
            include: { classes: true },
        });
        if (!data) return error(404, { message: "Academic Year not found" });
        return data;
    }, {
        params: t.Object({ id: t.String() }),
    })
    .post("/", async ({ body, error }) => {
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
            return error(500, { message: "Failed to create academic year", details: e });
        }
    }, {
        body: AcademicYearSchema,
    })
    .put("/:id", async ({ params: { id }, body, error }) => {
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
            return error(500, { message: "Failed to update academic year", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: AcademicYearSchema,
    })
    .patch("/:id/active", async ({ params: { id }, error }) => {
        const exists = await prisma.academicYear.findUnique({ where: { id } });
        if (!exists) return error(404, { message: "Academic Year not found" });

        try {
            return await prisma.$transaction(async (tx) => {
                // Deactivate all others
                await tx.academicYear.updateMany({
                    where: { id: { not: id } },
                    data: { isActive: false },
                });

                // Activate this one
                return await tx.academicYear.update({
                    where: { id },
                    data: { isActive: true },
                });
            });
        } catch (e) {
            return error(500, { message: "Failed to activate academic year", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
    })
    .delete("/:id", async ({ params: { id }, error }) => {
        try {
            return await prisma.academicYear.delete({
                where: { id },
            });
        } catch (e) {
            return error(500, { message: "Failed to delete academic year", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
    });
