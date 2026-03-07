import { prisma } from './src/db'

async function main() {
    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    if (!activeYear) return;

    await prisma.classSchedule.updateMany({
        where: { dayOfWeek: "SATURDAY" },
        data: { academicYearId: activeYear.id }
    });
    console.log("Updated SATURDAY schedules to active academic year:", activeYear.id);
}
main()
