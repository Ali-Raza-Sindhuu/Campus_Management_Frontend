export type ReviewStatus = "Draft" | "Self Assessment" | "Manager Review" | "Calibration" | "Completed" | "Overdue";
export type GoalStatus = "Not Started" | "In Progress" | "At Risk" | "Completed";
export type Rating = 1 | 2 | 3 | 4 | 5;
export interface PerformanceCycle {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dueDate: string;
  status: "Planning" | "Active" | "Calibration" | "Closed";
  participants: number;
  completed: number;
}
export interface PerformanceReview {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  designation: string;
  manager: string;
  cycleId: string;
  status: ReviewStatus;
  selfRating: Rating | null;
  managerRating: Rating | null;
  dueDate: string;
  lastUpdated: string;
}
export interface Goal {
  id: string;
  employeeId: string;
  employeeName: string;
  title: string;
  category: string;
  target: string;
  progress: number;
  status: GoalStatus;
  dueDate: string;
}
export interface Competency {
  id: string;
  name: string;
  category: string;
  description: string;
  weight: number;
}
export interface Feedback {
  id: string;
  from: string;
  to: string;
  relationship: "Manager" | "Peer" | "Direct Report" | "Self";
  date: string;
  visibility: "Shared" | "Confidential";
  strengths: string;
  improvement: string;
}
export interface DevelopmentPlan {
  id: string;
  employeeId: string;
  employeeName: string;
  objective: string;
  activity: string;
  owner: string;
  targetDate: string;
  status: "Planned" | "In Progress" | "Completed";
}
