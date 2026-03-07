import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";

export const taskAssignmentRoutes = new Elysia({ prefix: "/task-assignments" })
  .get("/ping", () => "PONG")

  .get("/", async ({ query, headers }) => {
    const { page = "1", limit = "10" } = query;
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
    if (session.user.role === 'TEACHER') {
      where.teacherId = session.user.id;
    }

    const [assignments, total] = await Promise.all([
      prisma.taskAssignment.findMany({
        where,
        include: {
          teacher: { select: { id: true, fullName: true } },
          subject: { select: { id: true, name: true } },
          class: { select: { id: true, name: true } }
        },
        skip,
        take: Number(limit),
        orderBy: { dueDate: 'asc' }
      }),
      prisma.taskAssignment.count({ where })
    ]);

    return {
      data: assignments,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
    };
  })

  .get("/:id", async ({ params: { id }, set }) => {
    const assignment = await prisma.taskAssignment.findUnique({
      where: { id },
      include: {
        teacher: { select: { id: true, fullName: true } },
        subject: { select: { id: true, name: true } },
        class: { select: { id: true, name: true } }
      }
    });
    if (!assignment) {
      set.status = 404;
      return { error: "Assignment not found" };
    }
    return assignment;
  })

  .post("/", async ({ body, set, headers }) => {
    const { title, description, subjectId, classId, dueDate } = body;

    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user || session.user.role !== 'TEACHER') {
        set.status = 403;
        return { error: "Forbidden - Teacher only" };
      }

      const teacherProfile = await prisma.teacherProfile.findFirst({
        where: { userId: session.user.id }
      });

      if (!teacherProfile) {
        set.status = 400;
        return { error: "Teacher profile not found" };
      }

      const assignment = await prisma.taskAssignment.create({
        data: {
          title,
          description: description || null,
          subjectId,
          classId,
          teacherId: teacherProfile.id,
          dueDate: dueDate ? new Date(dueDate) : null,
        }
      });

      return { success: true, assignment };
    } catch (e: any) {
      console.error("Create assignment error:", e);
      set.status = 500;
      return { error: e.message || "Failed to create assignment" };
    }
  }, {
    body: t.Object({
      title: t.String(),
      description: t.Optional(t.String()),
      subjectId: t.String(),
      classId: t.String(),
      dueDate: t.Optional(t.String()),
    })
  })

  .put("/:id", async ({ params: { id }, body, set, headers }) => {
    const { title, description, dueDate } = body;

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

      const assignment = await prisma.taskAssignment.update({
        where: { id },
        data: {
          ...(title ? { title } : {}),
          ...(description !== undefined ? { description } : {}),
          ...(dueDate ? { dueDate: new Date(dueDate) } : {}),
        }
      });

      return { success: true, assignment };
    } catch (e: any) {
      set.status = 404;
      return { error: "Assignment not found" };
    }
  }, {
    body: t.Object({
      title: t.Optional(t.String()),
      description: t.Optional(t.String()),
      dueDate: t.Optional(t.String()),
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
      if (!session?.user || session.user.role !== 'TEACHER') {
        set.status = 403;
        return { error: "Forbidden - Teacher only" };
      }

      await prisma.taskAssignment.delete({ where: { id } });
      return { success: true };
    } catch (e: any) {
      set.status = 404;
      return { error: "Assignment not found" };
    }
  });
