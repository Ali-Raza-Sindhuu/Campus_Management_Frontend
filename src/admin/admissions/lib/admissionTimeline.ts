import type { RoadmapItem } from '@/components/ui/roadmap-card';

export interface AdmissionTimelineInput {
  applicationStatus: string;
  paymentStatus: string;
  documentStatuses: string[];
  requiredDocumentStatuses?: string[];
  paymentTiming?: 'BEFORE_SUBMISSION' | 'AFTER_SUBMISSION';
  submittedAt?: string | null;
}

export type AdminAdmissionStepId = 'documents' | 'payment' | 'eligibility' | 'offer' | 'enrollment';
export type AdminAdmissionStepState = 'done' | 'current' | 'pending' | 'blocked';

export interface AdminAdmissionStepInput extends AdmissionTimelineInput {
  offerStatuses: string[];
  enrollmentStatuses: string[];
}

export interface AdminAdmissionStep {
  id: AdminAdmissionStepId;
  title: string;
  state: AdminAdmissionStepState;
  explanation?: string;
}

/** Admin workflow stages reuse the applicant timeline's document, payment,
 * and review signals, then add offer and enrollment state from their records. */
export function getAdminAdmissionSteps(input: AdminAdmissionStepInput): AdminAdmissionStep[] {
  const timeline = getAdmissionTimelineItems(input);
  const timelineState = (title: string) => timeline.find((item) => item.title === title)?.status;
  const { applicationStatus, paymentStatus, documentStatuses, offerStatuses, enrollmentStatuses } = input;
  const submitted = applicationStatus !== 'DRAFT';
  const documentsDone = timelineState('Verify documents') === 'done';
  const documentsBlocked = documentStatuses.some((status) => ['REJECTED', 'CORRECTION_REQUIRED'].includes(status));
  const paymentDone = timelineState('Pay application fee') === 'done';
  const paymentBlocked = ['FAILED', 'REJECTED'].includes(paymentStatus);
  const offerIssued = offerStatuses.includes('ISSUED') || applicationStatus === 'OFFERED';
  const offerAccepted = offerStatuses.includes('ACCEPTED') || applicationStatus === 'ACCEPTED';
  const selected = applicationStatus === 'SELECTED';
  const hasOffer = offerIssued || offerAccepted;
  const eligibilityDone = ['INELIGIBLE', 'REJECTED', 'WAITLISTED', 'WITHDRAWN', 'ENROLLED'].includes(applicationStatus) || selected || hasOffer;
  const eligibilityBlocked = ['INELIGIBLE', 'REJECTED', 'WITHDRAWN'].includes(applicationStatus);
  const offerBlocked = !['VERIFIED', 'ELIGIBLE', 'SELECTED', 'OFFERED', 'ACCEPTED', 'ENROLLED'].includes(applicationStatus) && !hasOffer;
  const enrollmentDone = applicationStatus === 'ENROLLED' || enrollmentStatuses.some((status) => ['APPROVED', 'ENROLLED', 'COMPLETED'].includes(status));
  const enrollmentBlocked = !enrollmentStatuses.length && !hasOffer && !['ACCEPTED', 'ENROLLED'].includes(applicationStatus);
  const pendingEnrollment = enrollmentStatuses.includes('PENDING_APPROVAL');

  const steps: AdminAdmissionStep[] = [
    { id: 'documents', title: 'Documents', state: documentsDone ? 'done' : documentsBlocked ? 'blocked' : 'pending' },
    { id: 'payment', title: 'Payment', state: paymentDone ? 'done' : paymentBlocked ? 'blocked' : 'pending' },
    { id: 'eligibility', title: 'Eligibility & Decision', state: eligibilityDone ? (eligibilityBlocked ? 'blocked' : 'done') : applicationStatus === 'VERIFIED' || applicationStatus === 'ELIGIBLE' ? 'current' : 'pending' },
    { id: 'offer', title: 'Offer', state: offerAccepted ? 'done' : offerIssued || selected ? 'current' : offerBlocked ? 'blocked' : 'pending', explanation: offerBlocked ? 'An offer can be issued after eligibility is confirmed.' : undefined },
    { id: 'enrollment', title: 'Enrollment', state: enrollmentDone ? 'done' : pendingEnrollment ? 'current' : enrollmentBlocked ? 'blocked' : 'pending', explanation: enrollmentBlocked ? 'Enrollment becomes available after an offer is issued or accepted.' : undefined },
  ];

  let currentId: AdminAdmissionStepId | undefined;
  if (pendingEnrollment || offerAccepted || applicationStatus === 'ENROLLED') currentId = 'enrollment';
  else if (offerIssued || selected) currentId = 'offer';
  else if (['VERIFIED', 'ELIGIBLE', 'INELIGIBLE', 'ACCEPTED', 'REJECTED', 'WAITLISTED', 'WITHDRAWN', 'ENROLLED'].includes(applicationStatus)) currentId = 'eligibility';
  else if (submitted && documentStatuses.some((status) => status !== 'VERIFIED')) currentId = 'documents';
  else if (submitted && ['PENDING_VERIFICATION', 'FAILED', 'UNPAID'].includes(paymentStatus)) currentId = 'payment';
  else if (submitted) currentId = 'documents';
  else currentId = 'documents';

  return steps.map((step) => step.id === currentId && !['done', 'blocked'].includes(step.state) ? { ...step, state: 'current' } : step);
}

