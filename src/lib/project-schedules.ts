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
  /** Menandai baris header grup (A, B, C, D) pada tabel rinci */
  isGroup?: boolean;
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
  weightDecimals?: number;
  monthGroups: ScheduleMonthGroup[];
  baseline: ScheduleBaselinePoint[];
  /** Baris kategori utama (dipakai untuk Ringkasan / Fokus Pengecekan) */
  workItems: ScheduleWorkItem[];
  /** Baris lengkap per sub-item untuk tabel Rinci (opsional) */
  detailedRows?: ScheduleWorkItem[];
  categoryTitle: string;
  categorySubtitle: string;
  categoryProgress: ProjectCategoryProgress[];
}

function spreadEvenly(
  startWeek: number,
  endWeek: number,
  value: number
): Record<number, number> {
  const map: Record<number, number> = {};
  for (let w = startWeek; w <= endWeek; w += 1) {
    map[w] = value;
  }
  return map;
}

export const RODAMAS_SCHEDULE_CONFIG: ProjectScheduleConfig = {
  key: "rodamas",
  fullName: "Perbaikan Kantor Roda Mas",
  totalCost: 392245437.96,
  finishLabel: "16 Feb 2027",
  weightDecimals: 2,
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
  categorySubtitle: "Sumber: Laporan Minggu 6 PDF (total capaian 33,93%)",
  categoryProgress: [
    { code: "E", name: "Penambahan Ring Balok", weight: 2.67, completionPercent: 100, detail: "Penulangan, bekisting & beton selesai 100%." },
    { code: "B", name: "Perbaikan Atap", weight: 30.51, completionPercent: 85, detail: "Rangka C75 & reng baja ringan 100%, atap galvalum berpasir 30% (108,08 m²); nok/bubung & lisplank belum." },
    { code: "C", name: "Perbaikan Dinding", weight: 12.07, completionPercent: 36, detail: "Plesteran 100%, acian 100%, pengikisan 60%; cat dinding & roster belum." },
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
  weightDecimals: 3,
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
      weight: 1.216,
      schedule: { 1: 0.658, 2: 0.05, 3: 0.05, 4: 0.05, 5: 0.05, 6: 0.05, 7: 0.05, 8: 0.05, 9: 0.05, 10: 0.05, 11: 0.05, 12: 0.05 },
    },
    {
      code: "B",
      name: "Pekerjaan Pondasi",
      cost: 96465340.0,
      weight: 8.381,
      schedule: { 1: 0.187, 2: 0.457, 3: 0.811, 4: 1.08, 5: 1.378, 6: 1.1, 7: 3.368 },
    },
    {
      code: "C",
      name: "Pekerjaan Kayu & Atap",
      cost: 964575000.0,
      weight: 83.8,
      schedule: spreadEvenly(1, 8, 10.475),
    },
    {
      code: "D",
      name: "Upah Pekerja (Install & Finishing)",
      cost: 76000000.0,
      weight: 6.603,
      schedule: spreadEvenly(9, 12, 1.651),
    },
  ],
  // 37 sub-item lengkap persis halaman 1 PDF Time Schedule & Kurva-S Pendopo
  detailedRows: [
    { code: "A", name: "PEKERJAAN PERSIAPAN", cost: 14000000.0, weight: 1.216, schedule: {}, isGroup: true },
    { code: "1", name: "Management Proyek", cost: 5000000.0, weight: 0.434, schedule: spreadEvenly(1, 12, 0.036) },
    { code: "2", name: "Pengukuran dan dokumentasi", cost: 2000000.0, weight: 0.174, schedule: { 1: 0.174 } },
    { code: "3", name: "Mob-demob", cost: 1500000.0, weight: 0.13, schedule: { 1: 0.13 } },
    { code: "4", name: "Peralatan kerja, Direksi keet & Gudang", cost: 3500000.0, weight: 0.304, schedule: { 1: 0.304 } },
    { code: "5", name: "Kebersihan selama pekerjaan berlangsung", cost: 2000000.0, weight: 0.174, schedule: spreadEvenly(1, 12, 0.014) },

    { code: "B", name: "PEKERJAAN PONDASI", cost: 96465340.0, weight: 8.381, schedule: {}, isGroup: true },
    { code: "1", name: "Galian Pondasi", cost: 2150400.0, weight: 0.187, schedule: { 1: 0.187 } },
    { code: "2", name: "Uruk Pasir 10 cm", cost: 288000.0, weight: 0.025, schedule: { 2: 0.025 } },
    { code: "3", name: "Lantai Kerja 5 cm", cost: 1267200.0, weight: 0.11, schedule: { 2: 0.11 } },
    { code: "4", name: "Uruk tanah kembali", cost: 1347840.0, weight: 0.117, schedule: { 5: 0.117 } },
    { code: "5a", name: "Footplat 120×120×30 — Pembesian", cost: 3710320.0, weight: 0.322, schedule: { 2: 0.322 } },
    { code: "5b", name: "Footplat 120×120×30 — Cor Beton", cost: 6048000.0, weight: 0.525, schedule: { 3: 0.525 } },
    { code: "6a", name: "Kolom Pedestal 25×25 — Pembesian", cost: 3289280.0, weight: 0.286, schedule: { 3: 0.286 } },
    { code: "6b", name: "Kolom Pedestal 25×25 — Cor Beton", cost: 1137500.0, weight: 0.099, schedule: { 4: 0.099 } },
    { code: "7a", name: "Sloof 20×40 — Pembesian", cost: 14576800.0, weight: 1.266, schedule: { 4: 0.633, 5: 0.633 } },
    { code: "7b", name: "Sloof 20×40 — Cor Beton", cost: 7227500.0, weight: 0.628, schedule: { 5: 0.628 } },
    { code: "8", name: "Hook Anchor M16 50 cm", cost: 4000000.0, weight: 0.348, schedule: { 4: 0.348 } },
    { code: "9", name: "Uruk tanah leveling lantai", cost: 7457500.0, weight: 0.648, schedule: { 6: 0.648 } },
    { code: "10", name: "Screed Lantai", cost: 31625000.0, weight: 2.748, schedule: { 7: 2.748 } },
    { code: "11", name: "Screed Trap Tangga", cost: 7140000.0, weight: 0.62, schedule: { 7: 0.62 } },
    { code: "12", name: "Jacketing soko Plat 10 mm", cost: 5200000.0, weight: 0.452, schedule: { 6: 0.452 } },

    { code: "C", name: "PEKERJAAN KAYU & ATAP", cost: 964575000.0, weight: 83.8, schedule: {}, isGroup: true },
    { code: "1", name: "Soko Kayu Jati 25×25×400", cost: 200000000.0, weight: 17.376, schedule: spreadEvenly(1, 8, 2.172) },
    { code: "2", name: "Sunduk Kisi-Kisi Jati 8/14 & 6/12 (5 m)", cost: 75600000.0, weight: 6.568, schedule: spreadEvenly(1, 8, 0.821) },
    { code: "3", name: "Sunduk Kisi-Kisi Jati 8/14 & 6/12 (6 m)", cost: 30240000.0, weight: 2.627, schedule: spreadEvenly(1, 8, 0.328) },
    { code: "4", name: "Balok Murplat kayu jati 8/14", cost: 21000000.0, weight: 1.824, schedule: spreadEvenly(1, 8, 0.228) },
    { code: "5", name: "Kuda-Kuda Kayu jati 8/14", cost: 93550000.0, weight: 8.127, schedule: spreadEvenly(1, 8, 1.016) },
    { code: "6", name: "1/2 Kuda-Kuda Kayu jati 8/14", cost: 19960000.0, weight: 1.734, schedule: spreadEvenly(1, 8, 0.217) },
    { code: "7", name: "1/2 Kuda-Kuda Jurai Kayu jati 8/14", cost: 48000000.0, weight: 4.17, schedule: spreadEvenly(1, 8, 0.521) },
    { code: "8", name: "Balok silang kait angin 6/12", cost: 11200000.0, weight: 0.973, schedule: spreadEvenly(1, 8, 0.122) },
    { code: "9", name: "Konsol 6/12", cost: 43000000.0, weight: 3.736, schedule: spreadEvenly(1, 8, 0.467) },
    { code: "10", name: "Nok 6/12", cost: 3325000.0, weight: 0.289, schedule: spreadEvenly(1, 8, 0.036) },
    { code: "11", name: "Gording 6/12", cost: 61250000.0, weight: 5.321, schedule: spreadEvenly(1, 8, 0.665) },
    { code: "12", name: "Papan Ruiter 2/20", cost: 2850000.0, weight: 0.248, schedule: spreadEvenly(1, 8, 0.031) },
    { code: "13", name: "Usuk 5/7", cost: 103600000.0, weight: 9.001, schedule: spreadEvenly(1, 8, 1.125) },
    { code: "14", name: "Reng 3/5", cost: 126000000.0, weight: 10.947, schedule: spreadEvenly(1, 8, 1.368) },
    { code: "15", name: "Lambersering", cost: 39000000.0, weight: 3.388, schedule: spreadEvenly(1, 8, 0.424) },
    { code: "16", name: "Lisplank", cost: 21000000.0, weight: 1.824, schedule: spreadEvenly(1, 8, 0.228) },
    { code: "17", name: "Atap Sirap", cost: 65000000.0, weight: 5.647, schedule: spreadEvenly(1, 8, 0.706) },

    { code: "D", name: "UPAH PEKERJA", cost: 76000000.0, weight: 6.603, schedule: {}, isGroup: true },
    { code: "1", name: "Pekj Install konstruksi kayu include finishing", cost: 76000000.0, weight: 6.603, schedule: spreadEvenly(9, 12, 1.651) },
  ],
  categoryTitle: "Porsi & Target Pekerjaan (s.d. W2)",
  categorySubtitle: "Rincian PDF tidak mencetak capaian per item; bar menampilkan rencana s.d. W2 (total capaian W2: 21,85%)",
  categoryProgress: [
    {
      code: "A",
      name: "Pekerjaan Persiapan",
      weight: 1.216,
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
      weight: 8.381,
      completionPercent: 8,
      detail: "Dokumentasi PDF: galian & pembesian. W2: uruk pasir, lantai kerja & pembesian footplat; W3: cor footplat & pedestal.",
    },
    {
      code: "D",
      name: "Upah Pekerja (Install & Finishing)",
      weight: 6.603,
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
