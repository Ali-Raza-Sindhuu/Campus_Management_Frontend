import { useMutation,useQuery,useQueryClient } from '@tanstack/react-query';
import * as api from './api';
export const useExamTerms=()=>useQuery({queryKey:['admin','exams','terms'],queryFn:({signal})=>api.examTerms(signal)});
export const useExamSections=(termId)=>useQuery({queryKey:['admin','exams','sections',termId],queryFn:({signal})=>api.examSections(termId,signal),enabled:Boolean(termId)});
export const useExamRooms=()=>useQuery({queryKey:['admin','exams','rooms'],queryFn:({signal})=>api.examRooms(signal)});
export const useExamUsers=(search='')=>useQuery({queryKey:['admin','exams','users',search],queryFn:({signal})=>api.examUsers(search,signal)});
export const useExamStudents=(search='')=>useQuery({queryKey:['admin','exams','students',search],queryFn:({signal})=>api.examStudents(search,signal)});
export const useExamSessions=(termId)=>useQuery({queryKey:['admin','exams','sessions',termId],queryFn:({signal})=>api.examSessions(termId,signal),enabled:Boolean(termId)});
export const useExamAllocations=(id)=>useQuery({queryKey:['admin','exams','allocations',id],queryFn:({signal})=>api.examAllocations(id,signal),enabled:Boolean(id)});
export const useExamSeats=(id)=>useQuery({queryKey:['admin','exams','seats',id],queryFn:({signal})=>api.examSeats(id,signal),enabled:Boolean(id)});
export const useAssessmentScheme=(id)=>useQuery({queryKey:['admin','exams','scheme',id],queryFn:({signal})=>api.assessmentScheme(id,signal),enabled:Boolean(id)});
export const useComponentMarks=(id)=>useQuery({queryKey:['admin','exams','marks',id],queryFn:({signal})=>api.componentMarks(id,signal),enabled:Boolean(id)});
export const useSectionResults=(termId)=>useQuery({queryKey:['admin','exams','results',termId],queryFn:({signal})=>api.sectionResults(termId,signal),enabled:Boolean(termId)});
export const useGradeChanges=()=>useQuery({queryKey:['admin','exams','grade-changes'],queryFn:({signal})=>api.gradeChanges({},signal)});
export const useTranscripts=(search)=>useQuery({queryKey:['admin','exams','transcripts',search],queryFn:({signal})=>api.transcripts({search},signal)});
export const useDegreeAudits=()=>useQuery({queryKey:['admin','exams','audits'],queryFn:({signal})=>api.degreeAudits(signal)});
export const useConvocations=()=>useQuery({queryKey:['admin','exams','convocations'],queryFn:({signal})=>api.convocations(signal)});
export const useEligibleGraduates=()=>useQuery({queryKey:['admin','exams','graduates'],queryFn:({signal})=>api.eligibleGraduates(signal)});
export const useStudentAssessments=(sectionId)=>useQuery({queryKey:['student','exams','assessments',sectionId],queryFn:({signal})=>api.studentAssessments(sectionId,signal),enabled:Boolean(sectionId)});
export const useStudentResults=()=>useQuery({queryKey:['student','exams','results'],queryFn:({signal})=>api.studentResults(signal)});
export const useStudentTranscript=()=>useQuery({queryKey:['student','exams','transcript'],queryFn:({signal})=>api.studentTranscript(signal)});
const useRefresh=(key)=>{const client=useQueryClient();return()=>client.invalidateQueries({queryKey:key});};
export function useExamActions(){const refresh=useRefresh(['admin','exams']);return{
 session:useMutation({mutationFn:api.createExamSession,onSuccess:refresh}),sessionStatus:useMutation({mutationFn:({id,status})=>api.transitionExamSession(id,status),onSuccess:refresh}),
 allocation:useMutation({mutationFn:({id,body})=>api.allocateExamRoom(id,body),onSuccess:refresh}),seats:useMutation({mutationFn:({id,body})=>api.generateExamSeats(id,body),onSuccess:refresh}),
 scheme:useMutation({mutationFn:({sectionId,body})=>api.saveAssessmentScheme(sectionId,body),onSuccess:refresh}),lockScheme:useMutation({mutationFn:api.lockAssessmentScheme,onSuccess:refresh}),marks:useMutation({mutationFn:({id,marks})=>api.saveComponentMarks(id,marks),onSuccess:refresh}),publishComponent:useMutation({mutationFn:api.publishComponent,onSuccess:refresh}),
 submit:useMutation({mutationFn:api.submitResults,onSuccess:refresh}),resultStatus:useMutation({mutationFn:({sectionId,action,note})=>api.transitionResults(sectionId,action,note),onSuccess:refresh}),gradeReview:useMutation({mutationFn:({id,body})=>api.reviewGradeChange(id,body),onSuccess:refresh}),controllerGradeReview:useMutation({mutationFn:({id,body})=>api.controllerApproveGradeChange(id,body),onSuccess:refresh}),
 transcript:useMutation({mutationFn:api.issueTranscript,onSuccess:refresh}),audit:useMutation({mutationFn:api.runDegreeAudit,onSuccess:refresh}),convocation:useMutation({mutationFn:api.createConvocation,onSuccess:refresh}),confer:useMutation({mutationFn:api.conferDegree,onSuccess:refresh}),
};}
