import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { paths } from '@/routes/paths';
import { Step1ProfileInformationPage } from './Step1ProfileInformationPage';
import { Step2PhotoSignaturePage } from './Step2PhotoSignaturePage';
import { Step3AcademicDetailsPage } from './Step3AcademicDetailsPage';
import { Step4PaymentSpecializationPage } from './Step4PaymentSpecializationPage';
import { Step5DocumentUploadPage } from './Step5DocumentUploadPage';
import { Step6ReviewApplicationPage } from './Step6ReviewApplicationPage';
import { Step7SubmitApplicationPage } from './Step7SubmitApplicationPage';

export function AdmissionWizard() {
  const { step: stepParam } = useParams<{ step: string }>();
  const [searchParams] = useSearchParams();
  const step = Number(stepParam);
  const queryDraftId = Number(searchParams.get('draftId'));
  const draftId = Number.isInteger(queryDraftId) && queryDraftId > 0 ? queryDraftId : undefined;
  if (!Number.isInteger(step) || step < 1 || step > 7) {
    return <Navigate to={paths.student.applicationStep(1)} replace />;
  }

  switch (step) {
    case 1: return <Step1ProfileInformationPage draftId={draftId} />;
    case 2: return <Step2PhotoSignaturePage draftId={draftId} />;
    case 3: return <Step3AcademicDetailsPage draftId={draftId} />;
    case 4: return <Step4PaymentSpecializationPage draftId={draftId} />;
    case 5: return <Step5DocumentUploadPage draftId={draftId} />;
    case 6: return <Step6ReviewApplicationPage draftId={draftId} />;
    case 7: return <Step7SubmitApplicationPage draftId={draftId} />;
    default: return null;
  }
}
