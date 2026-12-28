import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as api from './api';

export const useOpenCycles = () => useQuery({ queryKey: ['public', 'open-cycles'], queryFn: ({ signal }) => api.fetchOpenCycles(signal) });
export const useEligibility = () => useQuery({ queryKey: ['public', 'eligibility'], queryFn: ({ signal }) => api.fetchEligibility(signal) });
export const useSubmitInquiry = () => useMutation({ mutationFn: api.submitInquiry });
export const useApplyOptions = () => useQuery({ queryKey: ['public', 'apply-options'], queryFn: ({ signal }) => api.fetchApplyOptions(signal), staleTime: 60_000 });
export const useSubmitOnlineApplication = () => useMutation({ mutationFn: api.submitOnlineApplication });
export const useTrackApplication = (params) => useQuery({ queryKey: ['public', 'track', params], queryFn: ({ signal }) => api.trackApplication(params, signal), enabled: Boolean(params), retry: false });

const key = {
  dashboard: (cycleId, period) => ['admin','admissions','dashboard',cycleId,period],
  lookups: ['admin','admissions','lookups'],
  cycles: (params) => ['admin','admissions','cycles',params],
  cycle: (id) => ['admin','admissions','cycle',id],
  setup: (resource) => ['admin','admissions','setup',resource],
  leads: (params) => ['admin','admissions','leads',params],
  applications: (params) => ['admin','admissions','applications',params],
  application: (id) => ['admin','admissions','application',id],
  scrutiny: (params) => ['admin','admissions','scrutiny',params],
  testSessions: (params) => ['admin','admissions','test-sessions',params],
  testSession: (id) => ['admin','admissions','test-session',id],
  interviews: (params) => ['admin','admissions','interviews',params],
  meritRuns: (params) => ['admin','admissions','merit-runs',params],
  meritRun: (id) => ['admin','admissions','merit-run',id],
  offers: (params) => ['admin','admissions','offers',params],
  seatLedger: (id) => ['admin','admissions','seat-ledger',id],
  grievances: (params) => ['admin','admissions','grievances',params],
};
const useInvalidate = (...keys) => {
  const client = useQueryClient();
  return () => Promise.all(keys.map((queryKey) => client.invalidateQueries({ queryKey })));
};
// `placeholderData` keeps the previous period's charts on screen while the next one loads, so switching Days/Weeks/Months
// does not blank the dashboard (docs/10 §5.3 — no rebouncing when a filter changes).
export const useAdmissionsDashboard = (cycleId, period = 'days') => useQuery({ queryKey: key.dashboard(cycleId, period), queryFn: ({ signal }) => api.fetchAdmissionsDashboard(cycleId, period, signal), placeholderData: (previous) => previous });
export const useAdmissionsLookups = () => useQuery({ queryKey: key.lookups, queryFn: ({ signal }) => api.fetchAdmissionsLookups(signal), staleTime: 60_000 });
export const useCycles = (params = {}) => useQuery({ queryKey: key.cycles(params), queryFn: ({ signal }) => api.listCycles(params, signal) });
export const useCycle = (id) => useQuery({ queryKey: key.cycle(id), queryFn: ({ signal }) => api.getCycle(id, signal), enabled: Boolean(id) });
export const useAdmissionsSetup = (resource) => useQuery({ queryKey: key.setup(resource), queryFn: ({ signal }) => api.listSetup(resource, signal) });
export const useLeads = (params = {}) => useQuery({ queryKey: key.leads(params), queryFn: ({ signal }) => api.listLeads(params, signal) });
export const useApplications = (params = {}, { enabled = true } = {}) => useQuery({ queryKey: key.applications(params), queryFn: ({ signal }) => api.listApplications(params,signal), enabled });
export const useScrutinyQueue = (params = {}) => useQuery({ queryKey: key.scrutiny(params), queryFn: ({ signal }) => api.listScrutinyQueue(params,signal) });
export const useAdmissionApplication = (id) => useQuery({ queryKey:key.application(id),queryFn:({signal})=>api.getApplication(id,signal),enabled:Boolean(id) });
export const useTestSessions = (params={}) => useQuery({queryKey:key.testSessions(params),queryFn:({signal})=>api.listTestSessions(params,signal)});
export const useTestSession = (id) => useQuery({queryKey:key.testSession(id),queryFn:({signal})=>api.getTestSession(id,signal),enabled:Boolean(id)});
export const useInterviews = (params={}) => useQuery({queryKey:key.interviews(params),queryFn:({signal})=>api.listInterviews(params,signal)});
export const useMeritRuns = (params={}) => useQuery({queryKey:key.meritRuns(params),queryFn:({signal})=>api.listMeritRuns(params,signal)});
export const useMeritRun = (id) => useQuery({queryKey:key.meritRun(id),queryFn:({signal})=>api.getMeritRun(id,signal),enabled:Boolean(id)});
export const useOffers = (params={}) => useQuery({queryKey:key.offers(params),queryFn:({signal})=>api.listOffers(params,signal)});
export const useSeatLedger = (id) => useQuery({queryKey:key.seatLedger(id),queryFn:({signal})=>api.fetchSeatLedger(id,signal),enabled:Boolean(id)});
export const useGrievances = (params={}) => useQuery({queryKey:key.grievances(params),queryFn:({signal})=>api.listGrievances(params,signal)});
export function useCycleMutations() {
  const invalidate = useInvalidate(['admin','admissions','cycles'], ['admin','admissions','dashboard'], ['admin','admissions','lookups']);
  return {
    create: useMutation({ mutationFn: api.createCycle, onSuccess: invalidate }),
    savePrograms: useMutation({ mutationFn: ({ id, programs }) => api.saveCyclePrograms(id, programs), onSuccess: invalidate }),
    transition: useMutation({ mutationFn: ({ id, action }) => api.transitionCycle(id, action), onSuccess: invalidate }),
  };
}
export function useAdmissionsSetupMutations(resource) {
  const invalidate = useInvalidate(key.setup(resource), ['admin','admissions','lookups']);
  return {
    save: useMutation({ mutationFn: api.saveSetup, onSuccess: invalidate }),
    remove: useMutation({ mutationFn: ({ id }) => api.deleteSetup(resource,id), onSuccess: invalidate }),
  };
}
export function useLeadMutations() {
  const invalidate = useInvalidate(['admin','admissions','leads']);
  return {
    create: useMutation({ mutationFn: api.createLead, onSuccess: invalidate }),
    update: useMutation({ mutationFn: ({ id, body }) => api.updateLead(id,body), onSuccess: invalidate }),
  };
}
export function useApplicationMutations() {
  const invalidate=useInvalidate(['admin','admissions','applications'],['admin','admissions','application'],['admin','admissions','scrutiny'],['admin','admissions','dashboard'],['admin','admissions','offers']);
  return {
    action:useMutation({mutationFn:({id,action,body})=>api.applicationAction(id,action,body),onSuccess:invalidate}),
    verifyDocument:useMutation({mutationFn:({id,docId,body})=>api.verifyApplicationDocument(id,docId,body),onSuccess:invalidate}),
    createWalkIn:useMutation({mutationFn:api.createWalkInApplication,onSuccess:invalidate}),
    payChallan:useMutation({mutationFn:({id,body})=>api.payChallan(id,body),onSuccess:invalidate}),
  };
}
/** AD15 — a complaint from the public tracking page; the tracked application is read again. */
export function useRaiseComplaint(identity) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (body) => api.raiseComplaint({ ...identity, ...body }), onSuccess: () => client.invalidateQueries({ queryKey: ['public', 'track'] }) });
}
export function useAdmissionsOperations() {
  const invalidate=useInvalidate(['admin','admissions']);
  return {
    createTest:useMutation({mutationFn:api.createTestSession,onSuccess:invalidate}),
    allocate:useMutation({mutationFn:api.allocateTestCandidates,onSuccess:invalidate}),
    rollSlips:useMutation({mutationFn:api.publishRollSlips,onSuccess:invalidate}),
    marks:useMutation({mutationFn:({id,rows})=>api.saveTestMarks(id,rows),onSuccess:invalidate}),
    verifyMarks:useMutation({mutationFn:api.verifyTestMarks,onSuccess:invalidate}),
    publishResults:useMutation({mutationFn:api.publishTestResults,onSuccess:invalidate}),
    createInterviews:useMutation({mutationFn:api.createInterviews,onSuccess:invalidate}),
    interviewScores:useMutation({mutationFn:({id,criteria})=>api.saveInterviewScores(id,criteria),onSuccess:invalidate}),
    runMerit:useMutation({mutationFn:api.runMerit,onSuccess:invalidate}),
    publishMerit:useMutation({mutationFn:api.publishMeritRun,onSuccess:invalidate}),
    issue:useMutation({mutationFn:api.issueOffers,onSuccess:invalidate}),
    payChallan:useMutation({mutationFn:({id,body})=>api.payChallan(id,body),onSuccess:invalidate}),
    offerAction:useMutation({mutationFn:({id,action,body})=>api.updateOffer(id,action,body),onSuccess:invalidate}),
    recordGrievance:useMutation({mutationFn:api.recordGrievance,onSuccess:invalidate}),
    respondGrievance:useMutation({mutationFn:({id,body})=>api.respondGrievance(id,body),onSuccess:invalidate}),
  };
}
