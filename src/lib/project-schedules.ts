export interface ScheduleBaselinePoint {
  weekNumber: number;
  name: string;
  month: string;
  startShort: string;
  endShort: string;
  period: string;
  endDate: string;
  weeklyTarget: number;
  targetPercent: number;
}

export interface ScheduleWorkItem {
  code: string;
  name: string;
  cost: number | null;
  weight: number | null;
  /** Peta nomor minggu (1–N) -> bobot mingguan (%) */
  schedule: Record<number, number>;
}

export interface ScheduleMonthGroup {
  label: string;
  colSpan: number;
}

export interface ProjectCategoryProgress {
  code: string;
  name: string;
  weight: number;
  completionPercent: number;
  detail: string;
}

export interface ProjectScheduleConfig {
  key: "rodamas" | "pendopo";
  fullName: string;
  totalCost: number;
  finishLabel: string;
  monthGroups: ScheduleMonthGroup[];
  baseline: ScheduleBaselinePoint[];
  workItems: ScheduleWorkItem[];
  categoryTitle: string;
  categorySubtitle: string;
  categoryProgress: ProjectCategoryProgress[];
}

export const RODAMAS_SCHEDULE_CONFIG: ProjectScheduleConfig = {
  key: "rodamas",
  fullName: "Perbaikan Kantor Roda Mas",
  totalCost: 392245437.96,
  finishLabel: "16 Feb 2027",
  monthGroups: [
    { label: "NOVEMBER", colSpan: 2 },
    { label: "DESEMBER", colSpan: 4 },
    { label: "JANUARI", colSpan: 4 },
    { label: "FEBRUARI", colSpan: 4 },
  ],
  baseline: [
    { weekNumber: 1, name: "Minggu 1", month: "NOVEMBER", startShort: "16/11/26", endShort: "22/11/26", period: "16–22 Nov 2026", endDate: "2026-11-22", weeklyTarget: 0.67, targetPercent: 0.67 },
    { weekNumber: 2, name: "Minggu 2", month: "NOVEMBER", startShort: "23/11/26", endShort: "29/11/26", period: "23–29 Nov 2026", endDate: "2026-11-29", weeklyTarget: 1.33, targetPercent: 2.0 },
    { weekNumber: 3, name: "Minggu 3", month: "DESEMBER", startShort: "30/11/26", endShort: "06/12/26", period: "30 Nov–06 Des 2026", endDate: "2026-12-06", weeklyTarget: 4.48, targetPercent: 6.48 },
    { weekNumber: 4, name: "Minggu 4", month: "DESEMBER", startShort: "07/12/26", endShort: "13/12/26", period: "07–13 Des 2026", endDate: "2026-12-13", weeklyTarget: 6.83, targetPercent: 13.31 },
    { weekNumber: 5, name: "Minggu 5", month: "DESEMBER", startShort: "14/12/26", endShort: "20/12/26", period: "14–20 Des 2026", endDate: "2026-12-20", weeklyTarget: 6.83, targetPercent: 20.14 },
    { weekNumber: 6, name: "Minggu 6", month: "DESEMBER", startShort: "21/12/26", endShort: "27/12/26", period: "21–27 Des 2026", endDate: "2026-12-27", weeklyTarget: 8.67, targetPercent: 28.82 },
    { weekNumber: 7, name: "Minggu 7", month: "JANUARI", startShort: "28/12/26", endShort: "03/01/27", period: "28 Des 2026–03 Jan 2027", endDate: "2027-01-03", weeklyTarget: 8.67, targetPercent: 37.49 },
    { weekNumber: 8, name: "Minggu 8", month: "JANUARI", startShort: "04/01/27", endShort: "10/01/27", period: "04–10 Jan 2027", endDate: "2027-01-10", weeklyTarget: 13.2, targetPercent: 50.7 },
    { weekNumber: 9, name: "Minggu 9", month: "JANUARI", startShort: "11/01/27", endShort: "17/01/27", period: "11–17 Jan 2027", endDate: "2027-01-17", weeklyTarget: 11.36, targetPercent: 62.06 },
    { weekNumber: 10, name: "Minggu 10", month: "JANUARI", startShort: "18/01/27", endShort: "24/01/27", period: "18–24 Jan 2027", endDate: "2027-01-24", weeklyTarget: 13.69, targetPercent: 75.75 },
    { weekNumber: 11, name: "Minggu 11", month: "FEBRUARI", startShort: "25/01/27", endShort: "31/01/27", period: "25–31 Jan 2027", endDate: "2027-01-31", weeklyTarget: 6.19, targetPercent: 81.94 },
    { weekNumber: 12, name: "Minggu 12", month: "FEBRUARI", startShort: "01/02/27", endShort: "07/02/27", period: "01–07 Feb 2027", endDate: "2027-02-07", weeklyTarget: 5.71, targetPercent: 87.65 },
    { weekNumber: 13, name: "Minggu 13", month: "FEBRUARI", startShort: "08/02/27", endShort: "14/02/27", period: "08–14 Feb 2027", endDate: "2027-02-14", weeklyTarget: 6.18, targetPercent: 93.82 },
    { weekNumber: 14, name: "Minggu 14", month: "FEBRUARI", startShort: "15/02/27", endShort: "16/02/27", period: "15–16 Feb 2027", endDate: "2027-02-16", weeklyTarget: 6.18, targetPercent: 100.0 },
  ],
  workItems: [
    { code: "A", name: "Pekerjaan Persiapan", cost: null, weight: null, schedule: {} },
    { code: "B", name: "Pekerjaan Perbaikan Atap", cost: 119677714.22, weight: 30.51, schedule: { 3: 3.81, 4: 3.81, 5: 3.81, 6: 3.81, 7: 3.81, 8: 3.81, 9: 3.81, 10: 3.81 } },
    { code: "C", name: "Pekerjaan Perbaikan Dinding", cost: 47358508.89, weight: 12.07, schedule: { 4: 3.02, 5: 3.02, 6: 3.02, 7: 3.02 } },
    { code: "D", name: "Pekerjaan Langit - Langit (Plafond)", cost: 49030508.42, weight: 12.5, schedule: { 8: 4.17, 9: 4.17, 10: 4.17 } },
    { code: "E", name: "Pekerjaan Penambahan Ring Balok", cost: 10459400.14, weight: 2.67, schedule: { 1: 0.67, 2: 1.33, 3: 0.67 } },
    { code: "F", name: "Pekerjaan Perbaikan Penutup Lantai", cost: 27388360.82, weight: 6.98, schedule: { 10: 2.33, 11: 2.33, 12: 2.33 } },
    { code: "G", name: "Pekerjaan Pintu dan Jendela", cost: 66342527.59, weight: 16.91, schedule: { 8: 3.38, 9: 3.38, 10: 3.38, 11: 3.38, 12: 3.38 } },
    { code: "H", name: "Pekerjaan Instalasi Listrik", cost: 21670035.64, weight: 5.52, schedule: { 6: 1.84, 7: 1.84, 8: 1.84 } },
    { code: "I", name: "Pekerjaan Perbaikan Penghawaan", cost: 48450000.0, weight: 12.35, schedule: { 13: 6.18, 14: 6.18 } },
    { code: "J", name: "Pekerjaan Perbaikan Sanitair dan Plumbing", cost: 1868382.23, weight: 0.48, schedule: { 11: 0.48 } },
  ],
  categoryTitle: "Capaian per Pekerjaan",
  categorySubtitle: "Sumber: Laporan Minggu 5 PDF (total capaian 31,91%)",
  categoryProgress: [
    { code: "E", name: "Penambahan Ring Balok", weight: 2.67, completionPercent: 100, detail: "Penulangan, bekisting & beton selesai 100%." },
    { code: "B", name: "Perbaikan Atap", weight: 30.51, completionPercent: 80, detail: "Rangka C75 & reng baja ringan 100%; penutup atap galvalum & lisplank belum." },
    { code: "C", name: "Perbaikan Dinding", weight: 12.07, completionPercent: 31, detail: "Plesteran 100%, acian 65%, pengikisan 55%; cat & roster belum." },
    { code: "J", name: "Sanitair & Plumbing", weight: 0.48, completionPercent: 15, detail: "Pipa PVC 1/2\" 11,25 m' & 1 kran terpasang; closet jongkok belum." },
    { code: "H", name: "Instalasi Listrik", weight: 5.52, completionPercent: 10, detail: "Stop kontak 7 titik & AC 1 titik; lampu, saklar & MCB belum." },
    { code: "D", name: "Langit-Langit (Plafond)", weight: 12.5, completionPercent: 0, detail: "Sesuai jadwal mulai Minggu 8 (04 Jan 2027)." },
    { code: "F", name: "Penutup Lantai", weight: 6.98, completionPercent: 0, detail: "Sesuai jadwal mulai Minggu 10 (18 Jan 2027)." },
    { code: "G", name: "Pintu dan Jendela", weight: 16.91, completionPercent: 0, detail: "Sesuai jadwal mulai Minggu 8 (04 Jan 2027)." },
    { code: "I", name: "Perbaikan Penghawaan (AC)", weight: 12.35, completionPercent: 0, detail: "Sesuai jadwal mulai Minggu 13 (08 Feb 2027)." },
  ],
};

