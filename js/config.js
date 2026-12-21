// Konfigurasi sumber data.
// BASE_URL = link "Publish to web" dari Google Sheet "DRM Dashboard – Data Model" (tanpa ?output=csv).
// TABS = nama tab : gid (angka setelah #gid= di URL saat tab dibuka).
window.DRM_CONFIG = {
  BASE_URL: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRo4enZRhigssSfQMC5XINlojaSqGImqn-YB17cSQf8I_CI6JXDqgPugw2Ad_5ra33eM-ViORe20IzQ/pub",
  TABS: {
    D_Operasi:       976440270,
    D_Proyek_WBS:    2126183207,
    D_Status:        1211012605,
    F_Keuangan:      1043387491,
    F_Transfer:      1582923602,
    F_Flag:          419133632,
    F_Tenggat:       1927363526,
    F_Tindak_Lanjut: 49836914,
    F_Prioritas:     777000001,
    F_Fase:          777000002,   // fase & milestone Gantt
    F_Laporan_Operasi: 2022246919,   // isian Kobo bi-weekly
    D_Periode:       2104057650
  },
  SHEET_EDIT_URL: "https://docs.google.com/spreadsheets/d/1w_eRN_MXtgHgCW5miEqJTiavLTJB79txgdJk1qTubWI/edit",  // tombol edit: hanya bisa dibuka akun yang punya akses
  WEBAPP_URL: "https://script.google.com/macros/s/AKfycbxbVEU6i1vbOt_QszyWsBWD8Xt96Vhx_t_wnibrhi4oj4Qmu_B5Mb9yiwXv24I34-QTAA/exec",   // URL Web App Apps Script untuk ubah status (kosong = tombol ✎ membuka Google Sheet)
  AMBER_HARI: 21   // tenggat <= 21 hari lagi = Amber
};
