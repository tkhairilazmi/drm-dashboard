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
    F_Tindak_Lanjut: 49836914
  },
  AMBER_HARI: 21   // tenggat <= 21 hari lagi = Amber
};
