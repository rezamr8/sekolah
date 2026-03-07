import { prisma } from './src/db';

async function main() {
    const teacherId = "566baba6-f1ad-4d89-a083-671a0035fc22"; // Siti Aminah
    const otherTeacherId = "c6d925cd-dc28-4899-85c6-0c7767bcf304"; // Ahmad Dahlan
    const todayDate = new Date("2026-02-28T00:00:00.000Z"); // Saturday

    // Clean up any existing absences for Ahmad today to prevent conflicts
    await prisma.substituteAssignment.deleteMany({
        where: { absence: { teacherId: otherTeacherId, date: todayDate } }
    });
    await prisma.teacherAbsence.deleteMany({
        where: { teacherId: otherTeacherId, date: todayDate }
    });

    // Move one of Siti's schedules to SATURDAY
    const sitiSchedules = await prisma.classSchedule.findMany({
        where: { teacherId: teacherId },
        take: 1
    });
    if (sitiSchedules.length > 0) {
        await prisma.classSchedule.update({
            where: { id: sitiSchedules[0].id },
            data: { dayOfWeek: "SATURDAY", startTime: "08:00", endTime: "09:30" }
        });
        console.log("Updated Siti's schedule to SATURDAY");
    }

    // Move one of Ahmad's schedules to SATURDAY
    let ahmadSchedules = await prisma.classSchedule.findMany({
        where: { teacherId: otherTeacherId },
        take: 1
    });
    if (ahmadSchedules.length > 0) {
        await prisma.classSchedule.update({
            where: { id: ahmadSchedules[0].id },
            data: { dayOfWeek: "SATURDAY", startTime: "10:00", endTime: "11:30" }
        });

        // Create Absence for Ahmad for today (Saturday Feb 28 2026)
        const absence = await prisma.teacherAbsence.create({
            data: {
                teacherId: otherTeacherId,
                date: todayDate,
                status: "SICK",
                notes: "Testing Inval Saturday"
            }
        });

        // Create Substitute Assignment for Siti
        await prisma.substituteAssignment.create({
            data: {
                absenceId: absence.id,
                scheduleId: ahmadSchedules[0].id,
                substituteTeacherId: teacherId
            }
        });
        console.log("Created Substitute Assignment for Siti on SATURDAY");
    }
}
main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
