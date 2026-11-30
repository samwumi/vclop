# Disbursement System Testing Guide

## **Prerequisites**

### 1. **Paystack Account Setup**
```bash
# Required environment variables in .env
PAYSTACK_SECRET_KEY=sk_test_xxxxx...  # Use TEST key first!
PAYSTACK_WEBHOOK_SECRET=whsec_xxxxx...
```

### 2. **Grant Permissions**
```sql
-- Give yourself disbursement permissions
INSERT INTO user_permissions (userId, permissionId)
SELECT 
    'your-user-id',
    id
FROM permissions 
WHERE code IN ('DISBURSEMENTS:VIEW', 'DISBURSEMENTS:RETRY');
```

### 3. **Verify Database Migration**
```sql
-- Check tables exist
SHOW TABLES LIKE 'disbursement%';
-- Should show: disbursement_transactions, paystack_transfer_recipients

-- Check bank fields exist on users
DESCRIBE users;
-- Should show: bankAccountNumber, bankCode, bankName
```

---

## **Testing Levels**

### **Level 1: Unit Test - Bank Details Fetching** (Safest)

Test that the system can fetch bank details correctly:

```sql
-- 1. Add bank details to a test customer
UPDATE users 
SET 
    bankAccountNumber = '0123456789',
    bankCode = '058',  -- GTBank test code
    bankName = 'Guaranty Trust Bank'
WHERE id = 'test-customer-id';

-- 2. Verify it's saved
SELECT 
    id, 
    firstName, 
    lastName, 
    bankAccountNumber, 
    bankCode, 
    bankName 
FROM users 
WHERE id = 'test-customer-id';
```

**Expected Result:** Should return the bank details you just added.

---

### **Level 2: API Test - Paystack Account Verification** (Safe)

Test Paystack account verification WITHOUT initiating transfer:

#### **Option A: Using Postman/Thunder Client**
```http
GET https://api.paystack.co/bank/resolve
  ?account_number=0123456789
  &bank_code=058
Authorization: Bearer sk_test_xxxxx...
```

**Expected Response:**
```json
{
  "status": true,
  "message": "Account number resolved",
  "data": {
    "account_number": "0123456789",
    "account_name": "JOHN DOE",
    "bank_id": 9
  }
}
```

#### **Option B: Using curl**
```bash
curl "https://api.paystack.co/bank/resolve?account_number=0123456789&bank_code=058" \
  -H "Authorization: Bearer sk_test_xxxxx..."
```

**If verification fails:**
- Account number is wrong
- Bank code is wrong
- Account doesn't exist

---

### **Level 3: Dry Run Test - Create Disbursement WITHOUT Processing** (Safe)

Manually create a disbursement record to test database:

```sql
-- Create a test disbursement record (won't send to Paystack)
INSERT INTO disbursement_transactions (
    id,
    entityType,
    entityId,
    recipientType,
    recipientId,
    recipientName,
    amount,
    purpose,
    accountNumber,
    accountName,
    bankCode,
    status,
    initiatedAt
) VALUES (
    UUID(),
    'LOAN',
    'test-loan-id',
    'CUSTOMER',
    'test-customer-id',
    'John Doe',
    1000.00,
    'Test disbursement',
    '0123456789',
    'John Doe',
    '058',
    'PENDING',
    NOW()
);

-- Check it was created
SELECT * FROM disbursement_transactions 
WHERE purpose = 'Test disbursement';
```

**Expected Result:** Record created successfully.

---

### **Level 4: Small Amount Test - Real Transfer** (₦100 - Paystack Minimum)

**⚠️ WARNING: This will transfer REAL money from your Paystack balance!**

#### **Step 1: Ensure Test Mode**
```bash
# Verify you're using TEST keys
grep PAYSTACK_SECRET_KEY .env
# Should show: sk_test_xxxxx... (NOT sk_live_xxxxx...)
```

#### **Step 2: Fund Test Paystack Balance**
- Go to Paystack Dashboard (Test Mode)
- Settings → Developer/API → Test Mode
- Fund your test balance with ₦1,000

