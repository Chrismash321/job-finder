const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

const DEMO_CV = `Thabo Molefe — Accounting / Finance graduate (BCom Accounting)
Education:
- BCom Accounting, University of the Western Cape (completed)
- Matric with Accounting, Mathematics, and Business Studies
Experience & projects:
- Bookkeeping assistant (part-time): processed invoices, reconciled bank statements, captured journals in Sage/Pastel
- Student finance society: prepared monthly cash-flow summaries and expense trackers for campus events
- Completed SARS eFiling basics and VAT return practice exercises
Skills: financial accounting, management accounting basics, Excel (VLOOKUP, pivot tables), Sage Pastel, bank reconciliations, creditors/debtors, trial balance, IFRS awareness, attention to detail, deadlines
Looking for: junior accountant, accounts payable/receivable, bookkeeper, finance intern, or graduate accounting roles in South Africa`;

async function main() {
  const email = "demo@stride.app";
  const password = "demo1234";
  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      name: "Thabo Molefe",
      passwordHash,
      profileCv: DEMO_CV,
    },
    create: {
      name: "Thabo Molefe",
      email,
      passwordHash,
      profileCv: DEMO_CV,
    },
  });

  console.log("Demo user ready:");
  console.log(`  Email:    ${email}`);
  console.log(`  Password: ${password}`);
  console.log(`  Name:     ${user.name}`);
  console.log(`  CV chars: ${user.profileCv.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
