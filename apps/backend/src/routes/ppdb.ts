import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";

export const ppdbRoutes = new Elysia({ prefix: "/ppdb" })
  .get("/ping", () => "PONG")

  .get("/", async ({ query, headers, set }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }
      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user || (session.user as any).role !== 'ADMIN') {
        set.status = 403;
        return { error: "Forbidden - Admin only" };
      }

      const { q, status, page = "1", limit = "10" } = query;
      const skip = (Number(page) - 1) * Number(limit);

      const where: any = {};
      if (q) {
        where.OR = [
          { studentName: { contains: q, mode: 'insensitive' } },
          { parentName: { contains: q, mode: 'insensitive' } },
          { registrationNumber: { contains: q, mode: 'insensitive' } }
        ];
      }
      if (status && status !== 'ALL') where.status = status;

      const [registrations, total] = await Promise.all([
        prisma.pPDBRegistration.findMany({
          where,
          skip,
          take: Number(limit),
          orderBy: { createdAt: 'desc' }
        }),
        prisma.pPDBRegistration.count({ where })
      ]);

      return {
        data: registrations,
        meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
      };
    } catch (e: any) {
      set.status = 500;
      return { error: "Internal server error" };
    }
  })

  .get("/:id", async ({ params: { id }, set, headers }) => {
    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }
      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user || (session.user as any).role !== 'ADMIN') {
        set.status = 403;
        return { error: "Forbidden - Admin only" };
      }

      const registration = await prisma.pPDBRegistration.findUnique({
        where: { id }
      });
      if (!registration) {
        set.status = 404;
        return { error: "Registration not found" };
      }
      return registration;
    } catch (e: any) {
      set.status = 500;
      return { error: "Internal server error" };
    }
  })

  .post("/", async ({ body, set }) => {
    const { studentName, studentNisn, gender, birthPlace, birthDate, address, religion, parentName, parentPhone, parentOccupation, schoolOrigin, graduationYear } = body;

    try {
      const year = new Date().getFullYear();
      const count = await prisma.pPDBRegistration.count({ where: { registrationNumber: { contains: String(year) } } });
      const registrationNumber = `PPDB-${year}-${String(count + 1).padStart(4, '0')}`;

      const registration = await prisma.pPDBRegistration.create({
        data: {
          studentName,
          studentNisn: studentNisn || null,
          gender,
          birthPlace: birthPlace || null,
          birthDate: birthDate ? new Date(birthDate) : null,
          address: address || null,
          religion: religion || null,
          parentName: parentName || null,
          parentPhone: parentPhone || null,
          parentOccupation: parentOccupation || null,
          schoolOrigin: schoolOrigin || null,
          graduationYear: graduationYear ? Number(graduationYear) : null,
          status: 'PENDING',
          registrationNumber
        }
      });

      return { success: true, registration };
    } catch (e: any) {
      console.error("PPDB registration error:", e);
      set.status = 500;
      return { error: e.message || "Failed to create registration" };
    }
  }, {
    body: t.Object({
      studentName: t.String(),
      studentNisn: t.Optional(t.String()),
      gender: t.String(),
      birthPlace: t.Optional(t.String()),
      birthDate: t.Optional(t.String()),
      address: t.Optional(t.String()),
      religion: t.Optional(t.String()),
      parentName: t.Optional(t.String()),
      parentPhone: t.Optional(t.String()),
      parentOccupation: t.Optional(t.String()),
      schoolOrigin: t.Optional(t.String()),
      graduationYear: t.Optional(t.String()),
    })
  })

  .put("/:id/status", async ({ params: { id }, body, set, headers }) => {
    const { status, notes } = body;

    try {
      const cookie = headers.cookie;
      if (!cookie) {
        set.status = 401;
        return { error: "Unauthorized" };
      }

      const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie as string }) });
      if (!session?.user || (session.user as any).role !== 'ADMIN') {
        set.status = 403;
        return { error: "Forbidden - Admin only" };
      }

      const existingRegistration = await prisma.pPDBRegistration.findUnique({ where: { id } });
      if (!existingRegistration) {
        set.status = 404;
        return { error: "Registration not found" };
      }

      const registration = await prisma.pPDBRegistration.update({
        where: { id },
        data: {
          status: status as any,
          ...(notes ? { notes } : {})
        }
      });

      // Auto-create Student Account if Accepted
      if (status === 'ACCEPTED' && existingRegistration.status !== 'ACCEPTED') {
        try {
          // Generate simple email based on NISN or Registration Number
          const safeEmail = `${registration.studentNisn || registration.registrationNumber.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.sekolah.sch.id`;

          // Check if user exists
          const existingUser = await prisma.user.findUnique({ where: { email: safeEmail } });

          if (!existingUser) {
            const newUser = await prisma.user.create({
              data: {
                name: registration.studentName,
                email: safeEmail,
                role: 'STUDENT',
                emailVerified: true,
                student: {
                  create: {
                    nisn: registration.studentNisn,
                    fullName: registration.studentName,
                    gender: registration.gender === 'LAKI_LAKI' ? 'MALE' : 'FEMALE',
                    birthPlace: registration.birthPlace,
                    birthDate: registration.birthDate,
                    address: registration.address,
                    religion: registration.religion,
                  }
                }
              }
            });

            // Set default password using auth's email/password provider standard if configured, 
            // but for our simple setup, we'll let them login via a generic password seed or they can reset it.
            // Or better, let's just log it.
            console.log(`Auto-created Student User: ${safeEmail} for PPDB Registration: ${registration.registrationNumber}`);
          }
        } catch (createErr) {
          console.error("Failed to auto-create student account: ", createErr);
          // We'll still return success for the PPDB part even if user creation fails
        }
      }

      return { success: true, registration };
    } catch (e: any) {
      console.error("Update PPDB status error:", e);
      set.status = 500;
      return { error: e.message || "Failed to update status" };
    }
  }, {
    body: t.Object({
      status: t.String(),
      notes: t.Optional(t.String())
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
      if (!session?.user || (session.user as any).role !== 'ADMIN') {
        set.status = 403;
        return { error: "Forbidden - Admin only" };
      }

      await prisma.pPDBRegistration.delete({ where: { id } });
      return { success: true };
    } catch (e: any) {
      set.status = 404;
      return { error: "Registration not found" };
    }
  })

  .get("/stats/summary", async () => {
    const [total, pending, accepted, rejected] = await Promise.all([
      prisma.pPDBRegistration.count(),
      prisma.pPDBRegistration.count({ where: { status: 'PENDING' } }),
      prisma.pPDBRegistration.count({ where: { status: 'ACCEPTED' } }),
      prisma.pPDBRegistration.count({ where: { status: 'REJECTED' } }),
    ]);

    return { total, pending, accepted, rejected };
  });
