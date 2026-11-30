# VCLOP Automatic Disbursement System

## **What Payments Does This Work For?**

This is a **GENERIC disbursement system** that handles ALL outgoing bank transfers from VCLOP to any recipient using Paystack Transfer API.

### **Supported Entity Types:**

The system can disburse money for:

1. **LOAN** - Customer loan disbursements (automatically triggered on loan approval)
2. **TRANSPORT** - Transport reimbursements to employees
3. **EXPENSE** - Expense reimbursements
4. **STAFF_LOAN** - Staff loan disbursements to employees
5. **SALARY** - Salary payments to employees
6. **BONUS** - Bonus payments to employees
7. **OTHER** - Any other type of payment

### **Supported Recipient Types:**

Can send money to:

1. **CUSTOMER** - Your loan customers
2. **EMPLOYEE** - Your staff members
3. **VENDOR** - External vendors/suppliers
4. **OTHER** - Any other recipient type

---

## **How It Works - Complete Flow**

### **Step 1: Bank Details Storage**

Before any disbursement can happen, recipients must have bank details stored:

#### **For Customers (LOAN disbursements):**
- Bank details stored in `users` table (customers are users):
  - `bankAccountNumber`
  - `bankCode` (bank's Paystack code)
  - `bankName`

#### **For Employees (TRANSPORT, EXPENSE, STAFF_LOAN, SALARY, BONUS):**
- Bank details also stored in `users` table:
  - `bankAccountNumber`
  - `bankCode`
  - `bankName`

#### **For Transport Requests (TRANSPORT):**
- Bank details can be stored directly on `transport_requests` table:
  - `driverAccountNumber`
  - `driverBankCode`
  - `driverBankName`

---

### **Step 2: Disbursement Initiation**

#### **Example 1: Automatic Loan Disbursement**

```typescript
// In loan-applications.service.ts when loan is approved/disbursed
await this.disbursementService.initiateDisbursement({
  entityType: 'LOAN',
  entityId: loanId,
  recipientType: 'CUSTOMER',
  recipientId: customerId,
  amount: loanAmount,
  purpose: 'Loan disbursement',
  initiatedById: currentUserId,
});
```

**What happens:**
1. ✅ Creates a record in `disbursement_transactions` table with status `PENDING`
2. ✅ Links to the loan via `loan_applications.disbursementTransactionId`
3. ✅ Immediately attempts to process the disbursement
4. ✅ Updates `loan_applications.disbursementStatus` to track progress

#### **Example 2: Transport Reimbursement**

```typescript
// When admin approves transport request
await this.disbursementService.initiateDisbursement({
  entityType: 'TRANSPORT',
  entityId: transportRequestId,
  recipientType: 'EMPLOYEE',
  recipientId: employeeId,
  amount: transportCost,
  purpose: 'Transport reimbursement',
});
```

#### **Example 3: Staff Loan**

```typescript
// When HR approves staff loan
await this.disbursementService.initiateDisbursement({
  entityType: 'STAFF_LOAN',
  entityId: staffLoanId,
  recipientType: 'EMPLOYEE',
  recipientId: employeeId,
  amount: loanAmount,
  purpose: 'Staff loan disbursement',
});
```

---

### **Step 3: Processing the Disbursement**

The `processDisbursement()` method handles the actual Paystack interaction:

#### **3.1: Idempotency Check**
```typescript
// CRITICAL: Prevent duplicate payments
if (transaction.paystackTransferCode && transaction.paystackReference) {
  // Already sent to Paystack! Just check status
  const transfer = await paystackService.getTransferStatus(reference);
  // Update status and return - NO new payment initiated
  return updatedTransaction;
}
```

#### **3.2: Get/Create Paystack Recipient**
```typescript
// Check if recipient already has a Paystack recipient code
const recipientCode = await getOrCreatePaystackRecipient(
  recipientType: 'CUSTOMER',
  recipientId: 'customer-uuid',
  bankDetails: {
    accountNumber: '0123456789',
    accountName: 'John Doe',
    bankCode: '058', // GTBank
    bankName: 'Guaranty Trust Bank'
  }
);
```

**What happens:**
- Checks `paystack_transfer_recipients` table for existing recipient
- If found: Reuses existing `recipientCode`
- If not found: Calls Paystack API to create new recipient and stores it

**Why?** Paystack requires a "recipient" to be created before you can transfer to them.

#### **3.3: Generate Idempotent Reference**
```typescript
// Use disbursement ID as reference for idempotency
const reference = `VCLOP_DISB_${disbursementId.replace(/-/g, '').substring(0, 20)}`;
// Example: VCLOP_DISB_a1b2c3d4e5f6g7h8i9j0
```

**Why idempotent?**
- Same disbursement ID = Same reference ALWAYS
- If you retry, it generates the SAME reference
- Paystack rejects duplicate references = NO double payment!

#### **3.4: Initiate Paystack Transfer**
```typescript
const transfer = await paystackService.initiateTransfer({
  source: 'balance',
  amount: paystackService.nairaToKobo(50000), // ₦50,000 -> 5,000,000 kobo
  recipient: recipientCode, // 'RCP_xxx...'
  reason: 'Loan disbursement',
  reference: 'VCLOP_DISB_a1b2c3d4...'
});
```

**What Paystack returns:**
```json
{
  "transfer_code": "TRF_xxx...",
  "reference": "VCLOP_DISB_a1b2c3d4...",
  "status": "pending",
  "amount": 5000000,
  "currency": "NGN",
  "recipient": "RCP_xxx...",
  "created_at": "2024-11-27T10:30:00.000Z"
}
```

#### **3.5: Update Database**
```typescript
await prisma.disbursementTransaction.update({
  where: { id: disbursementId },
  data: {
    paystackTransferCode: transfer.transfer_code,
    paystackRecipientCode: recipientCode,
    paystackReference: transfer.reference,
    paystackStatus: transfer.status,
    status: 'PROCESSING', // or 'SUCCESS' if instant
  }
});
```

---

### **Step 4: Webhook Status Updates**

Paystack sends webhook notifications when transfer status changes:

#### **Webhook Events:**
- `transfer.success` - Money successfully sent to recipient's bank
- `transfer.failed` - Transfer failed (insufficient balance, invalid account, etc.)
- `transfer.reversed` - Transfer was reversed

#### **Webhook Handler:**
```typescript
// In paystack-webhook.controller.ts
@Post('paystack')
async handlePaystackWebhook(@Body() payload, @Headers('x-paystack-signature') signature) {
  // Verify webhook is from Paystack
  if (!paystackService.verifyWebhookSignature(payload, signature)) {
    throw new UnauthorizedException('Invalid signature');
  }

  if (payload.event === 'transfer.success') {
    // Update disbursement status to SUCCESS
    await prisma.disbursementTransaction.update({
      where: { paystackReference: payload.data.reference },
      data: {
        status: 'SUCCESS',
        paystackStatus: 'success',
        completedAt: new Date()
      }
    });
  }

  if (payload.event === 'transfer.failed') {
    // Update disbursement status to FAILED
    await prisma.disbursementTransaction.update({
      where: { paystackReference: payload.data.reference },
      data: {
        status: 'FAILED',
        paystackStatus: 'failed',
        failureReason: payload.data.reason
      }
    });
  }
}
```

---

### **Step 5: Manual Retry (If Failed)**

Admin can retry failed disbursements from `/accounting/disbursements` page:

#### **Retry Flow:**
1. Admin clicks "Retry" button
2. Frontend calls: `POST /disbursements/{id}/retry`
3. Backend calls `processDisbursement(id)` again
4. **Idempotency check** sees `paystackTransferCode` exists
5. Instead of creating new payment, it **checks existing transfer status**
6. Updates database with current status
7. ✅ **NO duplicate payment created!**

---

## **Database Schema**

### **disbursement_transactions Table:**
```sql
CREATE TABLE `disbursement_transactions` (
    `id` VARCHAR(36) PRIMARY KEY,
    `entityType` ENUM('LOAN', 'TRANSPORT', 'EXPENSE', 'STAFF_LOAN', 'SALARY', 'BONUS', 'OTHER'),
    `entityId` VARCHAR(191),  -- ID of the loan/transport/expense
    `recipientType` ENUM('CUSTOMER', 'EMPLOYEE', 'VENDOR', 'OTHER'),
    `recipientId` VARCHAR(191),  -- ID of the customer/employee
    `recipientName` VARCHAR(150),
    `amount` DECIMAL(14, 2),
    `accountNumber` VARCHAR(20),
    `accountName` VARCHAR(150),
    `bankCode` VARCHAR(10),
    `bankName` VARCHAR(100),
    `paystackTransferCode` VARCHAR(100) UNIQUE,  -- TRF_xxx from Paystack
    `paystackRecipientCode` VARCHAR(100),        -- RCP_xxx from Paystack
    `paystackReference` VARCHAR(100) UNIQUE,     -- VCLOP_DISB_xxx (idempotency key)
    `paystackStatus` VARCHAR(50),                -- pending/success/failed from Paystack
    `status` ENUM('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REVERSED'),
    `failureReason` TEXT,
    `retryCount` INTEGER DEFAULT 0,
    `initiatedAt` DATETIME,
    `completedAt` DATETIME,
    -- ... indexes
);
```

### **paystack_transfer_recipients Table:**
```sql
CREATE TABLE `paystack_transfer_recipients` (
    `id` VARCHAR(36) PRIMARY KEY,
    `ownerType` ENUM('CUSTOMER', 'EMPLOYEE', 'VENDOR', 'OTHER'),
    `ownerId` VARCHAR(191),
    `recipientCode` VARCHAR(100) UNIQUE,  -- RCP_xxx from Paystack
    `accountNumber` VARCHAR(20),
    `accountName` VARCHAR(150),
    `bankCode` VARCHAR(10),
    `isActive` BOOLEAN DEFAULT true,
    -- ... timestamps
);
```

---

## **Security & Idempotency**

### **Prevents Double Payment:**
1. ✅ Uses disbursement ID as reference (idempotent)
2. ✅ Checks if already sent to Paystack before initiating
3. ✅ Paystack itself rejects duplicate references
4. ✅ Retry safely checks existing transfer status

### **Webhook Security:**
- Verifies webhook signature using HMAC SHA512
- Rejects webhooks with invalid signatures
- Prevents spoofed webhook attacks

---

## **Admin Dashboard**

**Route:** `/accounting/disbursements`

**Features:**
- View all pending/failed disbursements
- Filter by entity type (LOAN, TRANSPORT, etc.)
- Filter by status (PENDING, FAILED, SUCCESS)
- Retry failed disbursements
- View failure reasons
- Real-time stats dashboard

**Permissions:**
- `DISBURSEMENTS:VIEW` - View disbursements page
- `DISBURSEMENTS:RETRY` - Retry failed disbursements

---

## **Configuration Required**

### **Environment Variables:**
```env
# Paystack API credentials
PAYSTACK_SECRET_KEY=sk_live_xxxxx...
PAYSTACK_WEBHOOK_SECRET=whsec_xxxxx...  # Optional, falls back to SECRET_KEY

# Webhook URL (must be publicly accessible)
# Example: https://yourdomain.com/api/webhooks/paystack
```

### **Paystack Dashboard Setup:**
1. Go to Paystack Dashboard → Settings → Webhooks
2. Add webhook URL: `https://yourdomain.com/api/webhooks/paystack`
3. Enable events: `transfer.success`, `transfer.failed`, `transfer.reversed`
4. Copy webhook secret and add to `.env`

---

## **Example: Complete Loan Disbursement Flow**

1. **Loan Officer approves loan**
   - Clicks "Disburse" button in loan detail page

2. **Backend creates disbursement**
   ```typescript
   const disbursement = await disbursementService.initiateDisbursement({
     entityType: 'LOAN',
     entityId: loan.id,
     recipientType: 'CUSTOMER',
     recipientId: customer.id,
     amount: 50000, // ₦50,000
     purpose: `Loan disbursement - ${loan.loanNumber}`
   });
   ```

3. **System processes immediately**
   - Fetches customer bank details from database
   - Gets/creates Paystack recipient
   - Generates reference: `VCLOP_DISB_a1b2c3d4...`
   - Calls Paystack Transfer API
   - Updates database with `paystackTransferCode` and status

4. **Paystack processes transfer**
   - Usually takes 5-30 minutes
   - Money leaves your Paystack balance
   - Money arrives in customer's bank account

5. **Webhook updates status**
   - Paystack sends webhook: `transfer.success`
   - System updates disbursement status to `SUCCESS`
   - Updates `loan_applications.disbursementStatus`

6. **Customer receives money!** 🎉
   - SMS notification sent (if configured)
   - Loan status updated

---

## **Error Handling**

### **Common Failure Reasons:**
1. **Insufficient balance** - Your Paystack balance is too low
2. **Invalid account** - Customer's bank details are wrong
3. **Bank system down** - Recipient's bank is unavailable
4. **Network error** - Connection to Paystack failed

### **Retry Strategy:**
- Failed disbursements remain in `FAILED` status
- Admin can manually retry from dashboard
- System checks existing transfer status before creating new payment
- No duplicate payments even with multiple retries

---

## **Future Extensions**

The system is designed to be extended for:

- ✅ **Salary payments** - Monthly salary disbursements to all employees
- ✅ **Bonus payments** - Performance bonuses
- ✅ **Vendor payments** - Payments to suppliers
- ✅ **Commission payments** - Sales commissions to agents
- ✅ **Refunds** - Refund overpayments to customers

Just call `initiateDisbursement()` with appropriate `entityType` and `recipientType`!
