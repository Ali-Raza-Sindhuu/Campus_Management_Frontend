import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { FACULTIES } from "./erpSlice";
import { temporaryHrmsIdentityFor } from "@/shared/temporaryHrmsIdentities";

export type Faculty = {
  id: string;
  code: string;
  name: string;
  shortName: string;
  deanId: string; // references a Person.id from hrSlice; "" if not yet assigned
  description: string;
  establishedDate: string; // ISO date (yyyy-mm-dd), "" if not set
  status: "Active" | "Inactive";
  createdAt: number; // used only to list the newest record first
};
export type Dept = {
  apiId?: number;
  code: string;
  name: string;
  shortName: string;
  facultyId: string; // the one faculty this department belongs to; "" while unassigned. Faculty form owns this link.
  hodId: string; // references a Person.id from hrSlice; "" if not set
  hod: string; // legacy free-text HOD name, kept only for records created before HOD became a staff link
  description: string;
  establishedDate: string; // ISO date (yyyy-mm-dd), "" if not set
  status: "Active" | "Inactive";
  createdAt: number; // used only to list the newest record first
};
export const ROOM_STATUSES = ["Available", "Under Maintenance", "Inactive"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];
// `no` (Room Number) is the record key. The fields after `equipment` are optional so rooms created before the standalone
// Rooms module (which have none of them) keep working; the Rooms page falls back to sensible defaults when they are missing.
export type CampusBuilding = { id: string; code: string; name: string; address: string; status: "Active" | "Inactive"; createdAt: number };
export type CampusBlock = { id: string; buildingId: string; code: string; name: string; floors: number; status: "Active" | "Inactive"; createdAt: number };
export type CampusService = { id: string; name: string; category: string; location: string; contact: string; status: "Available" | "Unavailable"; description: string; createdAt: number };
export type Room = {
  no: string; block: string; type: string; capacity: number; equipment: string;
  code?: string; name?: string; floor?: string; area?: number; description?: string; status?: RoomStatus; createdAt?: number;
};
// Room types offered when creating or editing a room. Legacy types below stay valid for existing records.
export const ROOM_TYPE_OPTIONS = ["Classroom", "Seminar Hall", "Laboratory", "Lecture Hall", "Conference Room", "Examination Hall", "Auditorium", "Other"];
export const ROOM_TYPES =["Seminar Hall", "Lecture Hall", "Smart Classroom", "Computer Lab", "Science Lab"];
export const EQUIPMENT = ["Projector", "Smart Board + Projector", "40 PCs + Projector", "30 PCs + Network Kit", "Lab Equipment", "Projector + PA System"];

// Rooms page groups every room type into one of these three categories.
export const ROOM_CATEGORIES = ["Seminar Hall", "Classes", "Lab"] as const;
export const categoryOf = (type: string): string =>
  type === "Seminar Hall" ? "Seminar Hall" : type === "Computer Lab" || type === "Science Lab" ? "Lab" : "Classes";

// Seed records get descending createdAt (0, -1, -2 ...) so they keep their natural order below anything created later.
let seedFac = 0, seedDept = 0;
const Fac = (id: string, code: string, name: string, shortName: string, deanId: string, description: string, establishedDate: string, status: Faculty["status"] = "Active"): Faculty =>
  ({ id, code, name, shortName, deanId, description, establishedDate, status, createdAt: -seedFac++ });
const D = (code: string, name: string, facultyId: string, hodId: string, hod = ""): Dept =>
  ({ code, name, shortName: code, facultyId, hodId, hod, description: "", establishedDate: "", status: "Active", createdAt: -seedDept++ });
const R = (no: string, block: string, type: string, capacity: number, equipment: string): Room => ({ no, block, type, capacity, equipment });
const J = "J Block (Main Academic)", IT = "IT Block", AB = "A Block (Arts & Management)", SB = "Science Block";

