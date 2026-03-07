import { prisma } from './src/db'
async function main() {
  const teacher = await prisma.teacherProfile.findFirst({
    where: { fullName: { contains: "Aminah" } },
    include: { schedules: true }
  });
  console.log("Teacher:", teacher?.fullName);
  console.log("Schedules:", JSON.stringify(teacher?.schedules, null, 2));
}
main()
