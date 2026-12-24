import {
  DEFAULT_APPS_SCRIPT_URL,
  DEFAULT_INTERNAL_PIN,
  PLACEHOLDER_SCRIPT_URL,
} from "@/lib/constants";
import type {
  CreateWeekResponse,
  GetProjectsResponse,
  GetWeekDetailResponse,
  GetWeeksResponse,
  ProjectItem,
  SaveReportResponse,
  WeekPhoto,
  WeekSummary,
  WeeklyReport,
} from "@/types/project";

export function getAppsScriptUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_APPS_SCRIPT_URL ?? "")
    .trim()
    .replace(/^["']|["']$/g, "");
  if (fromEnv && fromEnv !== PLACEHOLDER_SCRIPT_URL) {
    return fromEnv;
  }
  return DEFAULT_APPS_SCRIPT_URL;
}

export function getInternalPin(): string {
  const configured = (process.env.NEXT_PUBLIC_INTERNAL_PIN ?? "").trim();
  return configured || DEFAULT_INTERNAL_PIN;
}

export function isAppsScriptConfigured(): boolean {
  const url = getAppsScriptUrl();
  if (!url || url === PLACEHOLDER_SCRIPT_URL) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export class AppsScriptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppsScriptError";
  }
}

function assertConfigured(): string {
  const url = getAppsScriptUrl();
  if (!isAppsScriptConfigured()) {
    throw new AppsScriptError(
      "NEXT_PUBLIC_APPS_SCRIPT_URL belum diisi di file .env.local."
    );
  }
  return url;
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    throw new AppsScriptError(
      `Permintaan gagal (HTTP ${res.status}). Periksa URL & izin deployment Apps Script.`
    );
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppsScriptError(
      "Respon dari Google Apps Script bukan JSON valid. Pastikan Web App di-deploy dengan akses 'Anyone'."
    );
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (record.error) {
      throw new AppsScriptError(String(record.error));
    }
    if (record.status === "error" && record.message) {
      throw new AppsScriptError(String(record.message));
    }
  }

  return data as T;
}

function normalizeReport(raw: unknown, fallbackWeek = ""): WeeklyReport | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const rencana = Number(r.rencana_persen ?? 0);
  const realisasi = Number(r.realisasi_persen ?? 0);

  return {
    minggu: String(r.minggu ?? fallbackWeek),
    rencana_persen: Number.isFinite(rencana) ? rencana : 0,
    realisasi_persen: Number.isFinite(realisasi) ? realisasi : 0,
    catatan: String(r.catatan ?? ""),
    updated_at: String(r.updated_at ?? ""),
  };
}

function normalizePhoto(raw: unknown): WeekPhoto | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  return {
    id: String(p.id ?? ""),
    name: String(p.name ?? "Foto Lapangan"),
    description: String(p.description ?? ""),
    url: String(p.url ?? ""),
  };
}

