# Monitoring Konstruksi Internal

Aplikasi web sederhana dan ramah orang awam untuk memantau progres pembangunan kantor oleh tim internal (terhubung langsung ke folder induk Google Drive **"Konstruksi"** berisi subfolder proyek seperti **Rodamas** dan **Pendopo**) melalui **Google Apps Script Web App**.

- Folder Google Drive: https://drive.google.com/drive/folders/1okUKflbe_NpyfzDfjM2CMeLlA49cYiID

## Konfigurasi Environment (`.env.local` & `.env.example`)
```env
NEXT_PUBLIC_APPS_SCRIPT_URL=MASUKKAN_URL_APPS_SCRIPT_ANDA
NEXT_PUBLIC_INTERNAL_PIN=8888
```
- `NEXT_PUBLIC_APPS_SCRIPT_URL`: URL Web App hasil deploy dari [`apps-script/Code.gs`](./apps-script/Code.gs).
- `NEXT_PUBLIC_INTERNAL_PIN`: PIN sederhana 4–6 digit untuk membuka layar kunci internal. Status login disimpan di `localStorage` dan dapat dikunci kembali melalui tombol **Kunci**.

## Fitur Utama
- **Layar Kunci PIN Internal:** Tampilan masuk minimalis untuk menjaga akses internal.
- **Pemilih Proyek & Minggu:** Tab proyek besar (`Rodamas`, `Pendopo`, dll.), dropdown minggu besar, tombol **Tambah Minggu**, dan tombol **+ Mulai Minggu 1** bila proyek masih kosong.
- **Grafik Kurva-S (Recharts):** Garis **Target (%)** vs **Progres Nyata (%)** lengkap dengan 2 kartu status besar di bawah grafik (hijau bila sesuai/lebih cepat, oranye bila tertinggal).
- **Kotak 1 — Isi / Edit Progres Internal (3 Input):** Target (%), Progres Nyata (%), Catatan Internal, dan tombol hijau **Simpan Progres**.
- **Kotak 2 — Bukti Foto Minggu Ini:** Tombol **Pilih / Ambil Foto** (kompresi otomatis di browser ke lebar maks. `1280px` kualitas `0.8`), keterangan foto opsional, tombol biru **Kirim Foto**, dan galeri grid dengan preview modal.

## Kontrak Endpoint Google Apps Script
Semua request menggunakan `redirect: "follow"`. Request `POST` dikirim sebagai JSON string dengan header `Content-Type: text/plain;charset=utf-8` agar tidak terkena CORS preflight.

| Aksi | Method | Parameter / Body |
| --- | --- | --- |
| Daftar proyek | `GET` | `?action=getProjects` |
| Daftar minggu proyek | `GET` | `?action=getWeeks&projectId={projectId}` |
| Detail minggu & foto | `GET` | `?action=getWeekDetail&folderId={folderId}` |
| Buat folder minggu | `POST` | `{ action: "createWeek", projectId, name }` |
| Simpan / edit `data.json` | `POST` | `{ action: "saveReport", folderId, report }` |
| Upload foto (Base64) | `POST` | `{ action: "uploadPhoto", folderId, fileName, mimeType, base64, description }` |

## Menjalankan Lokal
```bash
npm run dev
```
Lalu buka `http://localhost:3000`.