#### **Step 3: Prepare Test Customer**
```sql
-- Use YOUR OWN bank account for testing!
UPDATE users 
SET 
    bankAccountNumber = 'YOUR_ACCOUNT_NUMBER',  -- YOUR account!
    bankCode = 'YOUR_BANK_CODE',                 -- YOUR bank!
    bankName = 'YOUR_BANK_NAME'
WHERE id = 'test-customer-id';
```

#### **Step 4: Create Small Test Loan**
```sql
-- 1. Create loan application
INSERT INTO loan_applications (
    id, customerId, loanProductId, requestedAmount, 
    status, applicationNumber, branchId
) VALUES (
    UUID(), 'test-customer-id', 'loan-product-id', 100,
    'APPROVED', 'TEST-001', 'branch-id'
);

-- 2. Get the loan application ID
SELECT id FROM loan_applications WHERE applicationNumber = 'TEST-001';
```

#### **Step 5: Trigger Disbursement**

**Option A: Via API (Recommended)**
```http
POST http://localhost:3000/loan-applications/{id}/disburse
Authorization: Bearer your-jwt-token
Content-Type: application/json

{
  "disbursementDate": "2026-11-27"
}
```

**Option B: Via UI**
1. Login to VCLOP
2. Go to loan application `TEST-001`
3. Click "Disburse" button
4. Confirm disbursement

#### **Step 6: Monitor Progress**

**Check Disbursement Status:**
```sql
SELECT 
    id,
    recipientName,
    amount,
    status,
    paystackStatus,
    paystackReference,
    failureReason,
    initiatedAt
FROM disbursement_transactions
WHERE purpose LIKE '%TEST-001%'
ORDER BY initiatedAt DESC
LIMIT 1;
```

**Expected Statuses:**
- Initial: `PENDING` or `PROCESSING`
- After 5-30 minutes: `SUCCESS`
- If error: `FAILED` with `failureReason`

**Check Paystack Dashboard:**
- Go to Paystack Dashboard → Transactions → Transfers
- Look for transfer with reference starting with `VCLOP_DISB_`

**Check Your Bank Account:**
- Wait 5-30 minutes
- Check if ₦100 arrived in your account
- Description should mention "VCLOP" or the purpose

---

### **Level 5: Failed Transfer Test - Invalid Account**

Test error handling with intentionally wrong details:

```sql
-- Set invalid account number
UPDATE users 
SET bankAccountNumber = '9999999999'  -- Invalid account
WHERE id = 'test-customer-id';

-- Try to disburse (will fail)
-- Then check error handling:
SELECT 
    status, 
    failureReason,
    retryCount
FROM disbursement_transactions
WHERE recipientId = 'test-customer-id'
ORDER BY initiatedAt DESC
LIMIT 1;
```

**Expected Result:**
- Status: `FAILED`
- failureReason: "Invalid account number or bank code"
- Can retry from admin dashboard

---

### **Level 6: Retry Test**

Test the retry mechanism:

**Via API:**
```http
POST http://localhost:3000/disbursements/{disbursement-id}/retry
Authorization: Bearer your-jwt-token
```

**Via UI:**
1. Go to `/accounting/disbursements`
2. Find failed disbursement
3. Click "Retry" button

**Expected Behavior:**
- If still invalid: Fails again
- If fixed: Succeeds
- Doesn't create duplicate payment (idempotency)

---

### **Level 7: Webhook Test**

Test webhook status updates from Paystack:

#### **Option A: Using Paystack Test Webhook**
```bash
# Send test webhook locally
curl -X POST http://localhost:3000/webhooks/paystack \
  -H "Content-Type: application/json" \
  -H "x-paystack-signature: test-signature" \
  -d '{
    "event": "transfer.success",
    "data": {
      "reference": "VCLOP_DISB_abc123...",
      "status": "success",
      "amount": 10000,
      "transfer_code": "TRF_xxx",
      "recipient": "RCP_xxx"
    }
  }'
```

#### **Option B: Using Paystack Dashboard**
- Go to Settings → Webhooks
- Click "Test Webhook"
- Select `transfer.success` event

**Expected Result:**
```sql
-- Status should update
SELECT status, paystackStatus, completedAt 
FROM disbursement_transactions 
WHERE paystackReference = 'VCLOP_DISB_abc123...';
-- Should show: SUCCESS, success, timestamp
```

