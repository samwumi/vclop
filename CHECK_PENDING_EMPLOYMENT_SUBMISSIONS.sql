-- Check pending employment submissions
SELECT 
  ep.id,
  ep.userId,
  u.email,
  u.firstName,
  u.lastName,
  ep.jobTitle,
  d.name as department,
  b.name as branch,
  ep.submissionStatus,
  ep.isCurrent,
  ep.submittedAt,
  ep.reviewedAt
FROM employment_periods ep
INNER JOIN users u ON ep.userId = u.id
LEFT JOIN departments d ON ep.departmentId = d.id
LEFT JOIN branches b ON ep.branchId = b.id
WHERE ep.submissionStatus IN ('SUBMITTED', 'UNDER_REVIEW')
  AND ep.isCurrent = 1
  AND u.deletedAt IS NULL
ORDER BY ep.submittedAt ASC;
