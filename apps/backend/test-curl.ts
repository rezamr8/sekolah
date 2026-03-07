import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()
async function main() {
  const session = await prisma.session.findFirst({
     where: { userId: "RXVOAW6IBkH3lKNSch3KWrUYRRRPnqOQ" }
  })
  
  if (session) {
     console.log("Found session Token:", session.token)
  } else {
     console.log("No session found for Siti Aminah")
  }
}
main()
