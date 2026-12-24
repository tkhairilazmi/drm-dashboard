/* DRM Dashboard – baca CSV dari Google Sheet (Publish to web) */
(() => {
  const C = window.DRM_CONFIG;
  const $ = s => document.querySelector(s);
  const RAG = ["Merah", "Amber", "Hijau", "Abu-abu"];
  const D = { Operasi: [], Jadwal: [], Gabungan: [], Prioritas: [] };

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

  // Tanggal: yyyy-mm-dd (format Sheet) atau dd/mm/yyyy
  function toDate(v) {
    if (!v) return null;
    let m = String(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], m[2] - 1, +m[3]);
    m = String(v).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return new Date(+m[3], m[2] - 1, +m[1]);
    return null;
  }
  // Angka: tangani format Indonesia (1.234,56) dan Inggris (1,234.56)
  function toNum(v) {
    if (v === "" || v == null) return null;
    let s = String(v).replace(/[^\d,.\-]/g, "");
    const lc = s.lastIndexOf(","), ld = s.lastIndexOf(".");
    if (lc > ld) s = s.replace(/\./g, "").replace(",", ".");
    else s = s.replace(/,/g, "");
    const n = parseFloat(s);
    return isNaN(n) ? null : n;
  }
  /* ---------- Bahasa / Language ---------- */
  const DICT = {
    en: {
      sub: "CCD Jakarta", nav_sum: "Summary", nav_items: "All items", nav_bw: "Bi-weekly APRO", loading: "Loading data…",
      h_prio: "My priorities", h_today: "DRM situation today", h_funds: "DREF funds absorption (CHF)", funds_note: "Grey bar = PFA allocation to NS; blue = transferred; red line = latest absorption/expenditure.", no_funds: "No PFA budget data yet.", transferred: "transferred", h_alert: "Needs attention (Red & Amber)", lg_red: "Red (overdue)", lg_amber: "Amber (deadline approaching)",
      lg_hint: "Hover for details, click a bar to see the list", as_table: "Show as table", h_ops: "Operations & initiatives by portfolio",
      g_ops: "Operation period", lane_DREF: "DREF cycle (IFRC)", lane_Dana: "PFA & funds", lane_Laporan: "NS reports", lane_Lapangan: "Field activities", lane_Monitoring: "Monitoring & coordination", g_tbc: "Date not confirmed", g_nodate: "date not set", g_done: "Done / no date", today: "Today", search: "Search description, PIC, status…", gsearch: "Search anything… (typos OK)",
      Merah: "Red", Hijau: "Green", "Abu-abu": "Grey", all_ops: "All operations", all_tabs: "All tabs", all_rag: "All RAG",
      "Hari ini": "Today", "Minggu ini": "This week", "Bulan ini": "This month", none: "None.",
      k_active: "Active operations", k_red: "Red (overdue)", k_amber: "Amber (≤ threshold days)", k_green: "Green", k_total: "Total items",
      loaded: "Data loaded", items: "items", ops: "operations", err: "Failed to load data. Check the Publish to web link and gid in js/config.js.",
      upd: "Updated", upd_hint: "type \"update prioritas\" to Claude to refresh", no_prio: "No priority list yet · type \"update prioritas\" to Claude",
      edit: "Change status in Google Sheet", overdue: "overdue", due: "due", time: "Time", absorb: "Absorption", no_absorb: "Absorption: no data yet",
      days_left: "days left", late: "overdue by", days: "days", no_ops: "No operations.", no_data: "No data.", no_alert: "No Red or Amber items.",
      foot: "Source: Google Sheet DRM Dashboard – Data Model · data read live when the page opens · Developed by T. Khairil Azmi",
      "Not started": "Not started", "On progress": "On progress", Delayed: "Delayed",
      "Segera / lewat": "Urgent / overdue", "≤ 3 minggu": "≤ 3 weeks", "Perlu dicek": "To check", "Terjadwal / aman": "Scheduled / on track",
      "Cocok": "Matched", "Sudah cair": "Disbursed", "Terjadwal": "Scheduled", "Alokasi (informasi)": "Allocation (info)", "Belum dialokasikan": "Not allocated",
      "Terbuka": "Open", "Selesai": "Done", "Selesai masa operasi": "Operation period ended", "Perlu APRO": "APRO needed",
      "Tenggat": "Deadline", "Tindak lanjut": "Follow-up", "Kalender": "Calendar", "Semua": "All", mitig: "Mitigation", all_port: "All portfolios", "Emergency Response": "Emergency Response", "Emergency Preparedness": "Emergency Preparedness", "Program Development": "Program Development", "Manajemen Unit": "Unit Management", activities: "activities", budget_op: "Total budget", budget_ns: "NS (PFA)", ask_pin: "Masukkan PIN status", bad_pin: "PIN salah.", locked: "Terlalu banyak PIN salah. Coba lagi 15 menit lagi.", save_fail: "Status tidak tersimpan", Completed: "Selesai", Cancelled: "Dibatalkan", ask_pin: "Enter your status PIN", bad_pin: "Wrong PIN.", locked: "Too many wrong PINs. Try again in 15 minutes.", save_fail: "Status not saved", Completed: "Completed", Cancelled: "Cancelled", click_chip: "Click a project code to see its details; click again to close."
    },
    id: {
      sub: "CCD Jakarta", nav_sum: "Ringkasan", nav_items: "Semua item", nav_bw: "Bi-weekly APRO", loading: "Memuat data…",
      h_prio: "Prioritas saya", h_today: "Situasi DRM hari ini", h_funds: "Serapan dana DREF (CHF)", funds_note: "Batang abu = alokasi PFA ke NS; biru = sudah ditransfer; garis merah = serapan/pengeluaran terakhir.", no_funds: "Belum ada data budget PFA.", transferred: "ditransfer", h_alert: "Perlu perhatian (Merah & Amber)", lg_red: "Merah (lewat tenggat)", lg_amber: "Amber (mendekati tenggat)",
      lg_hint: "Arahkan kursor untuk detail, klik batang untuk melihat daftarnya", as_table: "Tampilkan sebagai tabel", h_ops: "Operasi & inisiatif per portofolio",
      g_ops: "Periode operasi", lane_DREF: "Siklus DREF (IFRC)", lane_Dana: "Kontrak & dana PMI", lane_Laporan: "Laporan NS", lane_Lapangan: "Kegiatan lapangan", lane_Monitoring: "Monitoring & koordinasi", g_tbc: "Tanggal belum pasti", g_nodate: "tanggal belum diisi", g_done: "Selesai / tanpa tanggal", today: "Hari ini", search: "Cari uraian, PIC, status…", gsearch: "Cari apa saja… (salah ketik tetap ketemu)",
      Merah: "Merah", Hijau: "Hijau", "Abu-abu": "Abu-abu", all_ops: "Semua operasi", all_tabs: "Semua tab", all_rag: "Semua RAG",
      "Hari ini": "Hari ini", "Minggu ini": "Minggu ini", "Bulan ini": "Bulan ini", none: "Tidak ada.",
      k_active: "Operasi aktif", k_red: "Merah (lewat tenggat)", k_amber: "Amber (≤ ambang hari)", k_green: "Hijau", k_total: "Total item",
      loaded: "Data dimuat", items: "item", ops: "operasi", err: "Gagal memuat data. Cek link Publish to web dan gid di js/config.js.",
      upd: "Diperbarui", upd_hint: "ketik \"update prioritas\" ke Claude untuk memperbarui", no_prio: "Belum ada daftar prioritas · ketik \"update prioritas\" ke Claude",
      edit: "Ubah status di Google Sheet", overdue: "lewat", due: "tenggat", time: "Waktu", absorb: "Serapan", no_absorb: "Serapan: belum ada data",
      days_left: "hari lagi", late: "lewat", days: "hari", no_ops: "Tidak ada operasi.", no_data: "Tidak ada data.", no_alert: "Tidak ada item Merah atau Amber.",
      foot: "Sumber: Google Sheet DRM Dashboard – Data Model · data dibaca langsung saat halaman dibuka · Developed by T. Khairil Azmi",
      "Not started": "Belum mulai", "On progress": "Sedang berjalan", Delayed: "Terlambat", mitig: "Mitigasi", all_port: "Semua portofolio", activities: "kegiatan", budget_op: "Total budget", budget_ns: "NS (PFA)", click_chip: "Klik kode proyek untuk melihat detailnya; klik lagi untuk menutup."
    }
  };
  let LANG = "id";
  try { LANG = localStorage.getItem("drmLang") || "id"; } catch (e) {}
  const T = k => (DICT[LANG] && DICT[LANG][k]) || DICT.id[k] || k;
  const LOC = () => LANG === "en" ? "en-GB" : "id-ID";
  // Isi dari sheet: pakai kolom <nama>_en saat mode EN bila terisi
  const L = (o, f) => (LANG === "en" && o[f + "_en"]) ? o[f + "_en"] : o[f];
  function applyLang() {
    document.documentElement.lang = LANG;
    document.querySelectorAll("[data-i18n]").forEach(e => { e.textContent = T(e.dataset.i18n); });
    document.querySelectorAll("[data-i18n-ph]").forEach(e => { e.placeholder = T(e.dataset.i18nPh); });
    document.querySelectorAll("#btnLang button").forEach(b => b.classList.toggle("on", b.dataset.lang === LANG));
    $("#foot").textContent = T("foot");
  }

  const fmtNum = n => n == null ? "" : n.toLocaleString(LOC(), { maximumFractionDigits: 0 });
  const fmtDate = d => d ? d.toLocaleDateString(LOC(), { day: "2-digit", month: "short", year: "numeric" }) : "";

  function fetchTab(name) {
    const url = `${C.BASE_URL}?gid=${C.TABS[name]}&single=true&output=csv&t=${Date.now()}`;
    return new Promise((res, rej) => Papa.parse(url, {
      download: true, header: true, skipEmptyLines: true,
      complete: r => res(r.data), error: e => rej(new Error(`${name}: ${e.message || e}`))
    }));
  }

  // RAG dari tanggal: lewat = Merah, <= AMBER_HARI = Amber, lainnya Hijau, selesai = Abu-abu
  function ragOf(tgl, selesai) {
    if (selesai) return "Abu-abu";
    const d = toDate(tgl);
    if (!d) return "Amber";
    const h = Math.round((d - today()) / 864e5);
    return h < 0 ? "Merah" : h <= (C.AMBER_HARI || 21) ? "Amber" : "Hijau";
  }

  // Ubah tab skema bintang (Data Model) ke bentuk Operasi / Jadwal / Gabungan yang dipakai tampilan
  function buildFromModel(TT) {
    const lab = Object.fromEntries((TT.D_Status || []).map(s => [s.status_key, LANG === "en" ? DICT.en[s.label] || s.label : s.label]));
    const ops = TT.D_Operasi || [];
    const nama = Object.fromEntries(ops.map(o => [o.operasi_key, L(o, "nama")]));

    // Serapan budget terbaru per operasi (budget vs pengeluaran, baris tanpa sektor)
    const wbsOps = {};
    (TT.D_Proyek_WBS || []).forEach(w => { if (w.operasi_key) wbsOps[w.wbs_key] = w.operasi_key; });
    const pair = {};
    (TT.F_Keuangan || []).filter(r => !r.sektor_key).forEach(r => {
      const k = `${r.wbs_key}|${r.bulan}|${r.sumber}`;
      const p = pair[k] ||= { wbs: r.wbs_key, bulan: r.bulan, sumber: r.sumber };
      if (/^budget(_ytd)?$/.test(r.jenis_angka)) p.b = toNum(r.nilai_chf);
      if (/^pengeluaran(_ytd)?$/.test(r.jenis_angka)) p.s = toNum(r.nilai_chf);
    });
    const serapan = {};
    Object.values(pair).filter(p => p.b && p.s != null && wbsOps[p.wbs]).sort((x, y) => String(x.bulan).localeCompare(String(y.bulan)))
      .forEach(p => { serapan[wbsOps[p.wbs]] = { pct: Math.round(p.s / p.b * 1000) / 10, ket: `${p.wbs} ${p.sumber} ${p.bulan}` }; });

    D.Operasi = ops.map(o => {
      const end = toDate(o.tgl_selesai);
      return {
        Kode_operasi: o.operasi_key, Nama_operasi: L(o, "nama"), Portofolio: o.portofolio, Mekanisme: o.mekanisme, Negara: o.negara_key,
        Portofolio: o.portofolio, Tanggal_mulai: o.tgl_mulai, Tanggal_berakhir: o.tgl_selesai, Budget_CHF: o.total_budget_chf, Budget_NS: o.budget_ns_chf,
        Status_operasi: end && end < today() ? T("Selesai masa operasi") : (lab[o.status_key] || ""),
        Langkah: LANG === "en" && o.langkah_en ? o.langkah_en : o.langkah_berikutnya, Serapan: serapan[o.operasi_key] || null
      };
    });

    const items = [];
    (TT.F_Tenggat || []).forEach(t => items.push({
      ID: t.tenggat_id, Tab: T("Tenggat"), Jenis: t.kategori_key, Kode_operasi: t.operasi_key, Nama_operasi: nama[t.operasi_key] || "",
      Tanggal: t.tgl_jatuh_tempo, Uraian: L(t, "kewajiban"), PIC_peran: t.pembuat, Status: t.selesai === "Ya" ? T("Selesai") : (lab[t.status_key] || t.catatan || ""),
      Level_RAG: ragOf(t.tgl_jatuh_tempo, t.selesai === "Ya")
    }));
    (TT.F_Tindak_Lanjut || []).forEach(a => items.push({
      ID: a.tindakan_id, Tab: T("Tindak lanjut"), Jenis: a.prioritas, Kode_operasi: a.operasi_key, Nama_operasi: nama[a.operasi_key] || "",
      Tanggal: a.tgl_target, Uraian: L(a, "uraian"), PIC_peran: "", Status: a.selesai === "Ya" ? T("Selesai") : T("Terbuka"),
      Level_RAG: ragOf(a.tgl_target, a.selesai === "Ya")
    }));
    (TT.F_Flag || []).forEach(f => items.push({
      ID: f.flag_id, Tab: "Flag", Jenis: f.kategori_key, Kode_operasi: f.operasi_key, Nama_operasi: nama[f.operasi_key] || "",
      Tanggal: "", Uraian: L(f, "isu") + (L(f, "mitigasi") ? ` — ${T("mitig")}: ` + L(f, "mitigasi") : ""), PIC_peran: f.perlu_apro === "Yes" ? T("Perlu APRO") : "",
      Status: lab[f.status_key] || f.status_key, Level_RAG: f.status_key === "tutup" ? "Abu-abu" : "Amber"
    }));
    (TT.F_Transfer || []).forEach(t => items.push({
      ID: t.transfer_id, Tab: "Transfer", Jenis: t.jenis, Kode_operasi: t.operasi_key, Nama_operasi: nama[t.operasi_key] || "",
      Tanggal: t.tanggal, Uraian: t.jenis, PIC_peran: "", Nilai_CHF: t.nilai_chf, Status: lab[t.status_key] || t.status_key,
      Level_RAG: t.status_key === "cek" ? "Amber" : "Abu-abu"
    }));
    D.Gabungan = items;

    // Gantt: tenggat sebagai milestone per operasi
    D.Fase = (TT.F_Fase || []).filter(f => f.operasi_key);
    D.Jadwal = (TT.F_Tenggat || []).map(t => ({
      Kode_operasi: t.operasi_key, Uraian: L(t, "kewajiban"), Fase: t.kategori_key, PIC_peran: t.pembuat,
      Selesai_rencana: t.tgl_jatuh_tempo, Jalur: t.jalur, Done: t.selesai === "Ya", Catatan: L(t, "catatan"), Status: t.selesai === "Ya" ? T("Selesai") : "", Level_RAG: ragOf(t.tgl_jatuh_tempo, t.selesai === "Ya")
    }));
  }

  async function load() {
    const st = $("#status");
    st.className = "status"; st.textContent = T("loading");
    try {
      const names = Object.keys(C.TABS);
      const res = await Promise.all(names.map(n => n === "F_Fase" ? fetchTab(n).catch(() => []) : fetchTab(n)));
      const TB = {}; names.forEach((n, i) => TB[n] = res[i]);
      D.raw = TB; D.loadedAt = new Date();
      buildFromModel(TB);
      const OV = getOverrides();
      D.Prioritas = (TB.F_Prioritas || []).map((p, i) => ({ ...p, _row: i + 2, ...(OV[p.prioritas_id] ? { status: OV[p.prioritas_id] } : {}) })).filter(p => p.tugas);
      fillOpsFilter();
      render();
      st.textContent = `${T("loaded")} ${D.loadedAt.toLocaleString(LOC())} · ${D.Gabungan.length} ${T("items")}, ${D.Operasi.length} ${T("ops")}`;
    } catch (e) {
      st.className = "status err";
      st.textContent = T("err") + " (" + e.message + ")";
      console.error(e);
    }
  }

  /* ---------- Portofolio ---------- */
  const PORTS = ["Manajemen Unit", "Emergency Response", "Emergency Preparedness", "Program Development"];   // urutan = folder 01-04
  let PORT = "";
  let SEL_OP = "";
  try { PORT = localStorage.getItem("drmPort") || ""; } catch (e) {}
  function portOf(key) {
    const k = String(key || "");
    const parts = k.split(/[\/,]/).map(s => s.trim()).filter(Boolean);
    for (const p of parts) {
      const o = D.Operasi.find(x => x.Kode_operasi === p || (p.length >= 3 && x.Kode_operasi.endsWith(p)));
      if (o) return o.Portofolio || "";
    }
    return /^MDR/.test(k) ? "Emergency Response" : "";   // "", "Semua", "Tim" = berlaku untuk semua portofolio
  }
  const inPort = key => { if (!PORT) return true; const p = portOf(key); return !p || p === PORT; };
  function renderPortSw() {
    const box = $("#portSw"); if (!box) return;
    const n = p => D.Operasi.filter(o => o.Portofolio === p).length;
    box.innerHTML = [["", T("all_port")], ...PORTS.map(p => [p, T(p)])].map(([v, l]) =>
      `<button data-port="${esc(v)}" class="${v === PORT ? "on" : ""}">${esc(l)}${v ? ` <span class="n">${n(v)}</span>` : ""}</button>`).join("");
  }

  function fillOpsFilter() {
    const sel = $("#fOps"), cur = sel.value;
    sel.innerHTML = `<option value="">${T("all_ops")}</option>` +
      D.Operasi.filter(o => inPort(o.Kode_operasi)).map(o => `<option value="${esc(o.Kode_operasi)}">${esc(o.Kode_operasi)} – ${esc(o.Nama_operasi)}</option>`).join("");
    sel.value = cur;
    const tabs = [...new Set(D.Gabungan.map(r => r.Tab).filter(Boolean))];
    $("#fTab").innerHTML = `<option value="">${T("all_tabs")}</option>` + tabs.map(t => `<option>${esc(t)}</option>`).join("");
    $("#fRag").innerHTML = `<option value="">${T("all_rag")}</option>` + RAG.map(t => `<option value="${t}">${T(t)}</option>`).join("");
  }

  const opsFilter = rows => { const k = $("#fOps").value; rows = rows.filter(r => inPort(r.Kode_operasi)); return k ? rows.filter(r => r.Kode_operasi === k) : rows; };

  function render() { renderPortSw(); renderPrioritas(); renderRingkasan(); renderGantt(); renderItems();
    window.DRM_STATE = { raw: D.raw, lang: LANG }; document.dispatchEvent(new Event("drm:data")); }

  /* ---------- Prioritas saya ---------- */
  function renderPrioritas() {
    const k = $("#fOps").value;
    const pr = D.Prioritas.filter(p => inPort(p.operasi_key));
    const rows = k ? pr.filter(p => String(p.operasi_key || "").includes(k)) : pr;
    const upd = D.Prioritas.map(p => p.tanggal_update).filter(Boolean).sort().pop();
    $("#prioUpd").textContent = upd ? `${T("upd")} ${fmtDate(toDate(upd))} · ${T("upd_hint")}` : T("no_prio");
    const H = ["Hari ini", "Minggu ini", "Bulan ini"];
    const isDone = p => p.selesai === "Ya" || /^(Completed|Cancelled)$/i.test(p.status || "");
    const ord = p => (isDone(p) ? "1" : "0") + (p.prioritas || "P9") + (toDate(p.tenggat) ? toDate(p.tenggat).toISOString() : "9");
    const editUrl = r => C.SHEET_EDIT_URL ? `${C.SHEET_EDIT_URL}#gid=${C.TABS.F_Prioritas}&range=J${r}` : "";
    $("#prio").innerHTML = H.map(hz => {
      const list = rows.filter(p => (p.horizon || "Minggu ini") === hz).sort((x, y) => ord(x).localeCompare(ord(y)));
      return `<div class="pcol"><h3>${T(hz)} <span class="n">${list.filter(p => !isDone(p)).length}</span></h3>${list.map(p => {
        const d = toDate(p.tenggat), lewat = d && d < today();
        const st = p.status || "Not started";
        const url = C.WEBAPP_URL ? "" : editUrl(p._row);
        return `<div class="pitem ${esc(p.prioritas)}${isDone(p) ? " done" : ""}"><span class="pp">${esc(p.prioritas)}</span><div class="pbody"><div>${esc(L(p, "tugas"))}</div>
          <div class="pm"><span class="pst ${esc(st.replace(/\s+/g, ""))}">${esc(T(st))}</span> ${[T(p.operasi_key), T(p.sumber), d ? (lewat ? T("overdue") : T("due")) + " " + fmtDate(d) : "", p.peran_terkait].filter(Boolean).map(esc).join(" · ")}</div></div>
          ${C.WEBAPP_URL ? `<button class="pedit" data-pid="${esc(p.prioritas_id)}" title="${esc(T("edit"))}">✎</button>` : url ? `<a class="pedit" href="${url}" target="_blank" rel="noopener" title="${esc(T("edit"))}">✎</a>` : ""}</div>`;
      }).join("") || `<div class="pm">${T("none")}</div>`}</div>`;
    }).join("");
  }

  /* ---------- Ubah status langsung dari dashboard (Web App Apps Script + PIN) ---------- */
  const STATUSES = ["Not started", "On progress", "Delayed", "Completed", "Cancelled"];
  function getOverrides() {
    try {
      const o = JSON.parse(localStorage.getItem("drmStatusOV") || "{}"), now = Date.now(), r = {};
      Object.keys(o).forEach(k => { if (now - o[k].t < 15 * 60 * 1000) r[k] = o[k].s; });
      return r;
    } catch (e) { return {}; }
  }
  function setOverride(id, s) {
    try { const o = JSON.parse(localStorage.getItem("drmStatusOV") || "{}"); o[id] = { s, t: Date.now() }; localStorage.setItem("drmStatusOV", JSON.stringify(o)); } catch (e) {}
  }
  async function sendStatus(id, status) {
    let pin = ""; try { pin = localStorage.getItem("drmPin") || ""; } catch (e) {}
    if (!pin) { pin = (prompt(T("ask_pin")) || "").trim(); if (!pin) return false; }
    const res = await fetch(C.WEBAPP_URL, { method: "POST", body: JSON.stringify({ pin, id, status }) });
    const j = await res.json();
    if (j.ok) { try { localStorage.setItem("drmPin", pin); } catch (e) {} return true; }
    if (j.error === "pin") { try { localStorage.removeItem("drmPin"); } catch (e) {} alert(T("bad_pin")); }
    else if (j.error === "locked") alert(T("locked"));
    else alert(T("save_fail") + " (" + j.error + ")");
    return false;
  }
  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button.pedit"); if (!b) return;
    const id = b.dataset.pid, item = D.Prioritas.find(p => p.prioritas_id === id); if (!item) return;
    const sel = document.createElement("select"); sel.className = "pstatus";
    sel.innerHTML = STATUSES.map(s => `<option value="${s}"${s === (item.status || "Not started") ? " selected" : ""}>${esc(T(s))}</option>`).join("");
    b.replaceWith(sel); sel.focus();
    sel.addEventListener("change", async () => {
      sel.disabled = true;
      try {
        if (await sendStatus(id, sel.value)) { item.status = sel.value; setOverride(id, sel.value);
          item.selesai = /^(Completed|Cancelled)$/.test(sel.value) ? "Ya" : ""; }
      } catch (er) { alert(T("save_fail")); }
      renderPrioritas();
    });
    sel.addEventListener("blur", () => setTimeout(() => { if (!sel.disabled && document.body.contains(sel)) renderPrioritas(); }, 200));
  });

  /* ---------- Ringkasan ---------- */
  function renderRingkasan() {
    const g = opsFilter(D.Gabungan);
    const cnt = r => g.filter(x => x.Level_RAG === r).length;
    const ops = opsFilter(D.Operasi);
    const aktif = ops.filter(o => !/selesai|tutup|batal|ended|closed|cancel/i.test(o.Status_operasi || "")).length;
    $("#kpi").innerHTML = [
      ["", aktif, T("k_active")],
      ["Merah", cnt("Merah"), T("k_red")],
      ["Amber", cnt("Amber"), T("k_amber")],
      ["Hijau", cnt("Hijau"), T("k_green")],
      ["", g.length, T("k_total")]
    ].map(([c, v, l]) => `<div class="tile ${c}"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");

    const alert = g.filter(r => r.Level_RAG === "Merah" || r.Level_RAG === "Amber")
      .sort((a, b) => (toDate(a.Tanggal) || 0) - (toDate(b.Tanggal) || 0));
    renderAlertChart(alert);
    renderFunds(ops);
    renderCommand(g, ops);
    $("#tblAlert").innerHTML = table(alert, ["Level_RAG", "Tanggal", "Kode_operasi", "Tab", "Jenis", "Uraian", "PIC_peran", "Status"]);

    const card = o => {
      const end = toDate(o.Tanggal_berakhir);
      const sisa = end ? Math.round((end - today()) / 864e5) : null;
      const items = D.Gabungan.filter(r => r.Kode_operasi === o.Kode_operasi);
      const st0 = toDate(o.Tanggal_mulai);
      const waktu = st0 && end && end > st0 ? Math.max(0, Math.min(100, Math.round((today() - st0) / (end - st0) * 100))) : null;
      const m = items.filter(r => r.Level_RAG === "Merah").length, a = items.filter(r => r.Level_RAG === "Amber").length;
      return `<div class="card"><b>${esc(o.Kode_operasi)}</b><div class="sub">${esc(o.Nama_operasi)}</div>
        <div class="row"><span>${esc(o.Mekanisme || "")} · ${esc(o.Negara || "")}</span><span>${esc(o.Status_operasi || "")}</span></div>
        <div class="row"><span>${fmtDate(toDate(o.Tanggal_mulai))} – ${fmtDate(end)}</span><span>${sisa == null ? "" : sisa >= 0 ? sisa + " " + T("days_left") : T("late") + " " + -sisa + " " + T("days")}</span></div>
        <div class="row"><span>${T("budget_op")} CHF ${fmtNum(toNum(o.Budget_CHF)) || "–"}${toNum(o.Budget_NS) ? ` · ${T("budget_ns")} CHF ${fmtNum(toNum(o.Budget_NS))}` : ""}</span><span><span class="pill Merah">${m}</span> <span class="pill Amber">${a}</span></span></div>
        ${waktu == null ? "" : `<div class="pbar" title="Waktu berjalan ${waktu}%"><div class="pfill" style="width:${waktu}%"></div>${o.Serapan ? `<div class="pmark" style="left:calc(${Math.min(o.Serapan.pct, 100)}% - 1px)" title="Serapan ${o.Serapan.pct}%"></div>` : ""}</div>
        <div class="row small"><span>${T("time")} ${waktu}%</span><span>${o.Serapan ? `${T("absorb")} ${o.Serapan.pct.toLocaleString(LOC())}% (${esc(o.Serapan.ket)})` : T("no_absorb")}</span></div>`}
        ${o.Langkah ? `<div class="next">→ ${esc(o.Langkah)}</div>` : ""}</div>`;
    };
    const groups = PORTS.map(p => [p, ops.filter(o => o.Portofolio === p)])
      .concat([["", ops.filter(o => !PORTS.includes(o.Portofolio))]]).filter(([, l]) => l.length);
    // Tiap portofolio: hanya ikon/chip per proyek; klik chip -> detail kartu muncul di bawahnya
    const ragOf2 = (k, rag) => g.filter(r => r.Level_RAG === rag && r.Kode_operasi === k).length;
    const dot = o => /lewat|overdue|segera|urgent/i.test(o.Status_operasi || "") ? "Merah" : /3 minggu|3 weeks|dicek|check/i.test(o.Status_operasi || "") ? "Amber" : /selesai|ended/i.test(o.Status_operasi || "") ? "Abu-abu" : "Hijau";
    $("#opsCards").innerHTML = groups.map(([p, l]) => {
      const sel = l.find(o => o.Kode_operasi === SEL_OP);
      return `<div class="portbox"><div class="phead"><span class="ptitle">${esc(p ? T(p) : "–")}</span><span class="n">${l.length} ${T("activities")}</span></div>
        <div class="chips">${l.map(o => {
          const m = ragOf2(o.Kode_operasi, "Merah"), am = ragOf2(o.Kode_operasi, "Amber");
          return `<button class="chip${o.Kode_operasi === SEL_OP ? " on" : ""}" data-op="${esc(o.Kode_operasi)}" title="${esc(o.Nama_operasi)}">
            <i class="sdot ${dot(o)}"></i><b>${esc(o.Kode_operasi)}</b><small>${esc(o.Nama_operasi)}</small>
            ${m || am ? `<span class="cnt">${m ? `<span class="pill Merah">${m}</span>` : ""}${am ? `<span class="pill Amber">${am}</span>` : ""}</span>` : ""}</button>`;
        }).join("")}</div>
        ${sel ? `<div class="cards detail">${card(sel)}</div>` : ""}</div>`;
    }).join("") || `<p>${T("no_ops")}</p>`;
    $("#opsCards").querySelectorAll(".chip").forEach(b => b.addEventListener("click", () => {
      SEL_OP = SEL_OP === b.dataset.op ? "" : b.dataset.op; renderRingkasan();
    }));
  }

  /* ---------- Serapan dana DREF: PFA vs transfer vs serapan ---------- */
  function renderFunds(ops) {
    const el = $("#funds"); if (!el) return;
    const cair = r => r.Tab === "Transfer" && /cair|disburs|selesai|completed|paid/i.test(r.Status || "");
    const rows = ops.filter(o => toNum(o.Budget_NS) > 0).map(o => {
      const pfa = toNum(o.Budget_NS);
      const tr = D.Gabungan.filter(r => r.Kode_operasi === o.Kode_operasi && cair(r)).reduce((a, r) => a + (toNum(r.Nilai_CHF) || 0), 0);
      return { o, pfa, tr, sp: o.Serapan ? o.Serapan.pct : null };
    }).sort((a, b) => b.pfa - a.pfa);
    if (!rows.length) { el.innerHTML = `<div class="empty">${T("no_funds")}</div>`; return; }
    el.innerHTML = rows.map(({ o, pfa, tr, sp }) => {
      const p = Math.max(0, Math.min(100, tr / pfa * 100));
      return `<div class="frow" title="${esc(o.Kode_operasi)} · ${esc(o.Nama_operasi)}">
        <div class="lab">${esc(o.Kode_operasi)}<small>${esc(o.Nama_operasi)}</small></div>
        <div class="ftrack"><div class="ffill" style="width:${p.toFixed(1)}%"></div>${sp != null ? `<div class="fmark" style="left:calc(${Math.min(sp, 100)}% - 1px)" title="Serapan ${sp}%"></div>` : ""}</div>
        <div class="fnum">${fmtNum(tr)} / ${fmtNum(pfa)}<small>${Math.round(p)}% ${T("transferred")}${sp != null ? ` · serapan ${sp.toLocaleString(LOC())}%` : ""}</small></div>
      </div>`;
    }).join("");
  }

  /* ---------- Peta operasi (Leaflet) ---------- */
  // Lokasi target per operasi (titik tengah provinsi/kabupaten/munisipalitas, perkiraan)
  const GEO = {
    MDRID028: { judul: "Siklon Senyar – Sumatera", pts: [["Aceh", 4.6, 96.8], ["Sumatera Utara", 2.4, 99.1], ["Sumatera Barat", -0.8, 100.5]] },
    MDRID029: { judul: "Gempa Flores – NTT", pts: [["Manggarai Barat", -8.60, 119.95], ["Manggarai", -8.62, 120.45], ["Manggarai Timur", -8.62, 120.78], ["Ngada", -8.82, 120.98], ["Nagekeo", -8.68, 121.28], ["Ende", -8.80, 121.65], ["Sikka", -8.65, 122.25]] },
    MDRID030: { judul: "Kekeringan Indonesia (20 provinsi)", pts: [
      ["Jawa Tengah", -7.25, 110.2, "P1"], ["Jawa Barat", -6.95, 107.6, "P1"], ["Jawa Timur", -7.65, 112.6, "P1"], ["Sulawesi Selatan", -4.0, 120.0, "P1"],
      ["Sulawesi Barat", -2.6, 119.3, "P1"], ["Banten", -6.45, 106.1, "P1"], ["NTB", -8.65, 117.4, "P1"], ["NTT (Timor/Sumba)", -9.9, 120.4, "P1"],
      ["Bali", -8.4, 115.2, "P1"], ["Kalimantan Barat", -0.1, 110.5, "P1"], ["Kalimantan Tengah", -1.7, 113.4, "P1"],
      ["DI Yogyakarta", -7.85, 110.4, "P2"], ["Lampung", -4.9, 105.1, "P2"], ["Jambi", -1.65, 103.5, "P2"], ["Bangka Belitung", -2.5, 106.4, "P2"],
      ["Kalimantan Selatan", -3.0, 115.3, "P2"], ["Gorontalo", 0.65, 122.4, "P2"],
      ["Kalimantan Timur", 0.6, 116.4, "P3"], ["Kalimantan Utara", 3.0, 116.2, "P3"], ["Sulawesi Utara", 1.2, 124.8, "P3"]] },
    MDRTL001: { judul: "sEAP Banjir Timor-Leste", pts: [["Manatuto", -8.55, 126.0], ["Viqueque", -8.85, 126.4], ["Manufahi", -9.0, 125.7], ["Covalima", -9.3, 125.25], ["Oecusse", -9.3, 124.3]] },
    MDRTL004: { judul: "Kekeringan Timor-Leste (perbatasan)", pts: [["Bobonaro (perbatasan, perlu konfirmasi)", -9.05, 125.3]] },
    MDRMY013: { judul: "Kebakaran Sandakan – Sabah", pts: [["Sandakan", 5.84, 118.1]] }
  };
  let MAP = null, MAPLAYER = null;
  function renderOpsMap(by, ops) {
    const el = $("#ccMap"); if (!el) return;
    const LF = window.L;
    if (!LF || typeof LF.map !== "function") { el.innerHTML = `<div class="empty">Peta tidak dapat dimuat.</div>`; return; }
    if (!MAP) {
      el.innerHTML = "";
      MAP = LF.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: false, worldCopyJump: false, zoomSnap: 0.25 }).fitBounds([[-11.2, 95], [6.5, 127]]);
      MAP.attributionControl.setPrefix(false);
      LF.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}", { maxZoom: 12, attribution: "Tiles &copy; Esri" }).addTo(MAP);
      LF.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}", { maxZoom: 12 }).addTo(MAP);
      LF.circleMarker([-6.24, 106.80], { radius: 5, color: "#5FD4E8", fillColor: "#5FD4E8", fillOpacity: 1, weight: 1 }).addTo(MAP)
        .bindTooltip("HQ · IFRC CCD Jakarta", { className: "cctip", direction: "top" });
      setTimeout(() => { MAP.invalidateSize(); MAP.fitBounds([[-11.2, 95], [6.5, 127]]); }, 300);
    }
    if (MAPLAYER) MAPLAYER.remove();
    MAPLAYER = LF.layerGroup().addTo(MAP);
    const t0 = today();
    Object.entries(GEO).forEach(([k, gdef]) => {
      const o = ops.find(x => x.Kode_operasi === k); if (!o) return;
      const v = by[k] || { m: 0, a: 0 }, [lv, cls] = ccLevel(v.m, v.a, o);
      const col = cls === "cR" ? "#FF4D5A" : cls === "cA" ? "#FFB21E" : "#3DDC84";
      const pfa = toNum(o.Budget_NS), tot = toNum(o.Budget_CHF);
      const cair = D.Gabungan.filter(r => r.Kode_operasi === k && r.Tab === "Transfer" && /cair|disburs|selesai|completed|paid/i.test(r.Status || "")).reduce((s2, r) => s2 + (toNum(r.Nilai_CHF) || 0), 0);
      const end = toDate(o.Tanggal_berakhir), sisa = end ? Math.round((end - t0) / 864e5) : null;
      gdef.pts.forEach(([nm, lat, lng, pri]) => {
        const html = `<div class="cctt"><div class="mono" style="color:${col}">${esc(k)} · ${lv}</div><b>${esc(o.Nama_operasi || gdef.judul)}</b>
          <div>${esc(nm)}${pri ? ` · prioritas ${pri}` : ""}</div>
          <div class="muted">${esc(o.Mekanisme || "")} · ${fmtDate(toDate(o.Tanggal_mulai))} – ${fmtDate(end)}${sisa != null ? (sisa >= 0 ? ` · sisa ${sisa} hari` : " · selesai") : ""}</div>
          ${tot ? `<div>Budget CHF ${fmtNum(tot)}${pfa ? ` · PFA ${fmtNum(pfa)}` : ""}</div>` : ""}
          ${pfa ? `<div>Ditransfer CHF ${fmtNum(cair)} (${Math.round(cair / pfa * 100)}%)${o.Serapan ? ` · serapan ${o.Serapan.pct.toLocaleString(LOC())}%` : ""}</div>` : ""}
          <div><span style="color:#FF4D5A">${v.m} lewat tenggat</span> · <span style="color:#FFB21E">${v.a} mendekati</span></div>
          ${o.Langkah ? `<div class="muted">→ ${esc(o.Langkah)}</div>` : ""}</div>`;
        const r = pri === "P3" ? 5 : pri === "P2" ? 6 : 8;
        LF.circleMarker([lat, lng], { radius: r, color: col, weight: 1.5, fillColor: col, fillOpacity: pri === "P3" ? 0.35 : 0.75, className: cls === "cR" ? "ccpulse" : "" })
          .bindTooltip(html, { className: "cctip", direction: "auto", sticky: true, opacity: 1 })
          .on("click", () => { $("#fOps").value = k; render(); })
          .addTo(MAPLAYER);
      });
    });
  }

  /* ---------- Command center: status operasi, peta, alert feed ---------- */
  // Posisi skematis (bukan peta presisi) per lokasi operasi
  const CC_PLACES = {
    MDRID028: { x: 70, y: 85, lab: "ACEH · SUMATERA", lx: 16, ly: -2, an: "start" }, MDRID027: { x: 70, y: 85, lab: "ACEH · SUMATERA", lx: 16, ly: -2, an: "start" },
    MDRID029: { x: 380, y: 236, lab: "FLORES · NTT", lx: 0, ly: 34, an: "middle" }, MDRID030: { x: 300, y: 170, lab: "SULAWESI / NTT", lx: 16, ly: -2, an: "start" },
    MDRTL001: { x: 470, y: 244, lab: "DILI · TL", lx: 14, ly: -2, an: "start" }, MDRTL004: { x: 470, y: 244, lab: "DILI · TL", lx: 14, ly: -2, an: "start" },
    MDRMY013: { x: 430, y: 118, lab: "SANDAKAN", lx: 14, ly: -2, an: "start" }, P50044: { x: 350, y: 92, lab: "BRUNEI", lx: -14, ly: -2, an: "end" }
  };
  function ccLevel(m, a, o) {
    if (/selesai|ended|closed/i.test(o && o.Status_operasi || "")) return ["CLOSING", "cA"];
    if (m >= 5) return ["CRITICAL", "cR"];
    if (m > 0 || a > 0) return ["ELEVATED", "cA"];
    return ["ON TRACK", "cG"];
  }
  function renderCommand(g, ops) {
    const by = {};
    g.forEach(r => { if (r.Level_RAG !== "Merah" && r.Level_RAG !== "Amber") return; const k = r.Kode_operasi || "–"; (by[k] ||= { m: 0, a: 0 })[r.Level_RAG === "Merah" ? "m" : "a"]++; });
    const opOf = k => ops.find(o => o.Kode_operasi === k);
    const rows = Object.entries(by).filter(([k]) => opOf(k)).sort((x, y) => y[1].m - x[1].m || (y[1].m + y[1].a) - (x[1].m + x[1].a)).slice(0, 8);
    const mx = Math.max(1, ...rows.map(([, v]) => v.m + v.a));
    $("#ccStatus").innerHTML = rows.map(([k, v]) => {
      const o = opOf(k), [lv, cls] = ccLevel(v.m, v.a, o);
      return `<div class="ccrow" data-op="${esc(k)}" title="${esc(o.Nama_operasi)} · ${v.m} lewat, ${v.a} mendekati"><div class="cctop"><span><b class="mono">${esc(k)}</b> ${esc(o.Nama_operasi)}</span><span class="mono ${cls}">${lv}</span></div>
        <div class="ccbar"><i class="r" style="width:${v.m / mx * 100}%"></i><i class="a" style="width:${v.a / mx * 100}%"></i></div></div>`;
    }).join("") || `<div class="empty">${T("no_alert")}</div>`;
    $("#ccStatus").querySelectorAll(".ccrow").forEach(r => r.addEventListener("click", () => { $("#fOps").value = r.dataset.op; render(); }));

    renderOpsMap(by, ops);

    const isDone = p => p.selesai === "Ya" || /^(Completed|Cancelled)$/i.test(p.status || "");
    const t0 = today();
    const feed = D.Prioritas.filter(p => !isDone(p) && inPort(p.operasi_key)).map(p => ({ p, d: toDate(p.tenggat) }))
      .sort((x, y) => (x.p.prioritas || "P9").localeCompare(y.p.prioritas || "P9") || ((x.d || 8.64e15) - (y.d || 8.64e15))).slice(0, 7);
    const MON = ["JAN","FEB","MAR","APR","MEI","JUN","JUL","AGU","SEP","OKT","NOV","DES"];
    $("#ccFeed").innerHTML = feed.map(({ p, d }) => {
      const n = d ? Math.round((d - t0) / 864e5) : null;
      const cls = n != null && n < 0 ? "fR" : n != null && n <= 7 ? "fA" : "fB";
      const tag = n == null ? "OPEN" : n < 0 ? "OVERDUE" : n === 0 ? "TODAY" : "T-" + n;
      return `<div class="ccf ${cls}"><div class="mono">${esc(p.prioritas || "")} · ${tag}${d ? ` · ${d.getDate()} ${MON[d.getMonth()]}` : ""} · ${esc(p.operasi_key || "")}</div><div>${esc(L(p, "tugas"))}</div></div>`;
    }).join("") || `<div class="empty">${T("none")}</div>`;
  }

  /* ---------- Jam 4 kota + muat ulang otomatis ---------- */
  function tickClocks() {
    document.querySelectorAll("#clocks [data-tz]").forEach(b => {
      try { b.textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: b.dataset.tz }); } catch (e) {}
    });
  }
  tickClocks(); setInterval(tickClocks, 20000);
  setInterval(() => { if (document.visibilityState === "visible") load(); }, 10 * 60 * 1000);

  /* ---------- Bar chart Perlu perhatian ---------- */
  function renderAlertChart(alert) {
    const el = $("#chartAlert");
    const by = {};
    alert.forEach(r => {
      const k = r.Kode_operasi || "(tanpa kode)";
      (by[k] ||= { kode: k, nama: r.Nama_operasi || "", Merah: [], Amber: [] })[r.Level_RAG].push(r);
    });
    const groups = Object.values(by).sort((a, b) => b.Merah.length - a.Merah.length || (b.Merah.length + b.Amber.length) - (a.Merah.length + a.Amber.length));
    if (!groups.length) { el.innerHTML = `<div class="empty">${T("no_alert")}</div>`; return; }
    const maxN = Math.max(...groups.map(g => g.Merah.length + g.Amber.length));
    const step = maxN <= 5 ? 1 : maxN <= 10 ? 2 : maxN <= 25 ? 5 : 10;
    const top = Math.ceil(maxN / step) * step;
    const pct = n => n / top * 100;
    el.innerHTML = groups.map((g, i) => `
      <div class="r" data-i="${i}">
        <div class="lab" title="${esc(g.kode)} ${esc(g.nama)}">${esc(g.kode)}<small>${esc(g.nama)}</small></div>
        <div class="track">
          ${g.Merah.length ? `<div class="seg Merah" data-rag="Merah" style="width:${pct(g.Merah.length)}%"></div>` : ""}
          ${g.Amber.length ? `<div class="seg Amber" data-rag="Amber" style="width:${pct(g.Amber.length)}%"></div>` : ""}
        </div>
        <div class="tot">${g.Merah.length + g.Amber.length}</div>
      </div>`).join("") +
      `<div class="axis"><span></span><div class="ticks">${Array.from({ length: top / step + 1 }, (_, j) => `<span style="left:${pct(j * step)}%">${j * step}</span>`).join("")}</div><span>item</span></div>`;

    const tip = $("#tip");
    const list = (rows, rag) => rows.length ? `<div><span class="k" style="background:var(--${rag})"></span>${rag}: ${rows.length}</div><ul>${rows.slice(0, 6).map(r => `<li>${fmtDate(toDate(r.Tanggal))} · ${esc(r.Uraian)}</li>`).join("")}${rows.length > 6 ? `<li>… ${rows.length - 6} lainnya</li>` : ""}</ul>` : "";
    el.querySelectorAll(".r").forEach(row => {
      const g = groups[row.dataset.i];
      row.addEventListener("mousemove", e => {
        tip.innerHTML = `<b>${esc(g.kode)} · ${esc(g.nama)}</b>${list(g.Merah, "Merah")}${list(g.Amber, "Amber")}`;
        tip.hidden = false;
        const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8);
        const y = Math.min(e.clientY + 14, innerHeight - tip.offsetHeight - 8);
        tip.style.left = x + "px"; tip.style.top = y + "px";
      });
      row.addEventListener("mouseleave", () => tip.hidden = true);
      row.addEventListener("click", e => {
        tip.hidden = true;
        const rag = e.target.dataset.rag || "";
        if (g.kode !== "(tanpa kode)") $("#fOps").value = g.kode;
        $("#fRag").value = rag; $("#fTab").value = ""; $("#fCari").value = "";
        render(); history.replaceState(null, "", "#item"); show("item");
      });
    });
  }

  /* ---------- Tabel ---------- */
  function table(rows, cols) {
    if (!rows.length) return `<tbody><tr><td>${T("no_data")}</td></tr></tbody>`;
    const cell = (c, v) => {
      if (c === "Level_RAG") return `<td><span class="pill ${esc(v)}">${esc(T(v))}</span></td>`;
      if (c === "Tanggal") return `<td class="date">${fmtDate(toDate(v))}</td>`;
      if (c === "Nilai_CHF") return `<td class="num">${fmtNum(toNum(v))}</td>`;
      return `<td>${esc(v)}</td>`;
    };
    return `<thead><tr>${cols.map(c => `<th data-col="${c}">${c.replace(/_/g, " ")}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${cols.map(c => cell(c, r[c])).join("")}</tr>`).join("")}</tbody>`;
  }

  let sortCol = "Tanggal", sortAsc = true, userSorted = false;
  /* ---------- Pencarian fleksibel (toleran salah ketik + padanan ID/EN) ---------- */
  const ALIAS = {
    gempa: ["earthquake", "EQ", "MDRID029"], flores: ["MDRID029", "NTT"], ntt: ["Flores", "MDRID029"],
    kekeringan: ["drought", "El Nino"], drought: ["kekeringan"], "el nino": ["drought", "ELNINO"],
    banjir: ["flood"], flood: ["banjir"], siklon: ["cyclone", "Senyar", "MDRID028"], senyar: ["MDRID028", "Sumatera"],
    sumatera: ["Senyar", "MDRID028"], aceh: ["Senyar", "MDRID028"], timor: ["MDRTL", "CVTL"], cvtl: ["Timor-Leste", "MDRTL"],
    laporan: ["report"], report: ["laporan"], transfer: ["dana", "fund"], dana: ["fund", "transfer"],
    tenggat: ["deadline"], deadline: ["tenggat"], asuransi: ["insurance"], pengadaan: ["procurement"],
    relawan: ["volunteer"], tunai: ["cash", "CVA", "MPCA"], cash: ["tunai", "CVA"], hunian: ["shelter"], shelter: ["hunian", "rumah"],
    rumah: ["shelter", "house"], air: ["water", "WASH"], kesehatan: ["health"], anggaran: ["budget"], budget: ["anggaran"],
    rapat: ["meeting"], keuangan: ["finance"], persetujuan: ["approval"], approval: ["persetujuan"], pelatihan: ["training"], malaysia: ["MRCS", "MDRMY"]
  };
  let ALIAS_FUSE = null;
  function fuzzyFilter(rows, q) {
    const words = q.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    if (!words.length) return rows;
    if (typeof Fuse === "undefined") return rows.filter(r => { const t = Object.values(r).join(" ").toLowerCase(); return words.every(w => t.includes(w)); });
    const fuse = new Fuse(rows, {
      keys: [{ name: "Uraian", weight: 3 }, { name: "Nama_operasi", weight: 2 }, { name: "Kode_operasi", weight: 2 }, "PIC_peran", "Status", "Jenis", "Tab", "ID"],
      threshold: 0.4, ignoreLocation: true, minMatchCharLength: 2, includeScore: true
    });
    ALIAS_FUSE ||= new Fuse(Object.keys(ALIAS), { threshold: 0.3 });
    const per = words.map(w => {
      const terms = new Set([w]);
      ALIAS_FUSE.search(w).slice(0, 1).forEach(h => ALIAS[h.item].forEach(a => terms.add(a)));
      const m = new Map();
      terms.forEach(t => fuse.search(t).forEach(r => { const s = m.get(r.item); if (s === undefined || r.score < s) m.set(r.item, r.score); }));
      return m;
    });
    const all = new Set(); per.forEach(m => m.forEach((v, k) => all.add(k)));
    return [...all].map(it => [it, per.reduce((a, m) => a + (m.has(it) ? m.get(it) : 1), 0) / per.length])
      .filter(x => x[1] <= 0.25).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  function renderItems() {
    const t = $("#fTab").value, rg = $("#fRag").value, q = $("#fCari").value.trim();
    let rows = fuzzyFilter(opsFilter(D.Gabungan).filter(r => (!t || r.Tab === t) && (!rg || r.Level_RAG === rg)), q);
    if (!q || userSorted) rows.sort((a, b) => {
      let x = a[sortCol] || "", y = b[sortCol] || "";
      if (sortCol === "Tanggal") { x = toDate(x) || new Date(8.64e15); y = toDate(y) || new Date(8.64e15); }
      if (sortCol === "Nilai_CHF") { x = toNum(x) ?? -Infinity; y = toNum(y) ?? -Infinity; }
      return (x > y ? 1 : x < y ? -1 : 0) * (sortAsc ? 1 : -1);
    });
    $("#tblItem").innerHTML = table(rows, ["ID", "Level_RAG", "Tanggal", "Kode_operasi", "Tab", "Jenis", "Uraian", "PIC_peran", "Nilai_CHF", "Status"]);
  }
  $("#tblItem").addEventListener("click", e => {
    const c = e.target.closest("th")?.dataset.col; if (!c) return;
    sortAsc = c === sortCol ? !sortAsc : true; sortCol = c; userSorted = true; renderItems();
  });

  /* ---------- Gantt (SVG) ---------- */
  /* ---------- Gantt per jalur (siklus DREF, dana, laporan, lapangan, monitoring) ---------- */
  const LANES = ["DREF", "Dana", "Laporan", "Lapangan", "Monitoring"];
  const LANE_OF_KAT = { tgt_laporan: "Laporan", tgt_publikasi: "DREF", tgt_transfer: "Dana", tgt_pembayaran: "Lapangan", tgt_rapat: "Monitoring", tgt_akhir_operasi: "Dana" };
  let HIDE_LANES = (() => { try { return JSON.parse(localStorage.getItem("drmLaneHide") || "[]"); } catch (e) { return []; } })();

  function renderGanttLegend() {
    const el = $("#gLegend"); if (!el) return;
    el.innerHTML = LANES.map(l => `<button type="button" class="lanebtn L-${l}${HIDE_LANES.includes(l) ? " off" : ""}" data-lane="${l}"><i></i>${esc(T("lane_" + l))}</button>`).join("") +
      `<span class="lgsep"></span><span><i class="dm-sw hollow"></i>${esc(T("g_tbc"))}</span><span><i class="dm-sw Merah"></i>${esc(T("lg_red"))}</span><span><i class="dm-sw Amber"></i>Amber</span><span><i class="dm-sw done"></i>${esc(T("Selesai"))}</span><span><i class="today-sw"></i>${esc(T("today"))}</span>`;
  }

  function ganttItems(o) {
    const k = o.Kode_operasi, out = [];
    (D.Fase || []).filter(f => f.operasi_key === k).forEach(f => {
      const s = toDate(f.mulai), e = toDate(f.selesai) || s;
      out.push({ lane: LANES.includes(f.jalur) ? f.jalur : "Monitoring", kind: f.jenis === "periode" ? "bar" : "pt", label: L(f, "uraian"), s, e,
        komp: (f.komponen || "").trim(), done: f.status === "Selesai", tbc: f.status === "Belum pasti", note: [f.sumber, f.catatan].filter(Boolean).join(" · "),
        rag: f.status === "Selesai" ? "Abu-abu" : ragOf(f.selesai || f.mulai, false) });
    });
    if (!out.some(x => x.lane === "DREF" && x.kind === "bar")) {
      const s = toDate(o.Tanggal_mulai), e = toDate(o.Tanggal_berakhir);
      if (s && e) out.push({ lane: "DREF", kind: "bar", label: T("g_ops"), s, e, done: false, tbc: false, note: "D_Operasi", rag: "Hijau" });
    }
    D.Jadwal.filter(j => j.Kode_operasi === k).forEach(j => {
      const d = toDate(j.Selesai_rencana);
      out.push({ lane: LANES.includes(j.Jalur) ? j.Jalur : (LANE_OF_KAT[j.Fase] || "Monitoring"), kind: "pt", label: j.Uraian, s: d, e: d,
        done: j.Done, tbc: false, note: [j.PIC_peran, j.Catatan].filter(Boolean).join(" · "), rag: j.Level_RAG || "Abu-abu" });
    });
    return out;
  }

  function renderGantt() {
    renderGanttLegend();
    const ops = opsFilter(D.Operasi);
    const rows = [];
    ops.forEach(o => {
      const items = ganttItems(o).filter(x => !HIDE_LANES.includes(x.lane));
      if (!items.length) return;
      rows.push({ type: "ops", label: o.Kode_operasi, sub: L(o, "Nama_operasi") || o.Nama_operasi });
      LANES.forEach(l => {
        const li = items.filter(x => x.lane === l).sort((a, b) => (a.s || 9e15) - (b.s || 9e15) || (a.kind === "bar" ? -1 : 1));
        if (!li.length) return;
        rows.push({ type: "lane", lane: l, label: T("lane_" + l) });
        li.filter(x => !x.komp).forEach(x => rows.push({ type: "item", ...x }));
        const komps = [...new Set(li.filter(x => x.komp).map(x => x.komp))]
          .sort((a, b) => a.split("›")[0].localeCompare(b.split("›")[0]) || a.length - b.length);
        komps.forEach(k => {
          const ki = li.filter(x => x.komp === k), ds = ki.filter(x => x.s);
          const sub = k.includes("›");
          rows.push({ type: "komp", lane: l, label: k, sub, s: ds.length ? new Date(Math.min(...ds.map(x => x.s))) : null, e: ds.length ? new Date(Math.max(...ds.map(x => x.e || x.s))) : null, n: ki.length });
          ki.forEach(x => rows.push({ type: "item", ind: sub ? 2 : 1, ...x }));
        });
      });
    });
    const dated = rows.filter(r => r.s);
    if (!dated.length) { $("#gantt").innerHTML = `<p style='padding:14px'>${esc(T("no_data"))}</p>`; return; }

    let min = new Date(Math.min(...dated.map(r => r.s), today()));
    let max = new Date(Math.max(...dated.map(r => r.e || r.s), today()));
    // Batasi rentang agar EAP 5 tahun tidak membuat semuanya gepeng: 6 bln ke belakang s.d. 12 bln ke depan
    const lo = new Date(today()); lo.setMonth(lo.getMonth() - 6);
    const hi = new Date(today()); hi.setMonth(hi.getMonth() + 12);
    if (min < lo) min = lo; if (max > hi) max = hi;
    min = new Date(min.getFullYear(), min.getMonth(), 1);
    max = new Date(max.getFullYear(), max.getMonth() + 1, 1);

    const LW = 340, RH = 24, TOP = 34, days = (max - min) / 864e5;
    const PW = Math.max(760, days * 3.2);
    const x = d => Math.min(PW, Math.max(0, ((d - min) / 864e5) / days * PW));
    const H = TOP + rows.length * RH + 10;
    const trunc = (s, n) => (s = String(s || "")).length > n ? s.slice(0, n - 1) + "…" : s;

    let lab = `<svg width="${LW}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
    let svg = `<svg width="${PW + 10}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
    rows.forEach((r, i) => {
      const y = TOP + i * RH;
      if (r.type === "ops") {
        lab += `<rect x="0" y="${y}" width="${LW}" height="${RH}" fill="var(--bg)"/>`;
        svg += `<rect x="0" y="${y}" width="${PW + 10}" height="${RH}" fill="var(--bg)"/>`;
        lab += `<text class="grp" x="10" y="${y + 16}"><title>${esc(r.label)} – ${esc(r.sub || "")}</title>${esc(trunc(r.label + " " + (r.sub || ""), 46))}</text>`;
      } else if (r.type === "lane") {
        lab += `<rect class="L-${r.lane} lanechip" x="14" y="${y + 8}" width="8" height="8" rx="2"/><text class="lanetx" x="28" y="${y + 16}">${esc(r.label)}</text>`;
      } else if (r.type === "komp") {
        lab += `<text class="komptx" x="${r.sub ? 52 : 40}" y="${y + 16}">${r.sub ? "↳ " : "▸ "}${esc(trunc(r.label, 34))} <tspan class="muted">(${r.n})</tspan></text>`;
      } else {
        const nd = r.s ? "" : ` <tspan class="muted">(${esc(T("g_nodate"))})</tspan>`;
        const ix = 40 + (r.ind || 0) * 12;
        lab += `<text class="${r.done ? "donetx" : ""}" x="${ix}" y="${y + 16}"><title>${esc(r.label)}${r.note ? "\n" + esc(r.note) : ""}</title>${esc(trunc(r.label, (r.s ? 42 : 26) - (r.ind || 0) * 2))}${nd}</text>`;
      }
    });
    for (let d = new Date(min); d <= max; d.setMonth(d.getMonth() + 1)) {
      const X = x(d);
      svg += `<line class="grid" x1="${X}" x2="${X}" y1="${TOP - 8}" y2="${H}"/>`;
      if (d < max) svg += `<text class="muted" x="${X + 4}" y="${TOP - 14}">${d.toLocaleDateString(LOC(), { month: "short", year: "2-digit" })}</text>`;
    }
    rows.forEach((r, i) => {
      if (r.type === "komp" && r.s) {
        const y = TOP + i * RH, x1 = x(r.s), x2 = Math.max(x(r.e), x1 + 2);
        svg += `<path class="kbr L-${r.lane}" d="M${x1} ${y + 18} v-6 h${x2 - x1} v6"><title>${esc(r.label)}\n${fmtDate(r.s)} – ${fmtDate(r.e)}</title></path>`;
      }
      if (r.type !== "item" || !r.s) return;
      const y = TOP + i * RH;
      const tip = `<title>${esc(r.label)}\n${fmtDate(r.s)}${r.e && +r.e !== +r.s ? " – " + fmtDate(r.e) : ""}${r.done ? "\n" + esc(T("Selesai")) : r.tbc ? "\n" + esc(T("g_tbc")) : ""}${r.note ? "\n" + esc(r.note) : ""}</title>`;
      const cls = `L-${r.lane}${r.done ? " done" : ""}${r.tbc ? " tbc" : ""}${!r.done && (r.rag === "Merah" || r.rag === "Amber") && r.kind === "pt" ? " st-" + r.rag : ""}`;
      if (r.kind === "bar" && r.e && r.e - r.s > 864e5) {
        const x1 = x(r.s), x2 = x(r.e);
        svg += `<rect class="gbar ${cls}" x="${x1}" y="${y + 7}" width="${Math.max(2, x2 - x1)}" height="${RH - 14}" rx="3">${tip}</rect>`;
      } else {
        const X = x(r.e || r.s);
        svg += `<path class="gdm ${cls}" d="M${X} ${y + 4} l8 8 l-8 8 l-8 -8z">${tip}</path>`;
      }
    });
    const Tx = x(today());
    svg += `<line class="today" x1="${Tx}" x2="${Tx}" y1="${TOP - 8}" y2="${H}"/></svg>`;
    lab += `</svg>`;
    $("#gantt").innerHTML = `<div class="glab">${lab}</div><div class="gscroll">${svg}</div>`;
    const sc = $("#gantt .gscroll");
    sc.scrollLeft = Math.max(0, Tx - sc.clientWidth / 3);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest(".lanebtn"); if (!b) return;
    const l = b.dataset.lane;
    HIDE_LANES = HIDE_LANES.includes(l) ? HIDE_LANES.filter(z => z !== l) : HIDE_LANES.concat(l);
    try { localStorage.setItem("drmLaneHide", JSON.stringify(HIDE_LANES)); } catch (er) {}
    renderGantt();
  });

  /* ---------- Navigasi & event ---------- */
  function show(v) {
    if (!document.getElementById("view-" + v)) v = "ringkasan";
    document.querySelectorAll("#nav button").forEach(b => b.classList.toggle("on", b.dataset.view === v));
    document.querySelectorAll(".view").forEach(s => s.classList.toggle("on", s.id === "view-" + v));
    if (v === "gantt") renderGantt();
  }
  $("#nav").addEventListener("click", e => {
    const v = e.target.dataset.view; if (!v) return;
    history.replaceState(null, "", "#" + v); show(v);
  });
  show(location.hash.slice(1));
  ["#fOps", "#fTab", "#fRag"].forEach(s => $(s).addEventListener("change", render));
  $("#portSw").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    PORT = b.dataset.port || "";
    try { localStorage.setItem("drmPort", PORT); } catch (er) {}
    $("#fOps").value = ""; fillOpsFilter(); render();
  });
  $("#fCari").addEventListener("input", () => { userSorted = false; const g = $("#gCari"); if (g) g.value = $("#fCari").value; renderItems(); });
  let gT = null;
  $("#gCari")?.addEventListener("input", e => {
    clearTimeout(gT);
    gT = setTimeout(() => {
      $("#fCari").value = e.target.value; userSorted = false;
      if (e.target.value.trim() && !$("#view-item").classList.contains("on")) { history.replaceState(null, "", "#item"); show("item"); }
      renderItems();
    }, 250);
  });
  $("#btnReload").addEventListener("click", load);
  $("#btnLang").addEventListener("click", e => {
    const want = e.target.dataset && e.target.dataset.lang;
    if (!want || want === LANG) return;
    LANG = want;
    try { localStorage.setItem("drmLang", LANG); } catch (e) {}
    applyLang();
    if (D.raw) {
      buildFromModel(D.raw);
      const st = $("#status");
      if (!st.classList.contains("err")) st.textContent = `${T("loaded")} ${D.loadedAt.toLocaleString(LOC())} · ${D.Gabungan.length} ${T("items")}, ${D.Operasi.length} ${T("ops")}`;
      const r0 = $("#fRag").value; fillOpsFilter(); $("#fTab").value = ""; $("#fRag").value = r0; render();
    }
  });
  applyLang();

  load();
})();
