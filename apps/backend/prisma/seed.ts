import { Role, Gender, CurriculumType, SemesterType, EmploymentStatus } from "@prisma/client";
import { prisma } from "../src/db";
import { auth } from "../src/auth";

async function main() {
  console.log("🌱 Seeding database...");

  // 1. School Profile
  console.log("Creating School Profile...");
  const school = await prisma.schoolProfile.upsert({
    where: { id: "school-id-1" },
    update: {},
    create: {
      id: "school-id-1",
      name: "SMA Negeri 1 Digital",
      npsn: "12345678",
      address: "Jl. Pendidikan No. 1, Jakarta Selatan",
      email: "info@sman1digital.sch.id",
      website: "https://sman1digital.sch.id",
      headmasterName: "Dr. Budi Santoso, M.Pd",
      headmasterNip: "197001011995011001"
    }
  });

  // 2. Academic Year
  console.log("Creating Academic Year...");
  const academicYear = await prisma.academicYear.upsert({
    where: { id: "ay-2024-odd" },
    update: {},
    create: {
      id: "ay-2024-odd",
      name: "2024/2025",
      semester: SemesterType.ODD,
      isActive: true,
      startDate: new Date("2024-07-15"),
      endDate: new Date("2024-12-20")
    }
  });

  // 3. Users via Better Auth API

  const createUser = async (email: string, name: string, role: string) => {
      try {
          // Cleanup existing user to ensure credential creation
          const existingUser = await prisma.user.findUnique({ where: { email } });
          if (existingUser) {
              console.log(`Cleaning up existing user: ${email}`);
              // Delete user (cascade will remove profile, but let's be safe)
              await prisma.user.delete({ where: { email } });
          }

          console.log(`Creating user: ${email}`);
          await auth.api.signUpEmail({
              body: {
                  email,
                  password: "password123",
                  name,
              }
          });
          
          // Update role manually after creation
          await prisma.user.update({
              where: { email },
              data: { role, emailVerified: true }
          });
          
          return await prisma.user.findUniqueOrThrow({ where: { email } });
      } catch (e) {
          console.error(`Failed to create user ${email}:`, e);
          throw e;
      }
  };

  // -- ADMIN
  console.log("Creating Admin...");
  await createUser("admin@sekolah.sch.id", "Super Admin", "ADMIN");

  // -- TEACHER 1 (Wali Kelas X-A)
  console.log("Creating Teacher 1...");
  const teacher1User = await createUser("guru1@sekolah.sch.id", "Siti Aminah, S.Pd", "TEACHER");
  
  const teacher1 = await prisma.teacherProfile.upsert({
    where: { userId: teacher1User.id },
    update: {},
    create: {
      userId: teacher1User.id,
      fullName: "Siti Aminah, S.Pd",
      nip: "198501012010012001",
      nuptk: "1234567890123456",
      gender: Gender.FEMALE,
      employmentStatus: EmploymentStatus.PNS,
      lastEducation: "S1 Pendidikan Matematika",
      certification: true
    }
  });

  // -- TEACHER 2 (Guru Mapel)
  console.log("Creating Teacher 2...");
  const teacher2User = await createUser("guru2@sekolah.sch.id", "Ahmad Dahlan, M.Si", "TEACHER");

  await prisma.teacherProfile.upsert({
    where: { userId: teacher2User.id },
    update: {},
    create: {
      userId: teacher2User.id,
      fullName: "Ahmad Dahlan, M.Si",
      nip: "198005052005011002",
      gender: Gender.MALE,
      employmentStatus: EmploymentStatus.PPPK,
      lastEducation: "S2 Fisika",
      certification: true
    }
  });


  // -- STUDENT 1
  console.log("Creating Student 1...");
  const student1User = await createUser("siswa1@sekolah.sch.id", "Rizky Ramadhan", "STUDENT");

  const student1 = await prisma.studentProfile.upsert({
    where: { userId: student1User.id },
    update: {},
    create: {
      userId: student1User.id,
      fullName: "Rizky Ramadhan",
      nisn: "0051234567",
      nis: "24001",
      gender: Gender.MALE,
      birthDate: new Date("2008-05-12"),
      address: "Jl. Mawar No. 10"
    }
  });

  // 4. Classes (Rombel)
  console.log("Creating Classes...");
  const classXA = await prisma.classRoom.upsert({
    where: { id: "class-x-a" },
    update: {},
    create: {
      id: "class-x-a",
      name: "X-A (Merdeka)",
      level: 10,
      curriculum: CurriculumType.MERDEKA,
      academicYearId: academicYear.id,
      teacherId: teacher1.id
    }
  });

  // 5. Enroll Student to Class
  console.log("Enrolling Students...");
  await prisma.studentClass.upsert({
    where: {
      studentId_classId: {
        studentId: student1.id,
        classId: classXA.id
      }
    },
    update: {},
    create: {
      studentId: student1.id,
      classId: classXA.id,
      status: "ACTIVE"
    }
  });

  // 6. Subjects
  console.log("Creating Subjects...");
  const mathSubject = await prisma.subject.upsert({
    where: { code: "MAT-X" },
    update: {},
    create: {
      code: "MAT-X",
      name: "Matematika Fase E",
      type: "UMUM"
    }
  });

  // 7. Schedule
  console.log("Creating Schedule...");
  await prisma.classSchedule.create({
    data: {
      dayOfWeek: "MONDAY",
      startTime: "07:00",
      endTime: "08:30",
      subjectId: mathSubject.id,
      classId: classXA.id,
      teacherId: teacher1.id, // Guru Matematika
      academicYearId: academicYear.id
    }
  });

  console.log("✅ Seeding completed!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
