import { prisma } from './src/db'
async function main() {
  const users = await prisma.user.findMany({
    where: { 
       id: "RXVOAW6IBkH3lKNSch3KWrUYRRRPnqOQ" 
    }
  });
  console.log("User by ID RXV...", users);
  
  const guru1 = await prisma.user.findFirst({
    where: { email: { contains: "guru1" } }
  });
  console.log("User by email guru1:", guru1);
}
main()
