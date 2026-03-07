import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";

export const userInfoRoutes = new Elysia({ prefix: "/user-info" })
  .get("/ping", () => "PONG")

  .get("/me", async ({ headers, set }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user) {
        set.status = 401;
        return { error: "Session not found" };
      }

      const user = session.user;

      let profile: any = null;

      if (user.role === 'STUDENT') {
        profile = await prisma.studentProfile.findUnique({
          where: { userId: user.id },
          include: {
            classHistory: {
              where: { status: 'ACTIVE' },
              include: { class: true },
              take: 1
            }
          }
        });
      } else if (user.role === 'TEACHER') {
        profile = await prisma.teacherProfile.findUnique({
          where: { userId: user.id }
        });
      } else if (user.role === 'PARENT') {
        profile = await prisma.parentProfile.findUnique({
          where: { userId: user.id },
          include: {
            students: {
              include: {
                student: {
                  include: {
                    classHistory: {
                      where: { status: 'ACTIVE' },
                      include: { class: true },
                      take: 1
                    }
                  }
                }
              }
            }
          }
        });
      } else if (user.role === 'STAFF') {
        profile = await prisma.staffProfile.findUnique({
          where: { userId: user.id }
        });
      }

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.image
        },
        profile
      };
    } catch (e: any) {
      console.error("Get user info error:", e);
      set.status = 500;
      return { error: e.message || "Internal server error" };
    }
  })

  .put("/me", async ({ body, headers, set }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user) {
        set.status = 401;
        return { error: "Session not found" };
      }

      const { name, image } = body;

      const updatedUser = await prisma.user.update({
        where: { id: session.user.id },
        data: {
          ...(name ? { name } : {}),
          ...(image !== undefined ? { image } : {})
        }
      });

      return { success: true, user: updatedUser };
    } catch (e: any) {
      console.error("Update user info error:", e);
      set.status = 500;
      return { error: e.message || "Internal server error" };
    }
  }, {
    body: t.Object({
      name: t.Optional(t.String()),
      image: t.Optional(t.String()),
    })
  })

  .get("/:id", async ({ params: { id }, set, headers }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user) {
        set.status = 401;
        return { error: "Session not found" };
      }

      const user = await prisma.user.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          image: true,
          createdAt: true
        }
      });

      if (!user) {
        set.status = 404;
        return { error: "User not found" };
      }

      let profile: any = null;

      if (user.role === 'STUDENT') {
        profile = await prisma.studentProfile.findUnique({
          where: { userId: user.id }
        });
      } else if (user.role === 'TEACHER') {
        profile = await prisma.teacherProfile.findUnique({
          where: { userId: user.id }
        });
      } else if (user.role === 'PARENT') {
        profile = await prisma.parentProfile.findUnique({
          where: { userId: user.id }
        });
      }

      return { user, profile };
    } catch (e: any) {
      console.error("Get user by id error:", e);
      set.status = 500;
      return { error: e.message || "Internal server error" };
    }
  });
