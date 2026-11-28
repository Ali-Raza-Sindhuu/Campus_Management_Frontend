import { useParams } from 'react-router-dom';
import { FinanceResourcePage } from './FinanceResourcePage';
export function FinanceModulePage() { const { module = 'reports' } = useParams(); return <FinanceResourcePage module={module} />; }
