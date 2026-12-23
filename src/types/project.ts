export interface ProjectItem {
  id: string;
  name: string;
}

export interface WeeklyReport {
  minggu: string;
  rencana_persen: number;
  realisasi_persen: number;
  catatan: string;
  updated_at: string;
}

export interface WeekSummary {
  id: string;
  name: string;
  report: WeeklyReport | null;
}

export interface WeekPhoto {
  id: string;
  name: string;
  description: string;
  url: string;
}

export interface GetProjectsResponse {
  projects: ProjectItem[];
}

export interface GetWeeksResponse {
  weeks: WeekSummary[];
}

export interface GetWeekDetailResponse {
  report: WeeklyReport | null;
  photos: WeekPhoto[];
}

export interface CreateWeekResponse {
  success?: boolean;
  id?: string;
  name?: string;
  week?: WeekSummary;
  error?: string;
}

export interface SaveReportResponse {
  success?: boolean;
  report?: WeeklyReport;
  error?: string;
}

export interface UploadPhotoResponse {
  success?: boolean;
  photo?: WeekPhoto;
  error?: string;
}
