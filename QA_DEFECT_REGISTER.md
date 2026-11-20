# QA_DEFECT_REGISTER.md — NorthBridge University CMS Master Defect Log

**Project:** NorthBridge University Campus Management System  
**Test Standard:** Strict Defect Tracking & Resolution Governance  
**Last Updated:** 2026-11-20  

---

## 1. Defect Classification & Governance

### Severity Definitions
- **Critical (S1):** Application crash, total feature blockage, unhandled exception preventing navigation, severe data loss, or corruption of local state.
- **High (S2):** Core functional flow broken, calculations incorrect (e.g. GPA, tuition billing total), required validation bypassed, or cross-module synchronization fails completely.
- **Medium (S3):** Non-blocking functional defect, minor state inconsistency recoverable by refresh, form field misbehavior, or broken filter/sort.
- **Low (S4):** Visual misalignment, minor spacing or typography issue, typo in label, or subtle visual glitch not impacting function.

### Priority Definitions
- **P1:** Urgent / Immediate fix required before proceeding with dependent modules.
- **P2:** High priority fix required in current testing wave.
- **P3:** Normal priority fix to be addressed before release.
- **P4:** Low priority enhancement or cosmetic touch-up.

### Defect Lifecycle States
`NEW` ➔ `OPEN` ➔ `IN_PROGRESS` ➔ `RESOLVED` ➔ `VERIFIED` ➔ `CLOSED`

---

## 2. Defect Metrics Summary

| Severity | Open | In Progress | Resolved | Verified | Total |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Critical (S1)** | 0 | 0 | 0 | 0 | 0 |
| **High (S2)** | 0 | 0 | 0 | 0 | 0 |
| **Medium (S3)** | 0 | 0 | 0 | 0 | 0 |
| **Low (S4)** | 0 | 0 | 0 | 0 | 0 |
| **TOTAL** | **0** | **0** | **0** | **0** | **0** |

---

## 3. Master Defect Register

| Defect ID | Module | Route / Screen | Summary Description | Severity | Priority | Status | Discovered Date | Target Resolution |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| *DEF-000* | *System* | *N/A* | *Initial QA setup — register initialized with zero active defects* | *N/A* | *P4* | *CLOSED* | *2026-11-20* | *Audit Baseline* |

---

## 4. Detailed Defect Reports

*(Detailed reproducible defect reports will be appended here as issues are discovered during module testing.)*

### Report Template:
```markdown
### DEF-XXX: [Short Defect Title]
- **Module:** [Module Name]
- **Route / Component:** [URL and Component Path]
- **Severity:** [Critical | High | Medium | Low]
- **Priority:** [P1 | P2 | P3 | P4]
- **Status:** [New | Open | In Progress | Resolved | Verified]
- **Preconditions:** [State or test record required]
- **Steps to Reproduce:**
  1. Navigate to ...
  2. Input ...
  3. Click ...
- **Expected Result:** [Expected behavior]
- **Actual Result:** [Observed broken behavior or console error]
- **Downstream Impact:** [Connected modules affected]
- **Evidence / Logs:** [Screenshots, console logs, or state inspection]
```
