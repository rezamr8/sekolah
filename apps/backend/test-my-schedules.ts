import { prisma } from './src/db'

async function main() {
    const teacherProfile = await prisma.teacherProfile.findFirst({
        where: { fullName: { contains: "Aminah" } },
    });
    
    console.log("Teacher Profile:", teacherProfile);
    
    const dayOfWeek = "FRIDAY";
    const date = "2026-02-27";
    
    // Simulate what the API does
    const activeYear = await prisma.academicYear.findFirst({ where: { isActive: true } });
    
    const where: any = {
        academicYearId: activeYear?.id,
        dayOfWeek: dayOfWeek,
    };
    
    const targetDate = new Date(date + "T12:00:00");
    const startOfDay = new Date(new Date(targetDate).setUTCHours(0, 0, 0, 0));
    const endOfDay = new Date(new Date(targetDate).setUTCHours(23, 59, 59, 999));

    if (teacherProfile) {
        where.OR = [
            { teacherId: teacherProfile.id },
            {
                substituteAssignments: {
                    some: {
                        substituteTeacherId: teacherProfile.id,
                        absence: { date: { gte: startOfDay, lte: endOfDay } }
                    }
                }
            }
        ];
    }
    
    console.log("WHERE Query:", JSON.stringify(where, null, 2));

    const schedules = await prisma.classSchedule.findMany({
        where,
        include: {
            subject: { select: { id: true, name: true, code: true } },
            class: { select: { id: true, name: true, level: true } },
            academicYear: { select: { id: true, name: true, isActive: true } },
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }]
    });

    console.log("Resulting Schedules:", schedules.length);
}
main()
