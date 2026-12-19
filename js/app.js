/* DRM Dashboard – baca CSV dari Google Sheet (Publish to web) */
(() => {
  const C = window.DRM_CONFIG;
  const $ = s => document.querySelector(s);
  const RAG = ["Merah", "Amber", "Hijau", "Abu-abu"];
  const D = { Operasi: [], Jadwal: [], Gabungan: [] };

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
  const fmtNum = n => n == null ? "" : n.toLocaleString("id-ID", { maximumFractionDigits: 0 });
  const fmtDate = d => d ? d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "";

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
  function buildFromModel(T) {
    const lab = Object.fromEntries((T.D_Status || []).map(s => [s.status_key, s.label]));
    const ops = T.D_Operasi || [];
    const nama = Object.fromEntries(ops.map(o => [o.operasi_key, o.nama]));

    // Serapan budget terbaru per operasi (budget vs pengeluaran, baris tanpa sektor)
    const wbsOps = {};
    (T.D_Proyek_WBS || []).forEach(w => { if (w.operasi_key) wbsOps[w.wbs_key] = w.operasi_key; });
    const pair = {};
    (T.F_Keuangan || []).filter(r => !r.sektor_key).forEach(r => {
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
        Kode_operasi: o.operasi_key, Nama_operasi: o.nama, Mekanisme: o.mekanisme, Negara: o.negara_key,
        Portofolio: o.portofolio, Tanggal_mulai: o.tgl_mulai, Tanggal_berakhir: o.tgl_selesai, Budget_CHF: o.total_budget_chf,
        Status_operasi: end && end < today() ? "Selesai masa operasi" : (lab[o.status_key] || ""),
        Langkah: o.langkah_berikutnya, Serapan: serapan[o.operasi_key] || null
      };
    });

    const items = [];
    (T.F_Tenggat || []).forEach(t => items.push({
      ID: t.tenggat_id, Tab: "Tenggat", Jenis: t.kategori_key, Kode_operasi: t.operasi_key, Nama_operasi: nama[t.operasi_key] || "",
      Tanggal: t.tgl_jatuh_tempo, Uraian: t.kewajiban, PIC_peran: t.pembuat, Status: t.selesai === "Ya" ? "Selesai" : (lab[t.status_key] || t.catatan || ""),
      Level_RAG: ragOf(t.tgl_jatuh_tempo, t.selesai === "Ya")
    }));
    (T.F_Tindak_Lanjut || []).forEach(a => items.push({
      ID: a.tindakan_id, Tab: "Tindak lanjut", Jenis: a.prioritas, Kode_operasi: a.operasi_key, Nama_operasi: nama[a.operasi_key] || "",
      Tanggal: a.tgl_target, Uraian: a.uraian, PIC_peran: "", Status: a.selesai === "Ya" ? "Selesai" : "Terbuka",
      Level_RAG: ragOf(a.tgl_target, a.selesai === "Ya")
    }));
    (T.F_Flag || []).forEach(f => items.push({
      ID: f.flag_id, Tab: "Flag", Jenis: f.kategori_key, Kode_operasi: f.operasi_key, Nama_operasi: nama[f.operasi_key] || "",
      Tanggal: "", Uraian: f.isu + (f.mitigasi ? " — Mitigasi: " + f.mitigasi : ""), PIC_peran: f.perlu_apro === "Yes" ? "Perlu APRO" : "",
      Status: lab[f.status_key] || f.status_key, Level_RAG: f.status_key === "tutup" ? "Abu-abu" : "Amber"
    }));
    (T.F_Transfer || []).forEach(t => items.push({
      ID: t.transfer_id, Tab: "Transfer", Jenis: t.jenis, Kode_operasi: t.operasi_key, Nama_operasi: nama[t.operasi_key] || "",
      Tanggal: t.tanggal, Uraian: t.jenis, PIC_peran: "", Nilai_CHF: t.nilai_chf, Status: lab[t.status_key] || t.status_key,
      Level_RAG: t.status_key === "cek" ? "Amber" : "Abu-abu"
    }));
    D.Gabungan = items;

    // Gantt: tenggat sebagai milestone per operasi
    D.Jadwal = (T.F_Tenggat || []).map(t => ({
      Kode_operasi: t.operasi_key, Uraian: t.kewajiban, Fase: t.kategori_key, PIC_peran: t.pembuat,
      Selesai_rencana: t.tgl_jatuh_tempo, Status: t.selesai === "Ya" ? "Selesai" : "", Level_RAG: ragOf(t.tgl_jatuh_tempo, t.selesai === "Ya")
    }));
  }

  async function load() {
    const st = $("#status");
    st.className = "status"; st.textContent = "Memuat data…";
    try {
      const names = Object.keys(C.TABS);
      const res = await Promise.all(names.map(fetchTab));
      const T = {}; names.forEach((n, i) => T[n] = res[i]);
      buildFromModel(T);
      fillOpsFilter();
      render();
      st.textContent = `Data dimuat ${new Date().toLocaleString("id-ID")} · ${D.Gabungan.length} item, ${D.Operasi.length} operasi`;
    } catch (e) {
      st.className = "status err";
      st.textContent = "Gagal memuat data. Cek link Publish to web dan gid di js/config.js. (" + e.message + ")";
      console.error(e);
    }
  }

  function fillOpsFilter() {
    const sel = $("#fOps"), cur = sel.value;
    sel.innerHTML = '<option value="">Semua operasi</option>' +
      D.Operasi.map(o => `<option value="${esc(o.Kode_operasi)}">${esc(o.Kode_operasi)} – ${esc(o.Nama_operasi)}</option>`).join("");
    sel.value = cur;
    const tabs = [...new Set(D.Gabungan.map(r => r.Tab).filter(Boolean))];
    $("#fTab").innerHTML = '<option value="">Semua tab</option>' + tabs.map(t => `<option>${esc(t)}</option>`).join("");
    $("#fRag").innerHTML = '<option value="">Semua RAG</option>' + RAG.map(t => `<option>${t}</option>`).join("");
  }

  const opsFilter = rows => { const k = $("#fOps").value; return k ? rows.filter(r => r.Kode_operasi === k) : rows; };

  function render() { renderRingkasan(); renderGantt(); renderItems(); }

  /* ---------- Ringkasan ---------- */
  function renderRingkasan() {
    const g = opsFilter(D.Gabungan);
    const cnt = r => g.filter(x => x.Level_RAG === r).length;
    const ops = opsFilter(D.Operasi);
    const aktif = ops.filter(o => !/selesai|tutup|batal/i.test(o.Status_operasi || "")).length;
    $("#kpi").innerHTML = [
      ["", aktif, "Operasi aktif"],
      ["Merah", cnt("Merah"), "Merah (lewat tenggat)"],
      ["Amber", cnt("Amber"), "Amber (≤ ambang hari)"],
      ["Hijau", cnt("Hijau"), "Hijau"],
      ["", g.length, "Total item"]
    ].map(([c, v, l]) => `<div class="tile ${c}"><div class="v">${v}</div><div class="l">${l}</div></div>`).join("");

    const alert = g.filter(r => r.Level_RAG === "Merah" || r.Level_RAG === "Amber")
      .sort((a, b) => (toDate(a.Tanggal) || 0) - (toDate(b.Tanggal) || 0));
    renderAlertChart(alert);
    $("#tblAlert").innerHTML = table(alert, ["Level_RAG", "Tanggal", "Kode_operasi", "Tab", "Jenis", "Uraian", "PIC_peran", "Status"]);

    $("#opsCards").innerHTML = ops.map(o => {
      const end = toDate(o.Tanggal_berakhir);
      const sisa = end ? Math.round((end - today()) / 864e5) : null;
      const items = D.Gabungan.filter(r => r.Kode_operasi === o.Kode_operasi);
      const st0 = toDate(o.Tanggal_mulai);
      const waktu = st0 && end && end > st0 ? Math.max(0, Math.min(100, Math.round((today() - st0) / (end - st0) * 100))) : null;
      const m = items.filter(r => r.Level_RAG === "Merah").length, a = items.filter(r => r.Level_RAG === "Amber").length;
      return `<div class="card"><b>${esc(o.Kode_operasi)}</b><div class="sub">${esc(o.Nama_operasi)}</div>
        <div class="row"><span>${esc(o.Mekanisme || "")} · ${esc(o.Negara || "")}</span><span>${esc(o.Status_operasi || "")}</span></div>
        <div class="row"><span>${fmtDate(toDate(o.Tanggal_mulai))} – ${fmtDate(end)}</span><span>${sisa == null ? "" : sisa >= 0 ? sisa + " hari lagi" : "lewat " + -sisa + " hari"}</span></div>
        <div class="row"><span>Budget CHF ${fmtNum(toNum(o.Budget_CHF)) || "–"}</span><span><span class="pill Merah">${m}</span> <span class="pill Amber">${a}</span></span></div>
        ${waktu == null ? "" : `<div class="pbar" title="Waktu berjalan ${waktu}%"><div class="pfill" style="width:${waktu}%"></div>${o.Serapan ? `<div class="pmark" style="left:calc(${Math.min(o.Serapan.pct, 100)}% - 1px)" title="Serapan ${o.Serapan.pct}%"></div>` : ""}</div>
        <div class="row small"><span>Waktu ${waktu}%</span><span>${o.Serapan ? `Serapan ${String(o.Serapan.pct).replace(".", ",")}% (${esc(o.Serapan.ket)})` : "Serapan: belum ada data"}</span></div>`}
        ${o.Langkah ? `<div class="next">→ ${esc(o.Langkah)}</div>` : ""}</div>`;
    }).join("") || "<p>Tidak ada operasi.</p>";
  }

  /* ---------- Bar chart Perlu perhatian ---------- */
  function renderAlertChart(alert) {
    const el = $("#chartAlert");
    const by = {};
    alert.forEach(r => {
      const k = r.Kode_operasi || "(tanpa kode)";
      (by[k] ||= { kode: k, nama: r.Nama_operasi || "", Merah: [], Amber: [] })[r.Level_RAG].push(r);
    });
    const groups = Object.values(by).sort((a, b) => b.Merah.length - a.Merah.length || (b.Merah.length + b.Amber.length) - (a.Merah.length + a.Amber.length));
    if (!groups.length) { el.innerHTML = '<div class="empty">Tidak ada item Merah atau Amber. 👍</div>'; return; }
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
    if (!rows.length) return "<tbody><tr><td>Tidak ada data.</td></tr></tbody>";
    const cell = (c, v) => {
      if (c === "Level_RAG") return `<td><span class="pill ${esc(v)}">${esc(v)}</span></td>`;
      if (c === "Tanggal") return `<td class="date">${fmtDate(toDate(v))}</td>`;
      if (c === "Nilai_CHF") return `<td class="num">${fmtNum(toNum(v))}</td>`;
      return `<td>${esc(v)}</td>`;
    };
    return `<thead><tr>${cols.map(c => `<th data-col="${c}">${c.replace(/_/g, " ")}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${cols.map(c => cell(c, r[c])).join("")}</tr>`).join("")}</tbody>`;
  }

  let sortCol = "Tanggal", sortAsc = true;
  function renderItems() {
    const t = $("#fTab").value, rg = $("#fRag").value, q = $("#fCari").value.toLowerCase();
    let rows = opsFilter(D.Gabungan).filter(r =>
      (!t || r.Tab === t) && (!rg || r.Level_RAG === rg) &&
      (!q || Object.values(r).join(" ").toLowerCase().includes(q)));
    rows.sort((a, b) => {
      let x = a[sortCol] || "", y = b[sortCol] || "";
      if (sortCol === "Tanggal") { x = toDate(x) || new Date(8.64e15); y = toDate(y) || new Date(8.64e15); }
      if (sortCol === "Nilai_CHF") { x = toNum(x) ?? -Infinity; y = toNum(y) ?? -Infinity; }
      return (x > y ? 1 : x < y ? -1 : 0) * (sortAsc ? 1 : -1);
    });
    $("#tblItem").innerHTML = table(rows, ["ID", "Level_RAG", "Tanggal", "Kode_operasi", "Tab", "Jenis", "Uraian", "PIC_peran", "Nilai_CHF", "Status"]);
  }
  $("#tblItem").addEventListener("click", e => {
    const c = e.target.closest("th")?.dataset.col; if (!c) return;
    sortAsc = c === sortCol ? !sortAsc : true; sortCol = c; renderItems();
  });

  /* ---------- Gantt (SVG) ---------- */
  function renderGantt() {
    const ops = opsFilter(D.Operasi);
    const rows = [];
    ops.forEach(o => {
      const s = toDate(o.Tanggal_mulai), e = toDate(o.Tanggal_berakhir);
      rows.push({ type: "ops", label: `${o.Kode_operasi}`, sub: o.Nama_operasi, s, e });
      D.Jadwal.filter(j => j.Kode_operasi === o.Kode_operasi)
        .sort((a, b) => (toDate(a.Mulai_rencana || a.Selesai_rencana) || 0) - (toDate(b.Mulai_rencana || b.Selesai_rencana) || 0))
        .forEach(j => {
          const e2 = toDate(j.Selesai_aktual) || toDate(j.Selesai_rencana);
          const s2 = toDate(j.Mulai_rencana) || e2;
          rows.push({ type: "task", label: j.Uraian, sub: [j.Fase, j.PIC_peran].filter(Boolean).join(" · "), s: s2, e: e2, rag: j.Level_RAG || "Abu-abu", status: j.Status });
        });
    });
    const dated = rows.filter(r => r.s && r.e);
    if (!dated.length) { $("#gantt").innerHTML = "<p style='padding:14px'>Belum ada tanggal untuk digambar.</p>"; return; }

    let min = new Date(Math.min(...dated.map(r => r.s), today()));
    let max = new Date(Math.max(...dated.map(r => r.e), today()));
    min = new Date(min.getFullYear(), min.getMonth(), 1);
    max = new Date(max.getFullYear(), max.getMonth() + 1, 1);

    const LW = 320, RH = 26, TOP = 34, days = (max - min) / 864e5;
    const PW = Math.max(700, days * 3.2);
    const x = d => ((d - min) / 864e5) / days * PW;
    const H = TOP + rows.length * RH + 10;
    const trunc = (s, n) => (s = String(s || "")).length > n ? s.slice(0, n - 1) + "…" : s;

    // Kolom label (tetap di kiri)
    let lab = `<svg width="${LW}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
    // Kolom waktu (bisa digeser)
    let svg = `<svg width="${PW + 10}" height="${H}" xmlns="http://www.w3.org/2000/svg">`;
    rows.forEach((r, i) => {
      const y = TOP + i * RH;
      if (r.type === "ops") {
        lab += `<rect x="0" y="${y}" width="${LW}" height="${RH}" fill="var(--bg)"/>`;
        svg += `<rect x="0" y="${y}" width="${PW + 10}" height="${RH}" fill="var(--bg)"/>`;
      }
      const txt = r.type === "ops" ? r.label + " " + (r.sub || "") : r.label;
      lab += `<text class="${r.type === "ops" ? "grp" : ""}" x="${r.type === "ops" ? 10 : 22}" y="${y + 17}"><title>${esc(r.label)}${r.sub ? " – " + esc(r.sub) : ""}</title>${esc(trunc(txt, 44))}</text>`;
    });
    for (let d = new Date(min); d <= max; d.setMonth(d.getMonth() + 1)) {
      const X = x(d);
      svg += `<line class="grid" x1="${X}" x2="${X}" y1="${TOP - 8}" y2="${H}"/>`;
      if (d < max) svg += `<text class="muted" x="${X + 4}" y="${TOP - 14}">${d.toLocaleDateString("id-ID", { month: "short", year: "2-digit" })}</text>`;
    }
    rows.forEach((r, i) => {
      if (!(r.s && r.e)) return;
      const y = TOP + i * RH, x1 = x(r.s), x2 = x(r.e);
      const tip = `<title>${esc(r.label)}\n${fmtDate(r.s)} – ${fmtDate(r.e)}${r.status ? "\n" + esc(r.status) : ""}</title>`;
      if (r.type === "ops") svg += `<rect class="ops" x="${x1}" y="${y + 6}" width="${Math.max(2, x2 - x1)}" height="${RH - 12}" rx="3">${tip}</rect>`;
      else if (x2 - x1 < 4) svg += `<path class="${esc(r.rag)}" d="M${x2} ${y + 5} l7 8 l-7 8 l-7 -8z">${tip}</path>`;
      else svg += `<rect class="bar ${esc(r.rag)}" x="${x1}" y="${y + 7}" width="${x2 - x1}" height="${RH - 14}" rx="3">${tip}</rect>`;
    });
    const T = x(today());
    svg += `<line class="today" x1="${T}" x2="${T}" y1="${TOP - 8}" y2="${H}"/></svg>`;
    lab += `</svg>`;
    $("#gantt").innerHTML = `<div class="glab">${lab}</div><div class="gscroll">${svg}</div>`;
    const sc = $("#gantt .gscroll");
    sc.scrollLeft = Math.max(0, T - sc.clientWidth / 3);
  }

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
  $("#fCari").addEventListener("input", renderItems);
  $("#btnReload").addEventListener("click", load);
  $("#foot").textContent = "Sumber: Google Sheet DRM Dashboard – Data Model · data dibaca langsung saat halaman dibuka";

  load();
})();
