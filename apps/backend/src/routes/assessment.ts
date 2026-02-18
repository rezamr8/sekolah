import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { AssessmentType } from "@prisma/client";

const AssessmentSchema = t.Object({
    title: t.String(),
    type: t.Enum(AssessmentType),
    subjectId: t.String(),
    classId: t.String(),
    teacherId: t.String(),
    academicYearId: t.String(),
    date: t.Optional(t.String({ format: "date" })), // ISO YYYY-MM-DD
});

const GradeInputSchema = t.Object({
    studentId: t.String(),
    score: t.Number(),
    feedback: t.Optional(t.String()),
});

export const assessmentRoutes = new Elysia({ prefix: "/assessments" })
    .get("/", async () => {
        // TODO: Filter by current user role/context
        return await prisma.assessment.findMany({
            include: { subject: true, class: true },
            orderBy: { date: "desc" }
        });
    })
    .get("/class/:classId", async ({ params: { classId } }) => {
        return await prisma.assessment.findMany({
            where: { classId },
            include: { subject: true, _count: { select: { grades: true } } },
            orderBy: { date: "desc" }
        });
    }, {
        params: t.Object({ classId: t.String() })
    })
    .get("/:id", async ({ params: { id }, error }) => {
        const assessment = await prisma.assessment.findUnique({
            where: { id },
            include: { 
                grades: {
                    include: { student: true }
                },
                subject: true,
                class: true
            }
        });
        if (!assessment) return error(404, "Assessment not found");
        return assessment;
    }, {
        params: t.Object({ id: t.String() })
    })
    .post("/", async ({ body, error }) => {
        try {
            return await prisma.assessment.create({
                data: {
                    ...body,
                    date: body.date ? new Date(body.date) : new Date(),
                }
            });
        } catch (e) {
            return error(500, { message: "Failed to create assessment", details: e });
        }
    }, {
        body: AssessmentSchema
    })
    .post("/:id/grades", async ({ params: { id }, body, error }) => {
        const { grades } = body;
        
        try {
            return await prisma.$transaction(
                grades.map((grade) => 
                    prisma.studentGrade.upsert({
                        where: {
                            studentId_assessmentId: {
                                studentId: grade.studentId,
                                assessmentId: id
                            }
                        },
                        update: {
                            score: grade.score,
                            feedback: grade.feedback,
                        },
                        create: {
                            assessmentId: id,
                            studentId: grade.studentId,
                            score: grade.score,
                            feedback: grade.feedback,
                        }
                    })
                )
            );
        } catch (e) {
            return error(500, { message: "Failed to save grades", details: e });
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Object({
            grades: t.Array(GradeInputSchema)
        })
    })
    .delete("/:id", async ({ params: { id }, error }) => {
        try {
            await prisma.assessment.delete({ where: { id } });
            return { success: true };
        } catch (e) {
            return error(500, "Failed to delete assessment");
        }
    }, {
        params: t.Object({ id: t.String() })
    });
