import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Fix the remaining APPROVED transport request with null approvedAmount
 */
async function fixRemainingTransport() {
  try {
    console.log('Fixing remaining transport request...');
    
    // Update the specific record
    const result = await prisma.transportRequest.update({
      where: { id: '75adcd26-76e3-4921-8eba-c2738b095ef4' },
      data: { approvedAmount: 7000 },
    });

    console.log(`✅ Updated transport request ${result.id}`);
    console.log(`   - Status: ${result.status}`);
    console.log(`   - Approved Amount: ${result.approvedAmount}`);
    console.log(`   - Purpose: ${result.purpose}`);

  } catch (error) {
    console.error('Error fixing transport request:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

fixRemainingTransport()
  .then(() => {
    console.log('\n✅ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
  });
