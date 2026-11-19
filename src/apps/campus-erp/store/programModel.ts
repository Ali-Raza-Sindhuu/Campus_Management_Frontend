import type { Program as LegacyProgram } from "./erpSlice";

export const STUDY_MODES = ["Regular", "Morning", "Evening", "Weekend", "Distance Learning", "Online"] as const;
export type StudyMode = (typeof STUDY_MODES)[number];
export type ProgramStatus = "Active" | "Inactive";

export interface AcademicProgram {
  id: string;
  code: string;
  name: string;
  shortName: string;
  facultyId: string;
  departmentId: string;
  degreeId: string;
  hecCode: string;
  academicLevel: string;
  totalCreditHours: number;
  durationYears: number;
  totalSemesters: number;
  studyMode: StudyMode;
  eligibility: string;
  minimumPercentage: number;
  allowedShifts: string[];
  maximumIntake: number;
  description: string;
  status: ProgramStatus;
  createdAt: number;
  updatedAt: number;
}

export type ProgramMaster = AcademicProgram;
export type DepartmentReference = { code: string; facultyId: string };

const degreeIdForLevel = (level: string): string => {
  const normalized = level.toUpperCase();
  if (normalized.includes("PHD")) return "DG-PHD";
  if (normalized.includes("MPHIL")) return "DG-MPHIL";
  if (normalized.includes("MS") || normalized.includes("MBA")) return "DG-MS";
  return "DG-BS";
};

const studyModeForShifts = (shifts: string[]): StudyMode => {
  if (shifts.length !== 1) return "Regular";
  const shift = shifts[0];
  return STUDY_MODES.includes(shift as StudyMode) ? shift as StudyMode : "Regular";
};

export function fromLegacyProgram(
  program: LegacyProgram,
  departments: DepartmentReference[] = [],
  existing?: Partial<AcademicProgram>,
): AcademicProgram {
  const departmentId = existing?.departmentId || program.dept;
  const department = departments.find((item) => item.code === departmentId);
  const semesters = existing?.totalSemesters ?? program.semesters;
  return {
    id: existing?.id || `PM-${program.code}`,
    code: program.code.trim().toUpperCase(),
    name: existing?.name || program.title,
    shortName: existing?.shortName || program.code,
    facultyId: department ? department.facultyId : existing?.facultyId || "",
    departmentId,
    degreeId: existing?.degreeId || degreeIdForLevel(program.level),
    hecCode: program.hecCode,
    academicLevel: program.level,
    totalCreditHours: program.credits,
    durationYears: existing?.durationYears ?? Math.max(1, Math.ceil(semesters / 2)),
    totalSemesters: semesters,
    studyMode: existing?.studyMode || studyModeForShifts(program.shifts),
    eligibility: program.eligibility,
    minimumPercentage: program.minPct,
    allowedShifts: [...program.shifts],
    maximumIntake: program.seats,
    description: existing?.description || "",
    status: existing?.status || "Active",
    createdAt: existing?.createdAt ?? 0,
    updatedAt: existing?.updatedAt ?? 0,
  };
}

export function toLegacyProgram(program: AcademicProgram): LegacyProgram {
  return {
    code: program.code,
    title: program.name,
    dept: program.departmentId,
    faculty: program.facultyId,
    hecCode: program.hecCode,
    level: program.academicLevel,
    credits: program.totalCreditHours,
    semesters: program.totalSemesters,
    eligibility: program.eligibility,
    minPct: program.minimumPercentage,
    shifts: [...program.allowedShifts],
    seats: program.maximumIntake,
  };
}

export function mergeProgramRecords(
  legacyPrograms: LegacyProgram[],
  masterPrograms: Partial<AcademicProgram>[],
  departments: DepartmentReference[] = [],
): AcademicProgram[] {
  const merged = new Map<string, AcademicProgram>();
  legacyPrograms.forEach((legacy) => {
    const record = fromLegacyProgram(legacy, departments);
    merged.set(record.code, record);
  });
  masterPrograms.forEach((master) => {
    const code = (master.code || "").trim().toUpperCase();
    if (!code) return;
    const legacy = legacyPrograms.find((item) => item.code.toUpperCase() === code);
    if (legacy) {
      merged.set(code, fromLegacyProgram(legacy, departments, master));
      return;
    }
    const totalSemesters = master.totalSemesters ?? 8;
    merged.set(code, {
      id: master.id || `PM-${code}`,
      code,
      name: master.name || code,
      shortName: master.shortName || code,
      facultyId: departments.some((item) => item.code === master.departmentId)
        ? departments.find((item) => item.code === master.departmentId)?.facultyId || ""
        : master.facultyId || "",
      departmentId: master.departmentId || "",
      degreeId: master.degreeId || "DG-BS",
      hecCode: master.hecCode || `HEC-${code}-01`,
      academicLevel: master.academicLevel || "BS 4-Year",
      totalCreditHours: master.totalCreditHours ?? 132,
      durationYears: master.durationYears ?? Math.max(1, Math.ceil(totalSemesters / 2)),
      totalSemesters,
      studyMode: master.studyMode || "Regular",
      eligibility: master.eligibility || "50% in HSSC or equivalent",
      minimumPercentage: master.minimumPercentage ?? 50,
      allowedShifts: master.allowedShifts?.length ? [...master.allowedShifts] : ["Morning"],
      maximumIntake: master.maximumIntake ?? 60,
      description: master.description || "",
      status: master.status || "Active",
      createdAt: master.createdAt ?? 0,
      updatedAt: master.updatedAt ?? 0,
    });
  });
  return [...merged.values()].sort((a, b) => a.code.localeCompare(b.code));
}
