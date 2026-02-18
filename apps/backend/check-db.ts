import { prisma } from "./src/db";

async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true }
  });
  console.log("Total Users:", users.length);
  console.table(users);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