export function extractWeekNumber(name: string): number {
  const match = name.match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

export function sortWeeks(weeks: WeekSummary[]): WeekSummary[] {
  return [...weeks].sort((a, b) => {
    const numA = extractWeekNumber(a.name);
    const numB = extractWeekNumber(b.name);
    if (numA !== numB) return numA - numB;
    return a.name.localeCompare(b.name, "id", { numeric: true });
  });
}

export function suggestNextWeekName(weeks: WeekSummary[]): string {
  if (weeks.length === 0) return "Minggu 1";
  const maxNum = weeks.reduce((max, w) => {
    const n = extractWeekNumber(w.name);
    return n !== Number.MAX_SAFE_INTEGER && n > max ? n : max;
  }, 0);
  return `Minggu ${maxNum + 1}`;
}

function buildGetUrl(params: Record<string, string>): string {
  const baseUrl = assertConfigured();
  const query = new URLSearchParams(params).toString();
  return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${query}`;
}

const PROJECT_DISPLAY_ORDER = ["rodamas", "pendopo"];

function getProjectSortRank(name: string): number {
  const normalized = name.trim().toLowerCase().replace(/\s+/g, "");
  const index = PROJECT_DISPLAY_ORDER.findIndex((key) =>
    normalized.includes(key)
  );
  return index === -1 ? PROJECT_DISPLAY_ORDER.length : index;
}

export function sortProjects(projects: ProjectItem[]): ProjectItem[] {
  return [...projects].sort((a, b) => {
    const rankA = getProjectSortRank(a.name);
    const rankB = getProjectSortRank(b.name);
    if (rankA !== rankB) return rankA - rankB;
    return a.name.localeCompare(b.name, "id", { numeric: true });
  });
}

export async function fetchProjects(): Promise<ProjectItem[]> {
  const url = buildGetUrl({ action: "getProjects" });
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
  });

  const data = await parseJsonResponse<GetProjectsResponse>(res);
  const rawList = Array.isArray(data.projects) ? data.projects : [];

  const projects = sortProjects(
    rawList
      .filter((p): p is ProjectItem => Boolean(p && p.id && p.name))
      .map((p) => ({
        id: String(p.id),
        name: String(p.name),
      }))
  );

  // Jika folder induk Drive masih membungkus proyek di dalam satu subfolder "Konstruksi",
  // ambil isi subfolder tersebut agar tab langsung menampilkan Rodamas, Pendopo, dll.
  if (
    projects.length === 1 &&
    projects[0].name.trim().toLowerCase() === "konstruksi"
  ) {
    const innerUrl = buildGetUrl({
      action: "getWeeks",
      projectId: projects[0].id,
    });
    const innerRes = await fetch(innerUrl, {
      method: "GET",
      redirect: "follow",
      cache: "no-store",
    });
    const innerData = await parseJsonResponse<GetWeeksResponse>(innerRes);
    const innerList = Array.isArray(innerData.weeks) ? innerData.weeks : [];
    const unwrapped = sortProjects(
      innerList
        .filter((w) => Boolean(w && w.id && w.name))
        .map((w) => ({ id: String(w.id), name: String(w.name) }))
    );

    if (unwrapped.length > 0) {
      return unwrapped;
    }
  }

  return projects;
}

export async function fetchWeeks(projectId: string): Promise<WeekSummary[]> {
  const url = buildGetUrl({ action: "getWeeks", projectId });
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
  });

  const data = await parseJsonResponse<GetWeeksResponse>(res);
  const weeksRaw = Array.isArray(data.weeks) ? data.weeks : [];

  const normalized: WeekSummary[] = weeksRaw
    .filter((w): w is WeekSummary => Boolean(w && w.id && w.name))
    .map((w) => ({
      id: String(w.id),
      name: String(w.name),
      report: normalizeReport(w.report, String(w.name)),
    }));

  return sortWeeks(normalized);
}

export async function fetchWeekDetail(
  folderId: string
): Promise<GetWeekDetailResponse> {
  const url = buildGetUrl({ action: "getWeekDetail", folderId });
  const res = await fetch(url, {
    method: "GET",
    redirect: "follow",
    cache: "no-store",
  });

  const data = await parseJsonResponse<GetWeekDetailResponse>(res);
  const photosRaw = Array.isArray(data.photos) ? data.photos : [];

  return {
    report: normalizeReport(data.report),
    photos: photosRaw
      .map(normalizePhoto)
      .filter((p): p is WeekPhoto => p !== null),
  };
}

async function postToAppsScript<T>(payload: Record<string, unknown>): Promise<T> {
  const baseUrl = assertConfigured();

  // Kirim JSON string sebagai text/plain agar tidak memicu CORS preflight (OPTIONS)
  const res = await fetch(baseUrl, {
    method: "POST",
    redirect: "follow",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify(payload),
  });

  return parseJsonResponse<T>(res);
}

export async function createWeek(
  projectId: string,
  name: string
): Promise<CreateWeekResponse> {
  return postToAppsScript<CreateWeekResponse>({
    action: "createWeek",
    projectId,
    name: name.trim(),
  });
}

export async function saveReport(
  folderId: string,
  report: WeeklyReport
): Promise<SaveReportResponse> {
  return postToAppsScript<SaveReportResponse>({
    action: "saveReport",
    folderId,
    report,
  });
}

export interface UploadPhotoPayload {
  folderId: string;
  fileName: string;
  mimeType: string;
  base64: string;
  description: string;
}

export async function uploadPhoto(
  payload: UploadPhotoPayload
): Promise<WeekPhoto | null> {
  const res = await postToAppsScript<{ photo?: WeekPhoto; error?: string }>({
    action: "uploadPhoto",
    ...payload,
  });
  return res.photo ? normalizePhoto(res.photo) : null;
}
