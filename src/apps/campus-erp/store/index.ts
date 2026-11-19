import { combineReducers, configureStore } from "@reduxjs/toolkit";
import { TypedUseSelectorHook, useDispatch, useSelector } from "react-redux";
import erp, { DEFAULT_PROGRAMS } from "./erpSlice";
import admissions from "./admissionsSlice";
import sis from "./sisSlice";
import org, { initialOrgState } from "./orgSlice";
import batches from "./batchSlice";
import hr from "./hrSlice";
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
import { mergeProgramRecords, toLegacyProgram } from "./programModel";

const reducer = combineReducers({ erp, admissions, sis, hr, lms, library, dues, org, batches, degrees, programMaster, sections, institution, academicSessions, grading, timetable, admissionManagement, sisRecords, sisEnrollment, sisAcademicRecords, sisProgression, sisAttendance, sisOperations, financeWorkspace, finance });
type AppState = ReturnType<typeof reducer>;
type StoredState = Partial<AppState> & {
  erp?: Partial<AppState["erp"]>;
  org?: Partial<AppState["org"]>;
  programMaster?: Partial<AppState["programMaster"]>;
};

const readStoredState = (): StoredState | undefined => {
  if (typeof window === "undefined") return undefined;
  try {
    const parsed = JSON.parse(window.localStorage.getItem("northbridge-campus-erp-standalone-v1") || "null") as (StoredState & { finance?: unknown }) | undefined;
    if (parsed && "finance" in parsed) delete parsed.finance;
    return parsed;
  } catch {
    return undefined;
  }
};

const stored = readStoredState();
const legacyPrograms = Array.isArray(stored?.erp?.programs) ? stored.erp.programs : DEFAULT_PROGRAMS;
const storedMasterPrograms = Array.isArray(stored?.programMaster?.list) ? stored.programMaster.list : [];
const masterPrograms = Array.isArray(stored?.programMaster?.list) ? storedMasterPrograms : [];
const departments = stored?.org?.depts ?? [];
const canonicalPrograms = mergeProgramRecords(legacyPrograms, masterPrograms, departments);

const preloadedState = stored
  ? {
      ...stored,
      org: { ...initialOrgState, ...stored.org, buildings: stored.org?.buildings ?? initialOrgState.buildings, blocks: stored.org?.blocks ?? initialOrgState.blocks, services: stored.org?.services ?? initialOrgState.services },
      erp: { ...stored.erp, programs: canonicalPrograms.map(toLegacyProgram) },
      programMaster: { ...stored.programMaster, list: canonicalPrograms },
    }
  : masterPrograms.length
    ? {
        erp: { programs: canonicalPrograms.map(toLegacyProgram) },
        programMaster: { list: canonicalPrograms },
      }
    : undefined;

export const store = configureStore({ reducer, preloadedState: preloadedState as Partial<AppState> | undefined });
if (typeof window !== "undefined") store.subscribe(() => { try { window.localStorage.setItem("northbridge-campus-erp-standalone-v1", JSON.stringify(store.getState())); } catch { /* storage is optional */ } });
export type RootState = ReturnType<typeof store.getState>;
export const useAppDispatch = () => useDispatch<typeof store.dispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;
export const useReadOnly = () => useAppSelector((s) => s.erp.role) !== "Super Admin";
export const useFinanceReadOnly = () => !["Super Admin", "Finance Officer"].includes(useAppSelector((s) => s.erp.role));
