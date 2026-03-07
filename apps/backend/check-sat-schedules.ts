import { prisma } from './src/db'

async function main() {
    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    console.log("Active Year ID:", activeYear?.id);
    
    const satSchedules = await prisma.classSchedule.findMany({
        where: { dayOfWeek: "SATURDAY" },
        include: { teacher: { select: { fullName: true } } }
    });
    console.log("All SATURDAY schedules:");
    satSchedules.forEach(s => {
        console.log(`- ID: ${s.id}, Teacher: ${s.teacher?.fullName}, Year: ${s.academicYearId}`);
    });
    
    // Also check substitutes for Saturday
    const todayDate = new Date("2026-02-28T00:00:00.000Z");
    const subs = await prisma.substituteAssignment.findMany({
        where: { absence: { date: todayDate } },
        include: { absence: true }
    });
    console.log("Substitute for today:", JSON.stringify(subs, null, 2));
}
main()
