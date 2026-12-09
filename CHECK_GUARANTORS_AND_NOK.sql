-- Check if there are guarantors and next of kin for pending submissions
SELECT 
  ep.id as employment_period_id,
  u.email,
  u.firstName,
  u.lastName,
  ep.jobTitle,
  COUNT(DISTINCT eg.id) as guarantor_count,
  COUNT(DISTINCT enok.id) as next_of_kin_count
FROM employment_periods ep
INNER JOIN users u ON ep.userId = u.id
LEFT JOIN employee_guarantors eg ON ep.id = eg.employmentPeriodId
LEFT JOIN employee_next_of_kin enok ON ep.id = enok.employmentPeriodId
WHERE ep.submissionStatus IN ('SUBMITTED', 'UNDER_REVIEW')
  AND ep.isCurrent = 1
  AND u.deletedAt IS NULL
GROUP BY ep.id, u.email, u.firstName, u.lastName, ep.jobTitle
ORDER BY u.email;
