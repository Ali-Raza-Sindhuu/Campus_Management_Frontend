import { combineReducers, configureStore, createAction, type UnknownAction } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import erp from "./erpSlice";
import admissions from "./admissionsSlice";
import sis from "./sisSlice";
import org, { initialOrgState } from "./orgSlice";
import batches from "./batchSlice";
import hr, { reconcileTemporaryHrPeople, type Person } from "./hrSlice";
import lms from "./lmsSlice";
import library from "./librarySlice";
import dues from "./duesSlice";
import degrees from "./degreeSlice";
import programMaster from "./programMasterSlice";
import sections from "./sectionSlice";
import institution from "./institutionSlice";
import academicSessions from "./academicSessionsSlice";
import grading from "./gradingSlice";
import timetable from "./timetableSlice";
import admissionManagement from "./admissionManagementSlice";
import sisRecords from "./sisRecordsSlice";
import sisEnrollment from "./sisEnrollmentSlice";
import sisAcademicRecords from "./sisAcademicRecordsSlice";
import sisProgression from "./sisProgressionSlice";
import sisAttendance from "./sisAttendanceSlice";
import sisOperations from "./sisOperationsSlice";
import finance from "./financeSlice";
import financeWorkspace from "@/apps/finance/store/financeWorkspaceSlice";

const reducer = combineReducers({ erp, admissions, sis, hr, lms, library, dues, org, batches, degrees, programMaster, sections, institution, academicSessions, grading, timetable, admissionManagement, sisRecords, sisEnrollment, sisAcademicRecords, sisProgression, sisAttendance, sisOperations, financeWorkspace, finance });
type AppState = ReturnType<typeof reducer>;
export const hydrateModuleWorkspace = createAction<Partial<AppState>>("moduleWorkspace/hydrate");
const rootReducer = (state: AppState | undefined, action: UnknownAction): AppState => {
  const next = reducer(state, action);
  return hydrateModuleWorkspace.match(action) ? { ...next, ...action.payload } : next;
};
type StoredState = Partial<AppState> & {
  [key: string]: unknown;
};

const readStoredState = (): StoredState | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    const parsed = JSON.parse(window.localStorage.getItem("northbridge-campus-erp-standalone-v1") || "null") as (StoredState & { finance?: unknown }) | undefined;
    if (parsed && "finance" in parsed) delete parsed.finance;
    if (parsed) {
      for (const key of ["erp", "org", "batches", "degrees", "programMaster", "sections", "institution", "academicSessions", "grading", "timetable", "sis", "sisRecords", "sisEnrollment", "sisAcademicRecords", "sisProgression", "sisAttendance", "sisOperations", "admissions", "admissionManagement"]) {
        delete parsed[key];
      }
      if (parsed.hr && typeof parsed.hr === "object") {
        parsed.hr = reconcileTemporaryHrPeople(parsed.hr as { people?: Person[]; assign?: Record<string, string> });
      }
    }
    return parsed;
  } catch {
    return undefined;
  }
};

const stored = readStoredState();
const preloadedState = stored ? { ...stored } : undefined;

export function emptyModuleWorkspaceState(): Partial<AppState> {
  const initial = reducer(undefined, { type: "@@moduleWorkspace/init" });
  return {
    erp: { ...initial.erp, session: "", campus: "", programs: [], courses: [], scheme: {}, calendar: { admissionsOpen: "", classesCommence: "", addDropDeadline: "", midtermWeek: "", finalExams: "" }, policy: { minAttendance: 0, probationCGPA: 0 } },
    org: { ...initialOrgState, faculties: [], depts: [], buildings: [], blocks: [], services: [], rooms: [] },
    batches: { list: [] },
    degrees: { list: [] },
    programMaster: { list: [] },
    sections: { list: [] },
    institution: { name: "", shortName: "", code: "", type: "", email: "", phone: "", website: "", address: "", city: "", country: "", status: "Active" },
    academicSessions: { list: [], activeSessionId: "" },
    grading: { scaleName: "", bands: [], policy: { minAttendance: 0, probationCGPA: 0, maximumCGPA: 0, maximumSemesterCredits: 0, repeatPolicy: "Highest attempt", rounding: 2 } },
    timetable: { entries: [] },
    sis: { section: {}, enrol: {}, sessions: [] },
    sisRecords: { records: [] },
    sisEnrollment: { offerings: [], registrations: [] },
    sisAcademicRecords: { records: [] },
    sisProgression: { events: [] },
    sisAttendance: { records: [], minimumAttendancePercent: null },
    sisOperations: { documents: [], disciplineCases: [], graduationRequirements: [], clearances: [], graduationApplications: [], studentNumberPrefix: "" },
  };
}

const workspaceStateFor = (state: Partial<AppState>, keys: readonly (keyof AppState)[]): Partial<AppState> =>
  Object.fromEntries(keys.map((key) => [key, state[key]])) as Partial<AppState>;

export function emptyAcademicWorkspaceState(): Partial<AppState> {
  const state = emptyModuleWorkspaceState();
  return workspaceStateFor(state, ["erp", "org", "batches", "degrees", "programMaster", "sections", "institution", "academicSessions", "grading", "timetable"]);
}

export function emptySisWorkspaceState(): Partial<AppState> {
  const state = emptyModuleWorkspaceState();
  return workspaceStateFor(state, ["sis", "sisRecords", "sisEnrollment", "sisAcademicRecords", "sisProgression", "sisAttendance", "sisOperations"]);
}

export const store = configureStore({ reducer: rootReducer as typeof reducer, preloadedState: preloadedState as Partial<AppState> | undefined });
if (typeof window !== "undefined") store.subscribe(() => {
  try {
    const state = { ...store.getState() } as Partial<AppState>;
    for (const key of ["erp", "org", "batches", "degrees", "programMaster", "sections", "institution", "academicSessions", "grading", "timetable", "sis", "sisRecords", "sisEnrollment", "sisAcademicRecords", "sisProgression", "sisAttendance", "sisOperations", "admissions", "admissionManagement"]) {
      delete state[key as keyof AppState];
    }
    window.localStorage.setItem("northbridge-campus-erp-standalone-v1", JSON.stringify(state));
  } catch { /* storage is optional */ }
});
export type RootState = ReturnType<typeof store.getState>;
export const useAppDispatch = () => useDispatch<typeof store.dispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
export const useReadOnly = () => !["Super Admin", "Academic Manager", "Academic Officer", "Faculty Dean", "Department Head"].includes(useAppSelector((s) => s.erp.role));
export const useFinanceReadOnly = () => !["Super Admin", "Finance Officer"].includes(useAppSelector((s) => s.erp.role));
