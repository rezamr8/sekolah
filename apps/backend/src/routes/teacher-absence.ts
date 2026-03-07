import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";

export const teacherAbsenceRoutes = new Elysia({ prefix: "/teacher-absences" })
  .get("/ping", () => "PONG")

  .get("/", async ({ query, headers }) => {
    const { page = "1", limit = "10", teacherId } = query;
    const skip = (Number(page) - 1) * Number(limit);

    const cookie = headers.cookie;
    if (!cookie) {
      return { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }

    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
    if (!session?.user) {
      return { data: [], meta: { total: 0, page: 1, limit: 10, totalPages: 0 } };
    }

    const where: any = {};
    if (teacherId) where.teacherId = teacherId;
    if (session.user.role === 'TEACHER') {
      where.teacherId = session.user.id;
    }

    const [absences, total] = await Promise.all([
      prisma.teacherAbsence.findMany({
        where,
        include: {
          teacher: { select: { id: true, fullName: true, nip: true } },
          substituteAssignments: {
            include: {
              substituteTeacher: { select: { id: true, fullName: true, nip: true } },
              schedule: {
                include: {
                  subject: { select: { name: true } },
                  class: { select: { name: true } },
                }
              }
            }
          }
        },
        skip,
        take: Number(limit),
        orderBy: { date: 'desc' }
      }),
      prisma.teacherAbsence.count({ where })
    ]);

    return {
      data: absences,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
    };
  })

  .get("/:id", async ({ params: { id }, set }) => {
    const absence = await prisma.teacherAbsence.findUnique({
      where: { id },
      include: {
        teacher: { select: { id: true, fullName: true, nip: true } },
        substituteAssignments: {
          include: {
            substituteTeacher: { select: { id: true, fullName: true, nip: true } },
            schedule: {
              include: {
                subject: { select: { name: true } },
                class: { select: { name: true } },
              }
            }
          }
        }
      }
    });
    if (!absence) {
      set.status = 404;
      return { error: "Absence record not found" };
    }
    return absence;
  })

  .post("/", async ({ body, set, headers }) => {
    const { date, status, notes, substituteAssignments } = body;

    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user) {
        set.status = 403;
        return { error: "Forbidden" };
      }

      let teacherId: string;

      if (session.user.role === 'TEACHER') {
        const teacherProfile = await prisma.teacherProfile.findFirst({
          where: { userId: session.user.id }
        });
        if (!teacherProfile) {
          set.status = 400;
          return { error: "Teacher profile not found" };
        }
        teacherId = teacherProfile.id;
      } else if (session.user.role === 'ADMIN' && body.teacherId) {
        teacherId = body.teacherId;
      } else {
        set.status = 403;
        return { error: "Forbidden" };
      }

      const absence = await prisma.teacherAbsence.create({
        data: {
          teacherId,
          date: new Date(date),
          status,
          notes: notes || null,
          ...(substituteAssignments && substituteAssignments.length > 0 && {
            substituteAssignments: {
              create: substituteAssignments.map((sub: any) => ({
                scheduleId: sub.scheduleId,
                substituteTeacherId: sub.substituteTeacherId
              }))
            }
          })
        }
      });

      return { success: true, absence };
    } catch (e: any) {
      console.error("Create absence error:", e);
      set.status = 500;
      return { error: e.message || "Failed to create absence record" };
    }
  }, {
    body: t.Object({
      date: t.String(),
      status: t.String(),
      notes: t.Optional(t.String()),
      teacherId: t.Optional(t.String()),
      substituteAssignments: t.Optional(t.Array(t.Object({
        scheduleId: t.String(),
        substituteTeacherId: t.String(),
      })))
    })
  })

  .delete("/:id", async ({ params: { id }, set, headers }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user || (session.user.role !== 'ADMIN' && session.user.role !== 'TEACHER')) {
        set.status = 403;
        return { error: "Forbidden" };
      }

      await prisma.teacherAbsence.delete({ where: { id } });
      return { success: true };
    } catch (e: any) {
      set.status = 404;
      return { error: "Absence record not found" };
    }
  })

  .get("/stats/summary", async ({ query }) => {
    const { startDate, endDate } = query;

    const where: any = {};
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate as string),
        lte: new Date(endDate as string)
      };
    }

    const stats = await prisma.teacherAbsence.groupBy({
      by: ['status'],
      where,
      _count: { status: true }
    });

    return stats.map(s => ({
      status: s.status,
      count: s._count.status
    }));
  });
