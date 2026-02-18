import { Elysia, t } from "elysia";
import { prisma } from "../db";
import { auth } from "../auth";

export const userRoutes = new Elysia({ prefix: "/users" })
  .get("/ping", () => "PONG")
  
  .get("/", async ({ query }) => {
    const { q, role, page = "1", limit = "10" } = query;
    const skip = (Number(page) - 1) * Number(limit);
    
    const where: any = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } }
      ];
    }
    if (role && role !== 'ALL') where.role = role;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: { id: true, name: true, email: true, role: true, createdAt: true, updatedAt: true },
        skip,
        take: Number(limit),
        orderBy: { createdAt: 'desc' }
      }),
      prisma.user.count({ where })
    ]);

    return {
      data: users,
      meta: { total, page: Number(page), limit: Number(limit), totalPages: Math.ceil(total / Number(limit)) }
    };
  })

  .get("/stats", async () => {
    const stats = await prisma.user.groupBy({
        by: ['role'],
        _count: { role: true }
    });
    return stats.map(s => ({
        role: s.role || 'UNKNOWN',
        count: s._count.role
    }));
  })

  // Create user with profile (and optional parent for STUDENT)
  .post("/", async ({ body, set }) => {
    const { name, email, password, role, profile, parent } = body;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
        set.status = 400;
        return { error: "Email sudah terdaftar" };
    }

    try {
        // 1. Create user via Better Auth
        const newUser = await auth.api.signUpEmail({
            body: { email, password, name },
            headers: new Headers({ "content-type": "application/json" }) 
        });
        if (!newUser) {
            set.status = 500;
            return { error: "Gagal membuat user" };
        }

        const userId = newUser.user.id;

        // 2. Update role
        await prisma.user.update({
            where: { id: userId },
            data: { role }
        });

        // 3. Create profile based on role
        let createdProfile: any = null;

        if (role === 'STUDENT' && profile) {
            createdProfile = await prisma.studentProfile.create({
                data: {
                    userId,
                    fullName: profile.fullName,
                    nisn: profile.nisn || null,
                    gender: profile.gender,
                    birthPlace: profile.birthPlace || null,
                    birthDate: profile.birthDate ? new Date(profile.birthDate) : null,
                    address: profile.address || null,
                    religion: profile.religion || null,
                }
            });

            // 4. Handle parent for STUDENT
            if (parent) {
                let parentProfileId: string;

                if (parent.mode === 'existing' && parent.existingParentId) {
                    // Link existing parent
                    parentProfileId = parent.existingParentId;
                } else if (parent.mode === 'create' && parent.newParent) {
                    const np = parent.newParent;

                    // Check if parent email already exists
                    const existingParent = await prisma.user.findUnique({ where: { email: np.email } });
                    if (existingParent) {
                        set.status = 400;
                        return { error: `Email orang tua "${np.email}" sudah terdaftar` };
                    }

                    // Create parent user via Better Auth
                    const parentUser = await auth.api.signUpEmail({
                        body: { email: np.email, password: np.password, name: np.name },
                        headers: new Headers({ "content-type": "application/json" })
                    });
                    if (!parentUser) {
                        set.status = 500;
                        return { error: "Gagal membuat user orang tua" };
                    }

                    // Set role to PARENT
                    await prisma.user.update({
                        where: { id: parentUser.user.id },
                        data: { role: 'PARENT' }
                    });

                    // Create parent profile
                    const parentProfile = await prisma.parentProfile.create({
                        data: {
                            userId: parentUser.user.id,
                            fullName: np.fullName,
                            gender: np.gender,
                            phone: np.phone,
                            occupation: np.occupation || null,
                            address: np.address || null,
                        }
                    });
                    parentProfileId = parentProfile.id;
                } else {
                    set.status = 400;
                    return { error: "Data orang tua wajib diisi untuk siswa" };
                }

                // Link parent to student
                await prisma.studentParent.create({
                    data: {
                        studentId: createdProfile.id,
                        parentId: parentProfileId,
                        relationship: parent.relationship || "WALI"
                    }
                });
            }
        } else if (role === 'TEACHER' && profile) {
            createdProfile = await prisma.teacherProfile.create({
                data: {
                    userId,
                    fullName: profile.fullName,
                    gender: profile.gender,
                    nip: profile.nip || null,
                    phone: profile.phone || null,
                }
            });
        } else if (role === 'PARENT' && profile) {
            createdProfile = await prisma.parentProfile.create({
                data: {
                    userId,
                    fullName: profile.fullName,
                    gender: profile.gender,
                    phone: profile.phone || null,
                    occupation: profile.occupation || null,
                    address: profile.address || null,
                }
            });
        } else if (role === 'STAFF' && profile) {
            createdProfile = await prisma.staffProfile.create({
                data: {
                    userId,
                    fullName: profile.fullName,
                    gender: profile.gender,
                    phone: profile.phone || null,
                }
            });
        }
        // ADMIN: no profile model needed

        const user = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true, createdAt: true } });
        return { success: true, user, profile: createdProfile };
    } catch (e: any) {
        console.error("Create user error:", e);
        set.status = 500;
        return { error: e.message || "Internal Server Error" };
    }
  }, {
    body: t.Object({
        name: t.String(),
        email: t.String(),
        password: t.String(),
        role: t.String(),
        profile: t.Optional(t.Any()),
        parent: t.Optional(t.Any()),
    })
  })

  .put("/:id", async ({ params: { id }, body, set }) => {
      const { name, role } = body;
      try {
          const user = await prisma.user.update({
              where: { id },
              data: { 
                ...(name ? { name } : {}),
                ...(role ? { role } : {})
              }
          });
          return { success: true, user };
      } catch (e) {
          set.status = 404;
          return { error: "User not found" };
      }
  }, {
      body: t.Object({
          name: t.Optional(t.String()),
          role: t.Optional(t.String())
      })
  })

  .delete("/:id", async ({ params: { id }, set }) => {
      try {
          await prisma.user.delete({ where: { id } });
          return { success: true };
      } catch (e) {
          set.status = 404;
          return { error: "User not found" };
      }
  });
