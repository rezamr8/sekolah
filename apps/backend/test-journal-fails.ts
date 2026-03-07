import { prisma } from './src/db'
async function main() {
  const schedules = await prisma.classSchedule.findMany({ include: { teacher: true }});
  const subs = await prisma.substituteAssignment.findMany({ include: { absence: true }});
  console.log("SCHEDULES:", schedules.length);
  console.log("SUBS:", JSON.stringify(subs, null, 2));
}
main()
