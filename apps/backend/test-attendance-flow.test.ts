import { describe, expect, test, beforeAll, afterAll } from "bun:test";
import { prisma } from "./src/db";
import { Role, Gender, SemesterType, CurriculumType, AttendanceStatus } from "@prisma/client";

// Test Data Container
let academicYearId: string;
let classRoomId: string;
let studentId1: string;
let studentId2: string;
let teacherId: string;

describe("Attendance Flow E2E Test", () => {

    beforeAll(async () => {
        console.log("⚡ Preparing Attendance Test Data...");

        // 1. Create Teacher
        const teacherUser = await prisma.user.create({
            data: {
                name: "Guru Absen",
                email: `guru.absen.${Date.now()}@sekolah.sch.id`,
                role: Role.TEACHER,
                teacher: {
                    create: {
                        fullName: "Guru Absen S.Pd",
                        gender: Gender.FEMALE,
                        nip: `NIP${Date.now()}`
                    }
                }
            },
            include: { teacher: true }
        });
        teacherId = teacherUser.teacher!.id;

        // 2. Create Students
        const s1 = await prisma.user.create({
            data: {
                name: "Siswa Satu",
                email: `s1.${Date.now()}@sekolah.sch.id`,
                role: Role.STUDENT,
                student: {
                    create: { fullName: "Siswa Satu", gender: Gender.MALE, nisn: `NISN1${Date.now()}` }
                }
            },
            include: { student: true }
        });
        studentId1 = s1.student!.id;

        const s2 = await prisma.user.create({
            data: {
                name: "Siswa Dua",
                email: `s2.${Date.now()}@sekolah.sch.id`,
                role: Role.STUDENT,
                student: {
                    create: { fullName: "Siswa Dua", gender: Gender.FEMALE, nisn: `NISN2${Date.now()}` }
                }
            },
            include: { student: true }
        });
        studentId2 = s2.student!.id;

        // 3. Create Academic Year
        const ay = await prisma.academicYear.create({
            data: {
                name: "2025/2026 Genap",
                semester: SemesterType.EVEN,
                isActive: true,
                startDate: new Date(),
                endDate: new Date()
            }
        });
        academicYearId = ay.id;

        // 4. Create Class & Enroll
        const cls = await prisma.classRoom.create({
            data: {
                name: "XI-IPA-Absen",
                level: 11,
                academicYearId: ay.id,
                teacherId: teacherId
            }
        });
        classRoomId = cls.id;

        await prisma.studentClass.createMany({
            data: [
                { studentId: studentId1, classId: classRoomId, status: "ACTIVE" },
                { studentId: studentId2, classId: classRoomId, status: "ACTIVE" }
            ]
        });
    });

    afterAll(async () => {
        // Cleanup optional
    });

    // 1. BULK ATTENDANCE
    test("Step 1: Bulk Create Attendance", async () => {
        const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

        const response = await fetch("http://localhost:3000/attendances/bulk", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-test-bypass": "true",
                "x-test-user-id": teacherId,
                "x-test-user-role": "TEACHER"
            },
            body: JSON.stringify({
                classId: classRoomId,
                date: today,
                records: [
                    { studentId: studentId1, status: "PRESENT", notes: "Rajin" },
                    { studentId: studentId2, status: "SICK", notes: "Demam" }
                ]
            })
        });

        const data = await response.json();
        if (response.status !== 200) console.log("Error Bulk:", data);

        expect(response.status).toBe(200);
        expect(data.success).toBe(true);
        expect(data.count).toBe(2);
        console.log("✅ Bulk Attendance Recorded");
    });

    // 2. VERIFY DATA
    test("Step 2: Verify Attendance Data", async () => {
        const today = new Date().toISOString().split('T')[0];

        const response = await fetch(`http://localhost:3000/attendances?classId=${classRoomId}&date=${today}`, {
            headers: { "x-test-bypass": "true" }
        });
        const result = await response.json();

        expect(response.status).toBe(200);
        expect(result.data.length).toBe(2);

        const s1Record = result.data.find((r: any) => r.studentId === studentId1);
        expect(s1Record.status).toBe("PRESENT");

        const s2Record = result.data.find((r: any) => r.studentId === studentId2);
        expect(s2Record.status).toBe("SICK");

        console.log("✅ Attendance Data Verified");
    });

    // 3. GET SUMMARY
    test("Step 3: Get Student Summary", async () => {
        const response = await fetch(`http://localhost:3000/attendances/summary/${studentId1}`, {
            headers: { "x-test-bypass": "true" }
        });
        const data = await response.json();

        expect(response.status).toBe(200);
        expect(data.studentId).toBe(studentId1);
        expect(data.summary.PRESENT).toBe(1);
        expect(data.attendancePercentage).toBe("100.0%");

        console.log("✅ Student Summary Verified");
    });

    // 4. UPDATE ATTENDANCE (Change SICK to PRESENT)
    test("Step 4: Update Attendance", async () => {
        const today = new Date().toISOString().split('T')[0];

        // Resend bulk with updated status for student 2
        const response = await fetch("http://localhost:3000/attendances/bulk", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-test-bypass": "true",
                "x-test-user-id": teacherId,
                "x-test-user-role": "TEACHER"
            },
            body: JSON.stringify({
                classId: classRoomId,
                date: today,
                records: [
                    { studentId: studentId2, status: "PRESENT", notes: "Sembuh" }
                ]
            })
        });

        expect(response.status).toBe(200);

        // Verify update
        const check = await prisma.attendance.findUnique({
            where: {
                studentId_date: {
                    studentId: studentId2,
                    date: new Date(today)
                }
            }
        });
        expect(check?.status).toBe("PRESENT");
        console.log("✅ Attendance Update Verified");
    });

});
