import { createSlice, PayloadAction } from "@reduxjs/toolkit";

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

export const initialOrgState = {
  faculties: [] as Faculty[],
  depts: [] as Dept[],
  buildings: [] as CampusBuilding[],
  blocks: [] as CampusBlock[],
  services: [] as CampusService[],
  rooms: [] as Room[],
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