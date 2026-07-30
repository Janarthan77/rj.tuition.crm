/**
 * Migration Script: Convert all 'owner' role users to 'admin'
 * 
 * Run: npx tsx scripts/migrate-owner-to-admin.ts
 */
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🔄 Starting owner → admin migration...\n');

  // Count existing owner users
  const ownerCount = await prisma.user.count({ where: { role: 'owner' } });
  console.log(`Found ${ownerCount} user(s) with role 'owner'`);

  if (ownerCount === 0) {
    console.log('✅ No owner users found. Nothing to migrate.');
    return;
  }

  // List them
  const owners = await prisma.user.findMany({
    where: { role: 'owner' },
    select: { id: true, name: true, email: true, role: true }
  });

  console.log('\nUsers to migrate:');
  owners.forEach((u: any) => {
    console.log(`  - ${u.name} (${u.email}) [${u.id}]`);
  });

  // Update all owner → admin
  const result = await prisma.user.updateMany({
    where: { role: 'owner' },
    data: { role: 'admin' }
  });

  console.log(`\n✅ Successfully migrated ${result.count} user(s) from 'owner' to 'admin'`);

  // Verify
  const remainingOwners = await prisma.user.count({ where: { role: 'owner' } });
  const adminCount = await prisma.user.count({ where: { role: 'admin' } });
  console.log(`\nVerification:`);
  console.log(`  - Remaining 'owner' users: ${remainingOwners}`);
  console.log(`  - Total 'admin' users: ${adminCount}`);
}

main()
  .catch((e: any) => {
    console.error('❌ Migration failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
