/**
 * Google Apps Script Web App — Backend "Monitoring Konstruksi Internal"
 * Folder induk "Konstruksi" berisi subfolder proyek (mis. Rodamas, Pendopo).
 *
 * Cara Deploy:
 * 1. Buka https://script.google.com/ dan buat project baru.
 * 2. Tempel seluruh kode ini ke Code.gs.
 * 3. Klik Deploy -> New deployment -> pilih tipe "Web app".
 * 4. Execute as: "Me", Who has access: "Anyone".
 * 5. Salin Web App URL dan masukkan ke NEXT_PUBLIC_APPS_SCRIPT_URL di .env.local.
 */

// Gunakan ID folder "Konstruksi" yang langsung berisi subfolder proyek (Rodamas, Pendopo)
const ROOT_FOLDER_ID = "1C1yYnNcq-2WKo19oKEvgOqucHrrs8g1-";
const REPORT_FILE_NAME = "data.json";
const META_FILE_NAME = "photos.json";

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function readJsonFile(folder, fileName) {
  const files = folder.getFilesByName(fileName);
  if (!files.hasNext()) return null;
  try {
    const content = files.next().getBlob().getDataAsString("UTF-8");
    return JSON.parse(content);
  } catch (err) {
    return null;
  }
}

function writeJsonFile(folder, fileName, payload) {
  const content = JSON.stringify(payload, null, 2);
  const files = folder.getFilesByName(fileName);
  if (files.hasNext()) {
    const file = files.next();
    file.setContent(content);
    return file;
  }
  return folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
}

function extractWeekNumber(name) {
  const match = String(name || "").match(/(\d+)/);
  return match ? parseInt(match[1], 10) : Number.MAX_SAFE_INTEGER;
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || "";

    // 1. Daftar folder proyek di dalam folder induk "Konstruksi"
    if (action === "getProjects") {
      const rootFolder = DriveApp.getFolderById(ROOT_FOLDER_ID);
      const subfolders = rootFolder.getFolders();
      const projects = [];

      while (subfolders.hasNext()) {
        const folder = subfolders.next();
        projects.push({
          id: folder.getId(),
          name: folder.getName(),
        });
      }

      projects.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });

      return jsonResponse({ projects: projects });
    }

    // 2. Daftar folder minggu di dalam proyek terpilih
    if (action === "getWeeks") {
      const projectId = (e && e.parameter && e.parameter.projectId) || ROOT_FOLDER_ID;
      const projectFolder = DriveApp.getFolderById(projectId);
      const subfolders = projectFolder.getFolders();
      const weeks = [];

      while (subfolders.hasNext()) {
        const folder = subfolders.next();
        const report = readJsonFile(folder, REPORT_FILE_NAME);
        weeks.push({
          id: folder.getId(),
          name: folder.getName(),
          report: report,
        });
      }

      weeks.sort(function (a, b) {
        const na = extractWeekNumber(a.name);
        const nb = extractWeekNumber(b.name);
        if (na !== nb) return na - nb;
        return a.name.localeCompare(b.name);
      });

      return jsonResponse({ weeks: weeks });
    }

    // 3. Detail laporan & foto minggu terpilih
    if (action === "getWeekDetail") {
      const folderId = (e && e.parameter && e.parameter.folderId) || "";
      if (!folderId) {
        return jsonResponse({ error: "Parameter folderId wajib diisi." });
      }

      const folder = DriveApp.getFolderById(folderId);
      const report = readJsonFile(folder, REPORT_FILE_NAME);
      const meta = readJsonFile(folder, META_FILE_NAME) || {};
      const files = folder.getFiles();
      const photos = [];

      while (files.hasNext()) {
        const file = files.next();
        const mime = file.getMimeType() || "";
        if (!mime.startsWith("image/")) continue;

        const id = file.getId();
        photos.push({
          id: id,
          name: file.getName(),
          description: meta[id] || file.getDescription() || "",
          url: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1600",
        });
      }

      photos.sort(function (a, b) {
        return a.name.localeCompare(b.name);
      });

      return jsonResponse({ report: report, photos: photos });
    }

    return jsonResponse({ error: "Action GET tidak dikenal: " + action });
  } catch (err) {
    return jsonResponse({ error: err.message || String(err) });
  }
}

function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) || "{}";
    const body = JSON.parse(rawBody);
    const action = body.action || "";

    // 4. Buat folder minggu baru di dalam proyek terpilih
    if (action === "createWeek") {
      const projectId = String(body.projectId || "").trim();
      const name = String(body.name || "").trim();
      if (!projectId || !name) {
        return jsonResponse({ error: "projectId dan name wajib diisi." });
      }

      const projectFolder = DriveApp.getFolderById(projectId);
      const folder = projectFolder.createFolder(name);
      const initialReport = {
        minggu: name,
        rencana_persen: 0,
        realisasi_persen: 0,
        catatan: "",
        updated_at: new Date().toISOString(),
      };
      writeJsonFile(folder, REPORT_FILE_NAME, initialReport);

      return jsonResponse({
        success: true,
        id: folder.getId(),
        name: folder.getName(),
        week: {
          id: folder.getId(),
          name: folder.getName(),
          report: initialReport,
        },
      });
    }

    // 5. Simpan / edit laporan data.json
    if (action === "saveReport") {
      const folderId = body.folderId || "";
      const report = body.report || null;
      if (!folderId || !report) {
        return jsonResponse({ error: "folderId dan report wajib diisi." });
      }

      const folder = DriveApp.getFolderById(folderId);
      const normalized = {
        minggu: String(report.minggu || folder.getName()),
        rencana_persen: Number(report.rencana_persen || 0),
        realisasi_persen: Number(report.realisasi_persen || 0),
        catatan: String(report.catatan || ""),
        updated_at: report.updated_at || new Date().toISOString(),
      };

      writeJsonFile(folder, REPORT_FILE_NAME, normalized);
      return jsonResponse({ success: true, report: normalized });
    }

    // 6. Upload foto ke folder minggu (Base64 -> Drive file)
    if (action === "uploadPhoto") {
      const folderId = body.folderId || "";
      const base64 = body.base64 || "";
      const fileName = body.fileName || "foto_" + Date.now() + ".jpg";
      const mimeType = body.mimeType || "image/jpeg";
      const description = String(body.description || "");

      if (!folderId || !base64) {
        return jsonResponse({ error: "folderId dan base64 wajib diisi." });
      }

      const folder = DriveApp.getFolderById(folderId);
      const bytes = Utilities.base64Decode(base64);
      const blob = Utilities.newBlob(bytes, mimeType, fileName);
      const file = folder.createFile(blob);

      try {
        file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {
        // Abaikan jika kebijakan organisasi membatasi sharing publik
      }

      if (description) {
        file.setDescription(description);
      }

      const meta = readJsonFile(folder, META_FILE_NAME) || {};
      meta[file.getId()] = description;
      writeJsonFile(folder, META_FILE_NAME, meta);

      const id = file.getId();
      return jsonResponse({
        success: true,
        photo: {
          id: id,
          name: file.getName(),
          description: description,
          url: "https://drive.google.com/thumbnail?id=" + id + "&sz=w1600",
        },
      });
    }

    return jsonResponse({ error: "Action POST tidak dikenal: " + action });
  } catch (err) {
    return jsonResponse({ error: err.message || String(err) });
  }
}
