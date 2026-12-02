import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Fix APPROVED transport requests that have null approvedAmount
 * by setting approvedAmount = suggestedAmount
 */
async function fixTransportApprovedAmounts() {
  try {
    console.log('Connecting to database...');
    
    // Find all APPROVED requests with null approvedAmount
    const requestsToFix = await prisma.transportRequest.findMany({
      where: {
        status: 'APPROVED',
      },
      select: {
        id: true,
        approvedAmount: true,
        suggestedAmount: true,
        estimatedCost: true,
      },
    });

    console.log(`Found ${requestsToFix.length} APPROVED transport requests`);

    const needsFixing = requestsToFix.filter(
      (req) => req.approvedAmount === null || Number(req.approvedAmount) === 0
    );

    console.log(`${needsFixing.length} requests have null or zero approvedAmount`);

    if (needsFixing.length === 0) {
      console.log('No records to fix. Exiting.');
      return;
    }

    // Show what will be updated
    console.log('\nRecords that will be updated:');
    needsFixing.forEach((req) => {
      console.log(
        `  ID: ${req.id} | Current: ${req.approvedAmount} | Will set to: ${req.suggestedAmount || req.estimatedCost || 0}`
      );
    });

    // Ask for confirmation
    const readline = require('readline').createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const answer = await new Promise<string>((resolve) => {
      readline.question('\nProceed with update? (yes/no): ', resolve);
    });
    readline.close();

    if (answer.toLowerCase() !== 'yes') {
      console.log('Update cancelled');
      return;
    }

    // Update the records
    let updated = 0;
    for (const request of needsFixing) {
      const amountToSet = request.suggestedAmount || request.estimatedCost || 0;
      const amountNumber = Number(amountToSet);
      
      if (amountNumber > 0) {
        await prisma.transportRequest.update({
          where: { id: request.id },
          data: { approvedAmount: amountToSet },
        });
        updated++;
        console.log(`✓ Updated request ${request.id}: approvedAmount set to ${amountNumber}`);
      } else {
        console.log(`⚠ Skipped request ${request.id}: no valid amount to set`);
      }
    }

    console.log(`\n✅ Successfully updated ${updated} transport requests`);
    console.log('These requests can now be included in bulk payments');

  } catch (error) {
    console.error('Error fixing transport requests:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
    console.log('Database connection closed');
  }
}

// Run the script
fixTransportApprovedAmounts()
  .then(() => {
    console.log('\nScript completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\nScript failed:', error);
    process.exit(1);
  });