export const initialOrgState = {
  faculties: [
    Fac("FIT", "FIT", FACULTIES[0], "FIT", temporaryHrmsIdentityFor("DEAN").employeeId, "Computing, software and information technology programs.", "2005-09-01"),
    Fac("FMS", "FMS", FACULTIES[1], "FMS", "F5", "Business, accounting and management programs.", "2006-09-01"),
    Fac("FSSH", "FSSH", "Faculty of Social Sciences & Humanities", "FSSH", "", "Social sciences, languages and humanities programs.", "2010-09-01"),
  ] as Faculty[],
  depts: [
    D("CS", "Department of Computer Science", "FIT", temporaryHrmsIdentityFor("DEPARTMENT_HEAD").employeeId), D("SE", "Department of Software Engineering", "FIT", "F2"),
    D("AI", "Department of Artificial Intelligence", "FIT", ""), D("IT", "Department of Information Technology", "FIT", "E104"),
    D("BA", "Department of Business Administration", "FMS", "F5"), D("AF", "Department of Accounting & Finance", "FMS", "E105"),
    D("ENG", "Department of English", "FSSH", "E106"), D("MTH", "Department of Mathematics", "FSSH", "E107"),
    D("PSY", "Department of Psychology", "FSSH", "E108"),
  ] as Dept[],
  buildings: [
    { id: "BLD-MAIN", code: "MAIN", name: "Main Academic Building", address: "Main Campus", status: "Active", createdAt: -4 },
    { id: "BLD-IT", code: "IT", name: "Information Technology Building", address: "Main Campus", status: "Active", createdAt: -3 },
    { id: "BLD-ARTS", code: "ARTS", name: "Arts & Management Building", address: "Main Campus", status: "Active", createdAt: -2 },
    { id: "BLD-SCI", code: "SCI", name: "Science Building", address: "Main Campus", status: "Active", createdAt: -1 },
  ] as CampusBuilding[],
  blocks: [
    { id: "BLK-J", buildingId: "BLD-MAIN", code: "J", name: "J Block (Main Academic)", floors: 3, status: "Active", createdAt: -4 },
    { id: "BLK-IT", buildingId: "BLD-IT", code: "IT", name: "IT Block", floors: 3, status: "Active", createdAt: -3 },
    { id: "BLK-A", buildingId: "BLD-ARTS", code: "A", name: "A Block (Arts & Management)", floors: 2, status: "Active", createdAt: -2 },
    { id: "BLK-SCI", buildingId: "BLD-SCI", code: "SCI", name: "Science Block", floors: 2, status: "Active", createdAt: -1 },
  ] as CampusBlock[],
  services: [
    { id: "SVC-SEC", name: "Campus Security", category: "Safety", location: "Main Gate", contact: "Security Office", status: "Available", description: "Campus access control and security assistance.", createdAt: -5 },
    { id: "SVC-TRANS", name: "Transport Office", category: "Transport", location: "Transport Yard", contact: "Transport Office", status: "Available", description: "Student and staff transport coordination.", createdAt: -4 },
    { id: "SVC-HEALTH", name: "Health Centre", category: "Health", location: "Student Services Building", contact: "Health Centre Desk", status: "Available", description: "First aid and basic health support.", createdAt: -3 },
    { id: "SVC-CAF", name: "Cafeteria", category: "Dining", location: "Student Centre", contact: "Cafeteria Manager", status: "Available", description: "Campus food and refreshments.", createdAt: -2 },
    { id: "SVC-IT", name: "IT Helpdesk", category: "IT Support", location: "IT Building", contact: "IT Support Desk", status: "Available", description: "Campus systems and connectivity support.", createdAt: -1 },
  ] as CampusService[],
  rooms: [
    R("J-301", J, "Seminar Hall", 150, "Projector + PA System"),
    ...[120, 100, 80, 80, 60, 60].map((c, i) => R(`J-10${i + 1}`, J, "Lecture Hall", c, "Projector")),
    ...[50, 50, 40, 40].map((c, i) => R(`J-20${i + 1}`, J, "Smart Classroom", c, "Smart Board + Projector")),
    R("IT-201", IT, "Computer Lab", 40, "40 PCs + Projector"), R("IT-202", IT, "Computer Lab", 40, "40 PCs + Projector"),
    R("IT-203", IT, "Computer Lab", 30, "30 PCs + Network Kit"), R("IT-204", IT, "Smart Classroom", 45, "Smart Board + Projector"),
    R("IT-301", IT, "Computer Lab", 40, "40 PCs + Projector"), R("IT-302", IT, "Computer Lab", 35, "30 PCs + Network Kit"),
    ...[90, 70, 60, 50].map((c, i) => R(`A-10${i + 1}`, AB, "Lecture Hall", c, "Projector")),
    R("SCI-101", SB, "Science Lab", 30, "Lab Equipment"), R("SCI-102", SB, "Science Lab", 30, "Lab Equipment"), R("SCI-103", SB, "Science Lab", 30, "Lab Equipment"),
  ] as Room[],
};

