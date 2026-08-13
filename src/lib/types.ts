export type Role = "admin" | "member";

export type ProjectStatus = "Proposal" | "Active" | "On Hold" | "Completed";
export type TaskPriority = "Low" | "Med" | "High";
export type TaskStatus = "To Do" | "In Progress" | "Done";
export type InvoiceStatus = "Draft" | "Sent" | "Paid" | "Overdue";
export type Currency = "USD" | "NGN" | "GBP" | "EUR" | "KES";
export type NoteCategory =
  | "SOP"
  | "Note"
  | "Meeting notes"
  | "Template"
  | "Client intel";

export interface Department {
  id: string;
  name: string;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  title: string | null;
  focus_areas: string[] | null;
  active: boolean;
  department_id: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  client: string;
  status: ProjectStatus;
  lead_id: string | null;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  department_id: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

// Only ever fetched by/for admins — see project_financials RLS policy.
export interface ProjectFinancials {
  project_id: string;
  contract_value: number | null;
  currency: Currency | null;
  updated_at: string;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
}

export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  due_date: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  workstream: string | null;
  is_deliverable: boolean;
  completed_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface WorkplanImport {
  id: string;
  project_id: string;
  file_name: string;
  storage_path: string;
  uploaded_by: string;
  uploaded_at: string;
  mode: "add" | "replace_unstarted";
}

export interface Meeting {
  id: string;
  title: string;
  date: string;
  start_time: string | null;
  location: string | null;
  agenda: string | null;
  project_id: string | null;
  created_by: string;
  created_at: string;
}

export interface MeetingAttendee {
  id: string;
  meeting_id: string;
  user_id: string | null;
  external_name: string | null;
}

export interface Invoice {
  id: string;
  number: string;
  client: string;
  project_id: string | null;
  amount: number;
  currency: Currency;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  description: string | null;
  created_by: string;
  created_at: string;
}

export interface Expense {
  id: string;
  description: string;
  category: string;
  amount: number;
  currency: Currency;
  date: string;
  created_by: string;
  created_at: string;
}

export interface Goal {
  id: string;
  title: string;
  metric_unit: string;
  target: number;
  current_value: number;
  quarter: string;
  owner_id: string | null;
  created_by: string;
  created_at: string;
}

export interface Note {
  id: string;
  title: string;
  category: NoteCategory;
  body: string;
  author_id: string;
  created_at: string;
  updated_at: string;
}

export interface ExtractedActivity {
  workstream: string | null;
  activity_title: string;
  description: string | null;
  suggested_assignee_name: string | null;
  start_date: string | null;
  due_date: string | null;
  deliverable: boolean;
  priority: TaskPriority;
}
