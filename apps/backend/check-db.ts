import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
async function main() {
  const reqUserEmail = "guru1@sekolah.sch.id" // Wait, I don't know the user's email, let's just dump the counts of schedules by dayOfWeek.
  
  const schedules = await prisma.classSchedule.groupBy({
    by: ['dayOfWeek'],
    _count: { id: true }
  });
  console.log("SCHEDULES BY DAY:", schedules);
  
}
main()
