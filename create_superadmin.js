const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = 'superadmin@example.com';
  const password = 'password123';
  
  const hashedPassword = await bcrypt.hash(password, 10);
  
  const user = await prisma.user.upsert({
    where: { email },
    update: {
      password: hashedPassword,
      role: 'superadmin',
      name: 'Super Admin',
    },
    create: {
      name: 'Super Admin',
      email: email,
      mobile: '0000000000',
      password: hashedPassword,
      role: 'superadmin',
      plan: 'Enterprise',
      isActive: true,
    },
  });
  
  console.log('Superadmin created/updated successfully:');
  console.log('Email:', user.email);
  console.log('Password:', password);
  console.log('Role:', user.role);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