const applicationStatusLabels: Record<string, string> = {
  DRAFT: 'Application in progress',
  SUBMITTED: 'Application submitted',
  UNDER_REVIEW: 'Admissions review',
  NEEDS_CORRECTION: 'Corrections requested',
  VERIFIED: 'Application verified',
  ELIGIBLE: 'Eligibility confirmed',
  INELIGIBLE: 'Eligibility not met',
  SELECTED: 'Direct admission approved',
  OFFERED: 'Admission offer issued',
  ACCEPTED: 'Admission offered',
  REJECTED: 'Admission decision: not selected',
  WAITLISTED: 'Waitlisted',
  WITHDRAWN: 'Application withdrawn',
  ENROLLED: 'Enrolled',
};

const finalStatuses = new Set(['ACCEPTED', 'REJECTED', 'WAITLISTED', 'WITHDRAWN', 'ENROLLED']);
const eligibilityStatuses = new Set(['ELIGIBLE', 'INELIGIBLE', 'SELECTED', ...finalStatuses]);

export function getApplicationStatusLabel(status: string): string {
  return applicationStatusLabels[status] ?? status.replaceAll('_', ' ').toLowerCase();
}

export function getAdmissionTimelineItems({
  applicationStatus,
  paymentStatus,
  documentStatuses,
  requiredDocumentStatuses,
  paymentTiming = 'AFTER_SUBMISSION',
  submittedAt,
}: AdmissionTimelineInput): RoadmapItem[] {
  const submitted = applicationStatus !== 'DRAFT';
  const documentReviewNeeded = submitted;
  const documentsToCheck = requiredDocumentStatuses ?? documentStatuses;
  const documentsVerified = documentsToCheck.length > 0
    && documentsToCheck.every((status) => status === 'VERIFIED');
  const hasRejectedDocument = documentsToCheck.some((status) => ['REJECTED', 'CORRECTION_REQUIRED'].includes(status));
  const paymentComplete = ['PAID', 'WAIVED'].includes(paymentStatus);
  const paymentInProgress = paymentStatus === 'PENDING_VERIFICATION'
    || (!paymentComplete && paymentStatus === 'UNPAID'
      && (paymentTiming === 'BEFORE_SUBMISSION' || documentsVerified));
  const reviewStarted = ['UNDER_REVIEW', 'NEEDS_CORRECTION', 'VERIFIED', 'OFFERED', ...eligibilityStatuses].includes(applicationStatus);
  const reviewComplete = ['VERIFIED', 'OFFERED', ...eligibilityStatuses].includes(applicationStatus);
  const decisionMade = finalStatuses.has(applicationStatus);
  const submissionStep: RoadmapItem = {
      quarter: submitted ? (submittedAt ? new Date(submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Complete') : 'Pending',
      title: 'Submit application',
      description: submitted ? 'Application received by admissions' : 'Complete the application and submit it',
      status: submitted ? 'done' : 'upcoming',
  };
  const paymentStep: RoadmapItem = {
      quarter: paymentComplete ? 'Complete' : paymentStatus === 'PENDING_VERIFICATION' ? 'Under review' : 'Pending',
      title: 'Pay application fee',
      description: paymentComplete
        ? 'Fee payment confirmed'
        : paymentStatus === 'PENDING_VERIFICATION'
          ? 'Payment reference awaiting confirmation'
          : paymentTiming === 'BEFORE_SUBMISSION'
            ? 'Payment is required before application submission'
            : documentsVerified
              ? 'Next step: submit payment details for verification'
              : 'Submit payment details after your documents are verified',
      status: paymentComplete ? 'done' : paymentInProgress ? 'in-progress' : 'upcoming',
  };
  const documentsStep: RoadmapItem = {
      quarter: documentsVerified ? 'Complete' : hasRejectedDocument ? 'Action needed' : documentReviewNeeded ? 'Under review' : 'Pending',
      title: 'Verify documents',
      description: documentsVerified
        ? 'Required documents verified'
        : hasRejectedDocument
          ? 'Review requested document corrections'
          : documentReviewNeeded
            ? 'Admissions staff are checking submitted documents'
            : 'Documents are checked after submission',
      status: documentsVerified ? 'done' : documentReviewNeeded ? 'in-progress' : 'upcoming',
  };
  const reviewStep: RoadmapItem = {
      quarter: reviewComplete ? 'Complete' : reviewStarted ? 'In progress' : 'Pending',
      title: 'Application review',
      description: applicationStatus === 'NEEDS_CORRECTION'
        ? 'Update the requested information and resubmit'
        : applicationStatus === 'SUBMITTED'
          ? 'Begins after required documents and payment are verified'
        : reviewComplete
          ? 'Application review completed'
          : reviewStarted
            ? 'Admissions staff are reviewing your application'
            : 'Begins after submission',
      status: reviewComplete ? 'done' : reviewStarted ? 'in-progress' : 'upcoming',
  };
  const eligibilityStep: RoadmapItem = {
      quarter: eligibilityStatuses.has(applicationStatus) ? 'Complete' : 'Pending',
      title: 'Eligibility decision',
      description: applicationStatus === 'ELIGIBLE'
        ? 'Eligibility confirmed'
        : applicationStatus === 'INELIGIBLE'
          ? 'Eligibility requirements were not met'
          : eligibilityStatuses.has(applicationStatus)
            ? 'Eligibility decision recorded'
            : 'Recorded after application review',
      status: eligibilityStatuses.has(applicationStatus) ? 'done' : 'upcoming',
  };
  const decisionStep: RoadmapItem = {
      quarter: decisionMade ? 'Complete' : 'Pending',
      title: 'Admission decision',
      description: decisionMade ? getApplicationStatusLabel(applicationStatus) : 'Admission outcome has not been recorded',
      status: decisionMade ? 'done' : 'upcoming',
  };
  return paymentTiming === 'BEFORE_SUBMISSION'
    ? [paymentStep, submissionStep, documentsStep, reviewStep, eligibilityStep, decisionStep]
    : [submissionStep, documentsStep, paymentStep, reviewStep, eligibilityStep, decisionStep];
}