export const PENDOPO_SCHEDULE_CONFIG: ProjectScheduleConfig = {
  key: "pendopo",
  fullName: "Pendopo Ki Ageng Pemanahan — Ethos Purwokerto",
  totalCost: 1151040340.0,
  finishLabel: "Feb 2027 (W12)",
  monthGroups: [
    { label: "DESEMBER", colSpan: 4 },
    { label: "JANUARI", colSpan: 4 },
    { label: "FEBRUARI", colSpan: 4 },
  ],
  baseline: [
    { weekNumber: 1, name: "Minggu 1", month: "DESEMBER", startShort: "W1", endShort: "Des", period: "Desember W1", endDate: "2026-12-07", weeklyTarget: 11.32, targetPercent: 11.32 },
    { weekNumber: 2, name: "Minggu 2", month: "DESEMBER", startShort: "W2", endShort: "Des", period: "Desember W2", endDate: "2026-12-14", weeklyTarget: 10.98, targetPercent: 22.3 },
    { weekNumber: 3, name: "Minggu 3", month: "DESEMBER", startShort: "W3", endShort: "Des", period: "Desember W3", endDate: "2026-12-21", weeklyTarget: 11.34, targetPercent: 33.64 },
    { weekNumber: 4, name: "Minggu 4", month: "DESEMBER", startShort: "W4", endShort: "Des", period: "Desember W4", endDate: "2026-12-28", weeklyTarget: 11.61, targetPercent: 45.25 },
    { weekNumber: 5, name: "Minggu 5", month: "JANUARI", startShort: "W5", endShort: "Jan", period: "Januari W1", endDate: "2027-01-04", weeklyTarget: 11.9, targetPercent: 57.15 },
    { weekNumber: 6, name: "Minggu 6", month: "JANUARI", startShort: "W6", endShort: "Jan", period: "Januari W2", endDate: "2027-01-11", weeklyTarget: 11.63, targetPercent: 68.78 },
    { weekNumber: 7, name: "Minggu 7", month: "JANUARI", startShort: "W7", endShort: "Jan", period: "Januari W3", endDate: "2027-01-18", weeklyTarget: 13.89, targetPercent: 82.67 },
    { weekNumber: 8, name: "Minggu 8", month: "JANUARI", startShort: "W8", endShort: "Jan", period: "Januari W4", endDate: "2027-01-25", weeklyTarget: 10.53, targetPercent: 93.19 },
    { weekNumber: 9, name: "Minggu 9", month: "FEBRUARI", startShort: "W9", endShort: "Feb", period: "Februari W1", endDate: "2027-02-01", weeklyTarget: 1.7, targetPercent: 94.9 },
    { weekNumber: 10, name: "Minggu 10", month: "FEBRUARI", startShort: "W10", endShort: "Feb", period: "Februari W2", endDate: "2027-02-08", weeklyTarget: 1.7, targetPercent: 96.6 },
    { weekNumber: 11, name: "Minggu 11", month: "FEBRUARI", startShort: "W11", endShort: "Feb", period: "Februari W3", endDate: "2027-02-15", weeklyTarget: 1.7, targetPercent: 98.3 },
    { weekNumber: 12, name: "Minggu 12", month: "FEBRUARI", startShort: "W12", endShort: "Feb", period: "Februari W4", endDate: "2027-02-22", weeklyTarget: 1.7, targetPercent: 100.0 },
  ],
  workItems: [
    {
      code: "A",
      name: "Pekerjaan Persiapan",
      cost: 14000000.0,
      weight: 1.22,
      schedule: { 1: 0.66, 2: 0.05, 3: 0.05, 4: 0.05, 5: 0.05, 6: 0.05, 7: 0.05, 8: 0.05, 9: 0.05, 10: 0.05, 11: 0.05, 12: 0.05 },
    },
    {
      code: "B",
      name: "Pekerjaan Pondasi",
      cost: 96465340.0,
      weight: 8.38,
      schedule: { 1: 0.19, 2: 0.46, 3: 0.81, 4: 0.45, 5: 0.75, 6: 2.36, 7: 3.37 },
    },
    {
      code: "C",
      name: "Pekerjaan Kayu & Atap",
      cost: 964575000.0,
      weight: 83.8,
      schedule: { 1: 10.48, 2: 10.48, 3: 10.48, 4: 10.48, 5: 10.48, 6: 10.48, 7: 10.48, 8: 10.48 },
    },
    {
      code: "D",
      name: "Upah Pekerja (Install & Finishing)",
      cost: 76000000.0,
      weight: 6.6,
      schedule: { 9: 1.65, 10: 1.65, 11: 1.65, 12: 1.65 },
    },
  ],
  categoryTitle: "Porsi & Target Pekerjaan (s.d. W2)",
  categorySubtitle: "Rincian PDF tidak mencetak capaian per item; bar menampilkan rencana s.d. W2 (total capaian W2: 21,85%)",
  categoryProgress: [
    {
      code: "A",
      name: "Pekerjaan Persiapan",
      weight: 1.22,
      completionPercent: 58,
      detail: "Pengukuran, mob-demob, direksi keet & gudang di W1; manajemen & kebersihan berjalan W1–W12.",
    },
    {
      code: "C",
      name: "Pekerjaan Kayu & Atap",
      weight: 83.8,
      completionPercent: 25,
      detail: "Bobot terbesar (Rp 964,57 jt). Dokumentasi PDF: tebang/potong/belah kayu jati & pre-order papan atap sirap.",
    },
    {
      code: "B",
      name: "Pekerjaan Pondasi",
      weight: 8.38,
      completionPercent: 8,
      detail: "Dokumentasi PDF: galian & pembesian. W2: uruk pasir, lantai kerja & pembesian footplat; W3: cor footplat & pedestal.",
    },
    {
      code: "D",
      name: "Upah Pekerja (Install & Finishing)",
      weight: 6.6,
      completionPercent: 0,
      detail: "Sesuai jadwal mulai W9–W12 (Februari 2027).",
    },
  ],
};

export function getProjectScheduleConfig(
  projectName: string
): ProjectScheduleConfig | null {
  const normalized = projectName.toLowerCase().replace(/\s+/g, "");
  if (normalized.includes("rodamas")) return RODAMAS_SCHEDULE_CONFIG;
  if (normalized.includes("pendopo")) return PENDOPO_SCHEDULE_CONFIG;
  return null;
}

export function getScheduledWorkForWeek(
  config: ProjectScheduleConfig,
  weekNumber: number
) {
  return config.workItems
    .filter((item) => item.schedule[weekNumber] !== undefined)
    .map((item) => ({
      code: item.code,
      name: item.name,
      weeklyWeight: item.schedule[weekNumber],
    }));
}