const up = <T,>(list: T[], x: T, same: (a: T) => boolean) => { const i = list.findIndex(same); i >= 0 ? (list[i] = x) : list.push(x); };
const slice = createSlice({
  name: "org", initialState: initialOrgState,
  reducers: {
    replaceAcademicOrganization: (s, a: PayloadAction<{ faculties: Faculty[]; departments: Dept[] }>) => {
      s.faculties = a.payload.faculties;
      s.depts = a.payload.departments;
    },
    upsertFaculty: (s, a: PayloadAction<Faculty>) => up(s.faculties, a.payload, (f) => f.id === a.payload.id),
    // Saves the faculty and its department assignments in one step. A department can belong to only one faculty,
    // so a department already held by another faculty is never taken over here.
    saveFacultyWithDepts: (s, a: PayloadAction<{ faculty: Faculty; deptCodes: string[] }>) => {
      const { faculty, deptCodes } = a.payload, chosen = new Set(deptCodes);
      const i = s.faculties.findIndex((f) => f.id === faculty.id);
      const duplicate = s.faculties.some((f) => f.id !== faculty.id && (
        f.code.trim().toLowerCase() === faculty.code.trim().toLowerCase() ||
        f.name.trim().toLowerCase() === faculty.name.trim().toLowerCase()
      ));
      if (duplicate || !faculty.code.trim() || !faculty.name.trim() || !faculty.shortName.trim()) return;
      if (i >= 0) s.faculties[i] = { ...faculty, createdAt: s.faculties[i].createdAt }; else s.faculties.push(faculty);
      s.depts.forEach((d) => {
        if (chosen.has(d.code) && (d.facultyId === "" || d.facultyId === faculty.id) && d.status === "Active") d.facultyId = faculty.id;
        else if (d.facultyId === faculty.id && !chosen.has(d.code)) d.facultyId = "";
      });
    },
    // Deleting a faculty releases its departments (they become unassigned) rather than leaving dangling facultyId values.
    deleteFaculty: (s, a: PayloadAction<string>) => {
      if (!s.faculties.some((f) => f.id === a.payload)) return;
      s.faculties = s.faculties.filter((f) => f.id !== a.payload);
      s.depts.forEach((d) => { if (d.facultyId === a.payload) d.facultyId = ""; });
    },
    // The faculty assignment is managed from the faculty form, so editing a department keeps whatever faculty it already has.
    upsertDept: (s, a: PayloadAction<Dept>) => {
      const item = a.payload;
      const i = s.depts.findIndex((d) => d.code === item.code);
      const duplicate = s.depts.some((d) => d.code !== item.code && (
        d.code.trim().toLowerCase() === item.code.trim().toLowerCase() ||
        d.name.trim().toLowerCase() === item.name.trim().toLowerCase()
      ));
      if (duplicate || !item.code.trim() || !item.name.trim() || !item.shortName.trim()) return;
      if (i >= 0) s.depts[i] = { ...item, facultyId: s.depts[i].facultyId, createdAt: s.depts[i].createdAt };
      else s.depts.push({ ...item, facultyId: "" });
    },
    deleteDept: (s, a: PayloadAction<string>) => { s.depts = s.depts.filter((d) => d.code !== a.payload); },
    upsertBuilding: (s, a: PayloadAction<CampusBuilding>) => {
      const item = a.payload;
      const duplicate = s.buildings.some((b) => b.id !== item.id && (
        b.code.trim().toLowerCase() === item.code.trim().toLowerCase() ||
        b.name.trim().toLowerCase() === item.name.trim().toLowerCase()
      ));
      if (!item.code.trim() || !item.name.trim() || duplicate) return;
      up(s.buildings, { ...item, code: item.code.trim().toUpperCase(), name: item.name.trim() }, (b) => b.id === item.id);
    },
    deleteBuilding: (s, a: PayloadAction<string>) => {
      if (s.blocks.some((item) => item.buildingId === a.payload)) return;
      s.buildings = s.buildings.filter((item) => item.id !== a.payload);
    },
    upsertBlock: (s, a: PayloadAction<CampusBlock>) => {
      const item = a.payload;
      const duplicate = s.blocks.some((b) => b.id !== item.id && (
        (b.buildingId === item.buildingId && b.code.trim().toLowerCase() === item.code.trim().toLowerCase()) ||
        b.name.trim().toLowerCase() === item.name.trim().toLowerCase()
      ));
      if (!s.buildings.some((b) => b.id === item.buildingId) || !item.code.trim() || !item.name.trim() || !Number.isInteger(item.floors) || item.floors < 1 || duplicate) return;
      const existing = s.blocks.find((b) => b.id === item.id);
      const updated = { ...item, code: item.code.trim().toUpperCase(), name: item.name.trim() };
      if (existing && existing.name !== updated.name) {
        s.rooms.forEach((room) => { if (room.block === existing.name) room.block = updated.name; });
      }
      up(s.blocks, updated, (b) => b.id === item.id);
    },
    deleteBlock: (s, a: PayloadAction<string>) => {
      const block = s.blocks.find((item) => item.id === a.payload);
      if (!block || s.rooms.some((room) => room.block === block.name)) return;
      s.blocks = s.blocks.filter((item) => item.id !== a.payload);
    },
    upsertCampusService: (s, a: PayloadAction<CampusService>) => {
      const item = a.payload;
      if (!item.name.trim() || !item.category.trim() || !item.location.trim()) return;
      const duplicate = s.services.some((service) => service.id !== item.id && service.name.trim().toLowerCase() === item.name.trim().toLowerCase());
      if (duplicate) return;
      up(s.services, { ...item, name: item.name.trim() }, (service) => service.id === item.id);
    },
    deleteCampusService: (s, a: PayloadAction<string>) => { s.services = s.services.filter((item) => item.id !== a.payload); },
    upsertRoom: (s, a: PayloadAction<Room>) => {
      const item = a.payload;
      const duplicate = s.rooms.some((room) => room.no !== item.no && (
        room.no.trim().toLowerCase() === item.no.trim().toLowerCase() ||
        (item.code && room.code?.trim().toLowerCase() === item.code.trim().toLowerCase())
      ));
      if (!item.no.trim() || !item.block.trim() || !(item.capacity >= 10 && item.capacity <= 500) || duplicate) return;
      const index = s.rooms.findIndex((room) => room.no === item.no);
      if (index >= 0) s.rooms[index] = { ...item, createdAt: s.rooms[index].createdAt };
      else s.rooms.push(item);
    },
    deleteRoom: (s, a: PayloadAction<string>) => { s.rooms = s.rooms.filter((r) => r.no !== a.payload); },
  },
});
export const { replaceAcademicOrganization, upsertFaculty, saveFacultyWithDepts, deleteFaculty, upsertDept, deleteDept, upsertBuilding, deleteBuilding, upsertBlock, deleteBlock, upsertCampusService, deleteCampusService, upsertRoom, deleteRoom } = slice.actions;
export default slice.reducer;