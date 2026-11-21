import { apiDataClient } from '@/services/apiClient';
import { endpoints } from '@/services/endpoints';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface ContactMessageDraft {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function submitContactMessage(input: ContactMessageDraft): Promise<void> {
  const response = await apiDataClient.post<ApiResponse<{ id: number; reference: string; status: string }>>(
    endpoints.public.admissionInquiries,
    input,
  );
  if (!response.data.success) throw new Error(response.data.message || 'Unable to submit your inquiry.');
}
