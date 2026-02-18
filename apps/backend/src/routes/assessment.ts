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
    date: t.Optional(t.String({ format: "date" })),
});

const GradeInputSchema = t.Object({
    studentId: t.String(),
    score: t.Number(),
    feedback: t.Optional(t.String()),
});

export const assessmentRoutes = new Elysia({ prefix: "/assessments" })
    .get("/", async () => {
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
    .get("/:id", async ({ params: { id } }) => {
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
        if (!assessment) throw new Error("Assessment not found");
        return assessment;
    }, {
        params: t.Object({ id: t.String() })
    })
    .post("/", async ({ body }) => {
        try {
            return await prisma.assessment.create({
                data: {
                    ...body,
                    date: body.date ? new Date(body.date) : new Date(),
                }
            });
        } catch (e) {
            throw new Error("Failed to create assessment");
        }
    }, {
        body: AssessmentSchema
    })
    .post("/:id/grades", async ({ params: { id }, body }) => {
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
            throw new Error("Failed to save grades");
        }
    }, {
        params: t.Object({ id: t.String() }),
        body: t.Object({
            grades: t.Array(GradeInputSchema)
        })
    })
    .delete("/:id", async ({ params: { id } }) => {
        try {
            await prisma.assessment.delete({ where: { id } });
            return { success: true };
        } catch (e) {
            throw new Error("Failed to delete assessment");
        }
    }, {
        params: t.Object({ id: t.String() })
    });
