import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { prisma } from "./src/db";
import { Role, Gender, SemesterType, CurriculumType } from "@prisma/client";

// Test Data Container
let academicYearId: string;
let classRoomId: string;
let studentId: string;
let teacherId: string;
let subjectId: string;
let scheduleId: string;

describe("Academic Flow E2E Test", () => {
    
    // 0. PREPARE DATA (User, Teacher, Student, Subject)
    beforeAll(async () => {
        console.log("⚡ Preparing Test Data...");

        // Create Teacher User & Profile
        const teacherUser = await prisma.user.create({
            data: {
                name: "Guru Test",
                email: `guru.test.${Date.now()}@sekolah.sch.id`,
                role: Role.TEACHER,
                teacher: {
                    create: {
                        fullName: "Guru Test S.Pd",
                        gender: Gender.MALE,
                        nip: `TEST${Date.now()}`
                    }
                }
            },
            include: { teacher: true }
        });
        teacherId = teacherUser.teacher!.id;

        // Create Student User & Profile
        const studentUser = await prisma.user.create({
            data: {
                name: "Siswa Test",
                email: `siswa.test.${Date.now()}@sekolah.sch.id`,
                role: Role.STUDENT,
                student: {
                    create: {
                        fullName: "Siswa Test Junior",
                        gender: Gender.MALE,
                        nisn: `NISN${Date.now()}`
                    }
                }
            },
            include: { student: true }
        });
        studentId = studentUser.student!.id;

        // Create Subject
        const subject = await prisma.subject.create({
            data: {
                code: `SUB${Date.now()}`,
                name: "Matematika Test",
                type: "UMUM"
            }
        });
        subjectId = subject.id;
    });

    afterAll(async () => {
        console.log("🧹 Cleaning up...");
        // Cleanup can be added here if needed, but for dev db it's optional
    });

    // 1. CREATE ACADEMIC YEAR
    test("Step 1: Create & Activate Academic Year", async () => {
        const response = await fetch("http://localhost:3000/academic-years", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "2025/2026",
                semester: "ODD",
                startDate: "2025-07-15",
                endDate: "2025-12-20",
                isActive: true
            })
        });

        expect(response.status).toBe(200);
        const data = await response.json();
        expect(data.isActive).toBe(true);
        academicYearId = data.id;
        console.log("✅ Academic Year Created:", academicYearId);
    });

    // 2. CREATE CLASS
    test("Step 2: Create Class Room (X-Test)", async () => {
        const response = await fetch("http://localhost:3000/class-rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                name: "X-Test",
                level: 10,
                curriculum: "MERDEKA",
                academicYearId: academicYearId,
                teacherId: teacherId // Wali Kelas
            })
        });

        expect(response.status).toBe(200);
        const data = await response.json();
        expect(data.name).toBe("X-Test");
        classRoomId = data.id;
        console.log("✅ Class Created:", classRoomId);
    });

    // 3. ENROLL STUDENT
    test("Step 3: Enroll Student to Class", async () => {
        const response = await fetch(`http://localhost:3000/class-rooms/${classRoomId}/enroll`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                studentIds: [studentId]
            })
        });

        const data = await response.json();
        expect(response.status).toBe(200);
        expect(data.success).toBe(true);
        expect(data.enrolled).toBe(1);
        console.log("✅ Student Enrolled");
    });

    // 4. VERIFY ENROLLMENT (Check Database)
    test("Step 4: Verify Student is in Class (DB Check)", async () => {
        const enrollment = await prisma.studentClass.findUnique({
            where: {
                studentId_classId: {
                    studentId,
                    classId: classRoomId
                }
            }
        });
        expect(enrollment).not.toBeNull();
        expect(enrollment?.status).toBe("ACTIVE");
    });

    // 5. CREATE SCHEDULE
    test("Step 5: Create Schedule", async () => {
        const response = await fetch("http://localhost:3000/schedules", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                dayOfWeek: "MONDAY",
                startTime: "08:00",
                endTime: "09:30",
                subjectId: subjectId,
                classId: classRoomId,
                teacherId: teacherId,
                academicYearId: academicYearId
            })
        });

        expect(response.status).toBe(200);
        const data = await response.json();
        scheduleId = data.id;
        console.log("✅ Schedule Created:", scheduleId);
    });

    // 6. CREATE JOURNAL
    test("Step 6: Create Teaching Journal", async () => {
        const response = await fetch("http://localhost:3000/journals", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                scheduleId: scheduleId,
                topic: "Aljabar Linear",
                notes: "Siswa sangat antusias",
                evidence: "https://example.com/foto-kegiatan.jpg"
            })
        });

        const data = await response.json();
        if (response.status !== 200) console.log("Error Journal:", data);
        
        expect(response.status).toBe(200);
        expect(data.topic).toBe("Aljabar Linear");
        console.log("✅ Journal Created:", data.id);
    });

});
