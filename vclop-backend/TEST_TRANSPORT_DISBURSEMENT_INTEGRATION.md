# Test Transport Disbursement Integration

## Prerequisites

1. ✅ Latest build deployed successfully
2. ✅ Backend restarted
3. ✅ Employee has bank details in database
4. ✅ Paystack secret key configured in env

## Test Steps

### Step 1: Verify Employee Bank Details

```sql
-- Check if transport requester has bank details
SELECT 
    u.id,
    u.email,
    u.firstName,
    u.lastName,
    u.bankAccountNumber,
    u.bankCode,
    u.bankName,
    CASE 
        WHEN u.bankAccountNumber IS NOT NULL THEN '✅ Has bank details'
        ELSE '❌ Missing - add bank details first'
    END as status
FROM users u
WHERE u.id = 'YOUR-EMPLOYEE-ID-HERE';  -- Replace with actual ID
```

If missing, add bank details:
```sql
UPDATE users 
SET 
    bankAccountNumber = '0123456789',
    bankCode = '058',
    bankName = 'Guaranty Trust Bank'
WHERE id = 'YOUR-EMPLOYEE-ID-HERE';
```

---

### Step 2: Create Transport Request

**Via UI:**
1. Go to Transport module
2. Create new request
3. Fill in:
   - Purpose: "Client visit to Lagos"
   - Location: "Lagos"
   - Estimated cost: ₦10,000

**Via API (cURL):**
```bash
curl -X POST https://your-domain.com/api/v1/transport \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "purpose": "Client visit to Lagos",
    "location": "Lagos",
    "estimatedCost": 10000,
    "suggestedAmount": 10000
  }'
```

---

### Step 3: Approve Transport Request

**Via UI:**
1. Go to Transport → Pending Requests
2. Click request
3. Click "Approve"
4. Enter **Approved Amount:** ₦10,000
5. Submit

**Via API (cURL):**
```bash
curl -X PATCH https://your-domain.com/api/v1/transport/TRANSPORT-ID/review \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "approved": true,
    "approvedAmount": 10000
  }'
```

---

### Step 4: Verify Disbursement Was Triggered

**Check 1: Database**
```sql
-- Check if disbursement was created
SELECT 
    dt.id,
    dt.entityType,
    dt.entityId,
    dt.amount,
    dt.status,
    dt.paystackTransferCode,
    dt.failureReason,
    dt.createdAt,
    tr.purpose,
    u.firstName,
    u.lastName
FROM disbursement_transactions dt
JOIN transport_requests tr ON dt.entityId = tr.id
JOIN users u ON dt.recipientId = u.id
WHERE dt.entityType = 'TRANSPORT'
ORDER BY dt.createdAt DESC
LIMIT 1;
```

**Expected:**
- ✅ Row exists
- ✅ `status` = 'PENDING' or 'PROCESSING' or 'SUCCESS'
- ✅ `paystackTransferCode` = 'TRF_xxxxx' (if Paystack called)
- ❌ If NULL, check `failureReason`

**Check 2: Disbursements Page**
1. Navigate to: `/accounting/disbursements`
2. Look for TRANSPORT disbursement
3. Should show:
   - Entity Type: TRANSPORT
   - Recipient: Employee name
   - Amount: ₦10,000
   - Status badge
   - Transfer code

**Check 3: Server Logs**
```bash
# Check backend logs
pm2 logs vclop-backend | grep -i disbursement

# Look for:
[DisbursementService] Initiating disbursement: TRANSPORT...
[PaystackService] Transfer initiated: TRF_xxxxx
```

---

### Step 5: Check Audit Trail

```sql
SELECT 
    al.action,
    al.module,
    al.description,
    al.isSuccess,
    al.createdAt
FROM audit_logs al
WHERE al.module = 'transport'
  AND (
    al.description LIKE '%disbursement%' OR
    al.description LIKE '%Approved%'
  )
ORDER BY al.createdAt DESC
LIMIT 10;
```

**Expected entries:**
1. "Approved transport request" - success
2. "Initiated automatic disbursement of ₦10,000" - success

**If disbursement failed:**
3. "Failed to initiate disbursement: [error message]" - failure

---

## Troubleshooting

### Issue 1: No Disbursement Record Created

**Possible causes:**
1. Build not deployed - wait for successful build
2. Backend not restarted - restart: `pm2 restart vclop-backend`
3. Code not in production - verify git commit deployed
4. DisbursementService injection failed - check server startup logs

**Solution:**
```bash
# Check if latest commit is deployed
git log --oneline -1

# Restart backend
pm2 restart vclop-backend

# Check logs for errors
pm2 logs vclop-backend --lines 50
```

---

### Issue 2: Disbursement Created But Paystack Not Called

**Possible causes:**
1. Missing bank details
2. Invalid Paystack secret key
3. Paystack API error

**Solution:**
```sql
-- Check failureReason
SELECT failureReason FROM disbursement_transactions 
WHERE entityType = 'TRANSPORT' 
ORDER BY createdAt DESC LIMIT 1;
```

Fix based on error message.

---

### Issue 3: "Transport allowance paid" But No Disbursement

**This means:**
- ✅ Transport approval worked
- ❌ Disbursement code didn't execute

**Root cause:** Code not deployed or DisbursementService not injected

**Solution:**
1. Wait for build to complete successfully
2. Verify commit hash matches deployed version
3. Restart backend
4. Try approving a new transport request

---

## Success Indicators

✅ Disbursement record exists in database  
✅ Has `paystackTransferCode` (TRF_xxxxx)  
✅ Visible in `/accounting/disbursements` page  
✅ Status is PROCESSING or SUCCESS  
✅ Audit log shows "Initiated automatic disbursement"  
✅ Employee sees pending transfer (if Paystack sandbox)  

---

## Next: Test in Production

Once sandbox tests pass:

1. Set `PAYSTACK_SECRET_KEY` to live key
2. Test with small amount (₦100)
3. Verify real money transfer
4. Scale up to production use

---

## Support

If still not working after:
- ✅ Successful build
- ✅ Backend restart
- ✅ Bank details exist
- ✅ Paystack key configured

Then check:
1. Server logs for DisbursementService errors
2. NestJS dependency injection errors
3. Module import issues
