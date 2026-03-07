import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
async function main() {
  try {
    await prisma.teachingJournal.create({
      data: {
        scheduleId: "33d9e157-490e-41bb-bca5-c930f586d834",
        teacherId: "1d10a505-f08e-49bb-aaec-5879e2bf68c2",
        topic: "Testing directly",
        date: new Date()
      }
    })
    console.log("Success")
  } catch (e: any) {
    console.error(e.message)
  }
}
main()
