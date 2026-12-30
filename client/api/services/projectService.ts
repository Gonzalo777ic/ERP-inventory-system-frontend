import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";
import type { CatalogItem, PageQuery, PageResult } from "./helpdeskService";

export type ProjectStatus = "DRAFT" | "OPEN" | "DONE" | "CANCELLED";
export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELLED";
export type TimesheetStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

export type ProjectTransition = "activate" | "complete" | "cancel";
export type TaskTransition = "start" | "complete" | "cancel";
export type TimesheetTransition = "confirm" | "cancel";

export interface Project {
  id: number;
  code: string;
  name: string;
  description: string | null;
  partnerId: number | null;
  managerUserId: number | null;
  status: ProjectStatus;
  plannedBudget: number;
  currency: string;
  plannedTaskHours: number;
  confirmedHours: number;
  confirmedBillableAmount: number;
  remainingBudget: number;
  budgetUsagePercent: number | null;
  createdAt: string;
  closedAt: string | null;
}

export interface ProjectRequest {
  code: string;
  name: string;
  description: string | null;
  partnerId: number | null;
  managerUserId: number | null;
  plannedBudget: number | null;
  currency: string | null;
}

export interface ProjectFilter extends PageQuery {
  status?: string;
  partnerId?: number;
}

export interface ProjectTask {
  id: number;
  projectId: number;
  name: string;
  description: string | null;
  status: TaskStatus;
  assigneeUserId: number | null;
  plannedHours: number;
  createdAt: string;
  closedAt: string | null;
}

export interface TaskRequest {
  name: string;
  description: string | null;
  assigneeUserId: number | null;
  plannedHours: number | null;
}

export interface Timesheet {
  id: number;
  projectId: number;
  taskId: number | null;
  employeeId: number | null;
  userId: number | null;
  workDate: string;
  hours: number;
  billableAmount: number | null;
  currency: string | null;
  description: string | null;
  status: TimesheetStatus;
  createdAt: string;
  confirmedAt: string | null;
  cancelledAt: string | null;
}

export interface TimesheetUpdateRequest {
  workDate: string;
  hours: number;
  billableAmount: number | null;
  currency: string | null;
  description: string | null;
}

export interface TimesheetCreateRequest extends TimesheetUpdateRequest {
  taskId: number | null;
  employeeId: number | null;
  userId: number | null;
}

const projectsUrl = (suffix = "") => `${storeApiBase()}/projects${suffix}`;

async function get<T>(suffix: string, params?: object): Promise<T> {
  const response = await httpStore.get<T>(projectsUrl(suffix), { params });
  return response.data;
}

async function post<T>(suffix: string, body?: object): Promise<T> {
  const response = await httpStore.post<T>(projectsUrl(suffix), body);
  return response.data;
}

async function put<T>(suffix: string, body: object): Promise<T> {
  const response = await httpStore.put<T>(projectsUrl(suffix), body);
  return response.data;
}

export const ProjectService = {
  list: (filter: ProjectFilter) => get<PageResult<Project>>("", filter),
  get: (id: number) => get<Project>(`/${id}`),
  create: (request: ProjectRequest) => post<Project>("", request),
  update: (id: number, request: ProjectRequest) => put<Project>(`/${id}`, request),
  transition: (id: number, transition: ProjectTransition) => post<Project>(`/${id}/${transition}`),
  retire: async (id: number): Promise<void> => {
    await post(`/${id}/retire`);
  },
  statuses: () => get<CatalogItem[]>("/statuses"),

  listTasks: (id: number) => get<ProjectTask[]>(`/${id}/tasks`),
  createTask: (id: number, request: TaskRequest) => post<ProjectTask>(`/${id}/tasks`, request),
  updateTask: (id: number, taskId: number, request: TaskRequest) =>
    put<ProjectTask>(`/${id}/tasks/${taskId}`, request),
  transitionTask: (id: number, taskId: number, transition: TaskTransition) =>
    post<ProjectTask>(`/${id}/tasks/${taskId}/${transition}`),

  listTimesheets: (id: number) => get<Timesheet[]>(`/${id}/timesheets`),
  createTimesheet: (id: number, request: TimesheetCreateRequest) =>
    post<Timesheet>(`/${id}/timesheets`, request),
  updateTimesheet: (id: number, timesheetId: number, request: TimesheetUpdateRequest) =>
    put<Timesheet>(`/${id}/timesheets/${timesheetId}`, request),
  transitionTimesheet: (id: number, timesheetId: number, transition: TimesheetTransition) =>
    post<Timesheet>(`/${id}/timesheets/${timesheetId}/${transition}`),
};