---

## **Testing Checklist**

### **Before Production:**
- [ ] Test with **TEST API keys** (sk_test_xxx)
- [ ] Test with **small amounts** (₦100-₦500)
- [ ] Test with **your own bank account**
- [ ] Verify **webhook updates** work
- [ ] Test **retry mechanism** works
- [ ] Test **idempotency** (retry doesn't duplicate)
- [ ] Check **admin dashboard** shows disbursements
- [ ] Verify **bank account validation** works

### **Switch to Production:**
```bash
# Update .env with LIVE keys
PAYSTACK_SECRET_KEY=sk_live_xxxxx...  # LIVE key
PAYSTACK_WEBHOOK_SECRET=whsec_live_xxxxx...  # LIVE webhook secret
```

- [ ] Update webhook URL in Paystack dashboard
- [ ] Fund **production Paystack balance**
- [ ] Test with **small real amount** first (₦1,000)
- [ ] Monitor first few transactions closely

---

## **Monitoring & Troubleshooting**

### **Check Disbursement Status**
```sql
-- Today's disbursements
SELECT 
    entityType,
    recipientName,
    amount,
    status,
    failureReason,
    initiatedAt
FROM disbursement_transactions
WHERE DATE(initiatedAt) = CURDATE()
ORDER BY initiatedAt DESC;

-- Failed disbursements
SELECT 
    id,
    recipientName,
    amount,
    failureReason,
    retryCount,
    initiatedAt
FROM disbursement_transactions
WHERE status = 'FAILED'
ORDER BY initiatedAt DESC
LIMIT 20;
```

### **Check Paystack Balance**
```http
GET https://api.paystack.co/balance
Authorization: Bearer sk_test_xxxxx...
```

### **Common Issues & Solutions**

| Issue | Cause | Solution |
|-------|-------|----------|
| "Bank details not complete" | Missing bankAccountNumber or bankCode | Update user bank details in UI |
| "Invalid account number" | Wrong account number or bank code | Verify with customer |
| "Insufficient balance" | Low Paystack balance | Fund Paystack account |
| "Account verification failed" | Paystack API error | Retry later or contact Paystack |
| Webhook not received | Wrong webhook URL or secret | Update in Paystack dashboard |
| Duplicate payment | Idempotency bug | Check paystackReference is unique |

### **Admin Dashboard**
- URL: `https://yourdomain.com/accounting/disbursements`
- Shows all pending/failed disbursements
- Can retry failed disbursements
- Real-time status updates

### **Logs to Check**
```bash
# Backend logs
pm2 logs vclop-backend

# Search for disbursement logs
pm2 logs vclop-backend | grep "disbursement"
pm2 logs vclop-backend | grep "Paystack"
```

---

## **Safety Tips**

1. **Always start with TEST mode**
2. **Use small amounts** (₦100-₦1,000) for first tests
3. **Test with YOUR OWN bank account** first
4. **Verify idempotency** - retry should NOT create duplicate
5. **Check Paystack dashboard** after each test
6. **Monitor your Paystack balance**
7. **Set up webhook URL** before going live
8. **Keep TEST and LIVE keys separate**

---

## **Quick Test Script**

```sql
-- Complete test setup script
-- 1. Add test customer bank details
UPDATE users 
SET 
    bankAccountNumber = 'YOUR_ACCOUNT',
    bankCode = 'YOUR_BANK_CODE',
    bankName = 'YOUR_BANK'
WHERE email = 'test@example.com';

-- 2. Check permissions
SELECT p.code 
FROM user_permissions up
JOIN permissions p ON up.permissionId = p.id
WHERE up.userId = 'your-user-id' 
AND p.code LIKE 'DISBURSEMENTS%';

-- 3. Monitor test disbursement
SELECT 
    DATE_FORMAT(initiatedAt, '%H:%i:%s') as time,
    recipientName,
    amount,
    status,
    paystackStatus,
    failureReason
FROM disbursement_transactions
WHERE DATE(initiatedAt) = CURDATE()
ORDER BY initiatedAt DESC;
```

Ready to test? Start with Level 1 and work your way up! 🚀
