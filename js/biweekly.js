/* Bi-weekly APRO OpsCoord: baca isian Kobo (tab F_Laporan_Operasi + F_Flag) dan buat file Word sesuai template CCD Jakarta */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const W = {
    id: { period: "Periode", op: "Operasi", part: "Bagian", rep: "Lapor", st: "Status", hl: "Highlight", fl: "Flag + challenge", yes: "Sudah", no: "Belum",
      delF: "Delegasi – flags & mitigation measures (satu per baris)", delH: "Delegasi – key operational highlights (satu per baris)",
      note: "Isi delegasi otomatis dari flag yang perlu dukungan APRO; boleh diubah. Isi kotak tidak disimpan.",
      dl: "Unduh laporan bi-weekly (.docx)", ok: "Laporan diunduh.", wait: "Data belum siap; tunggu sebentar.", nochg: "Tidak ada perubahan",
      intro: "Isian Kobo staf per operasi untuk periode terpilih. File Word mengikuti template CCD Jakarta (Delegation, Active Operations, Active EAPs/sEAPs)." },
    en: { period: "Period", op: "Operation", part: "Section", rep: "Reported", st: "Status", hl: "Highlights", fl: "Flags + challenges", yes: "Yes", no: "Not yet",
      delF: "Delegation – flags & mitigation measures (one per line)", delH: "Delegation – key operational highlights (one per line)",
      note: "Delegation flags are prefilled from flags needing APRO support; edit as needed. Box content is not saved.",
      dl: "Download bi-weekly report (.docx)", ok: "Report downloaded.", wait: "Data not ready yet; please wait.", nochg: "No changes",
      intro: "Staff Kobo inputs per operation for the selected period. The Word file follows the CCD Jakarta template (Delegation, Active Operations, Active EAPs/sEAPs)." }
  };
  let typed = false, period = "";
  const S = () => window.DRM_STATE || {};
  const w = k => (W[S().lang] || W.id)[k];
  const num = v => { const n = parseFloat(String(v ?? "").replace(",", ".")); return isNaN(n) ? null : n; };
  const curPeriod = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")} ${d.getDate() <= 15 ? "P1" : "P2"}`; };
  const M = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  function data() {
    const r = S().raw || {};
    return { ops: r.D_Operasi || [], lap: r.F_Laporan_Operasi || [], fl: r.F_Flag || [], per: r.D_Periode || [] };
  }
  function bwOps(d) {
    return d.ops.filter(o => num(o.urutan_biweekly) != null).sort((a, b) => num(a.urutan_biweekly) - num(b.urutan_biweekly));
  }
  function latest(d, key) {
    return d.lap.filter(s => s.operasi_key === key && s.periode_key === period).sort((a, b) => String(b.tgl_submit).localeCompare(String(a.tgl_submit)))[0];
  }

  function render() {
    const box = $("#view-biweekly"); if (!box) return;
    const d = data();
    $("#bwIntro").textContent = w("intro");
    $("#bwPerLab").textContent = w("period");
    const cur = curPeriod();
    if (!period) period = cur;
    const list = d.per.filter(p => p.periode_key <= cur).sort((a, b) => b.periode_key.localeCompare(a.periode_key)).slice(0, 12);
    $("#bwPeriod").innerHTML = list.map(p => `<option value="${esc(p.periode_key)}">${esc(p.tgl_mulai)} – ${esc(p.tgl_selesai)}</option>`).join("");
    $("#bwPeriod").value = period;
    const rows = bwOps(d).map(o => {
      const s = latest(d, o.operasi_key);
      const ch = s ? ["ch1", "ch2", "ch3"].filter(k => s[k]).length : 0;
      const nf = d.fl.filter(f => f.operasi_key === o.operasi_key && f.periode_key === period).length;
      return `<tr><td>${esc(o.operasi_key)}</td><td>${esc(o.bagian_biweekly)}</td>
        <td><span class="pill ${s ? "Hijau" : "Abu-abu"}">${s ? w("yes") : w("no")}</span></td>
        <td>${esc(s ? (s.status_label || (s.ada_perubahan === "No" ? w("nochg") : "")) : "")}</td>
        <td class="num">${s ? ["hl1", "hl2", "hl3", "hl4", "hl5"].filter(k => s[k]).length : 0}</td><td class="num">${nf + ch}</td></tr>`;
    }).join("");
    $("#bwTbl").innerHTML = `<thead><tr><th>${w("op")}</th><th>${w("part")}</th><th>${w("rep")}</th><th>${w("st")}</th><th>${w("hl")}</th><th>${w("fl")}</th></tr></thead><tbody>${rows}</tbody>`;
    $("#bwDelFLab").textContent = w("delF"); $("#bwDelHLab").textContent = w("delH"); $("#bwNote").textContent = w("note");
    $("#bwDl").textContent = w("dl");
    if (!typed) $("#bwDelF").value = d.fl.filter(f => f.periode_key === period && f.perlu_apro === "Yes")
      .map(f => `${f.operasi_key}: ${f.isu_en || f.isu}${f.mitigasi ? " Mitigation: " + f.mitigasi : ""}`).join("\n");
  }

  function report() {
    const d = data();
    if (!d.ops.length) return null;
    const pr = d.per.find(p => p.periode_key === period);
    const lines = id => $(id).value.split("\n").map(s => s.trim()).filter(Boolean);
    const d0 = pr ? pr.tgl_mulai : "", d1 = pr ? pr.tgl_selesai : "";
    const dateLabel = pr ? `${M[+d0.slice(5, 7) - 1]} ${+d0.slice(8, 10)} - ${+d1.slice(8, 10)}, ${d0.slice(0, 4)}` : period;
    const ops = bwOps(d).map(o => {
      const s = latest(d, o.operasi_key);
      const fs = d.fl.filter(f => f.operasi_key === o.operasi_key && f.periode_key === period)
        .map(f => [{ t: (f.isu_en || f.isu || "") + (f.mitigasi ? " " : "") }, ...(f.mitigasi ? [{ t: "Mitigation: ", b: true }, { t: f.mitigasi_en || f.mitigasi }] : [])]);
      const ch = s ? ["ch1", "ch2", "ch3"].map(k => s[k]).filter(Boolean).map(c => [{ t: "Challenge: ", b: true }, { t: c }]) : [];
      const hl = s ? ["hl1", "hl2", "hl3", "hl4", "hl5"].map(k => s[k]).filter(Boolean) : [];
      return { code: o.operasi_key, name: o.nama_apro || o.nama, am: o.appeal_manager, pm: o.project_manager, tf: o.time_frame_apro, part: o.bagian_biweekly, flags: [...fs, ...ch], highlights: hl, noChange: !!(s && s.ada_perubahan === "No") };
    });
    const file = pr ? `CCD Jakarta.${+d0.slice(8, 10)} - ${+d1.slice(8, 10)} ${M[+d0.slice(5, 7) - 1]} ${d0.slice(0, 4)}.docx` : `CCD Jakarta BiWeekly ${period}.docx`;
    return { dateLabel, delegation: "CCD Jakarta", delFlags: lines("#bwDelF"), delHl: lines("#bwDelH"), ops, file };
  }

  function download() {
    const msg = $("#bwMsg");
    const rep = report();
    if (!rep) { msg.textContent = w("wait"); return; }
    const blob = window.dcDocx.build(rep);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = rep.file;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    msg.textContent = w("ok") + " " + rep.file;
  }

  document.addEventListener("drm:data", render);
  document.addEventListener("DOMContentLoaded", () => {
    $("#bwPeriod").addEventListener("change", e => { period = e.target.value; typed = false; render(); });
    $("#bwDelF").addEventListener("input", () => { typed = true; });
    $("#bwDl").addEventListener("click", download);
    render();
  });
})();

window.dcDocx = (() => {
    const enc = new TextEncoder();
    const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
    const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const zip = (files) => {
      const parts = [], central = []; let off = 0;
      files.forEach(({ name, text }) => {
        const nb = enc.encode(name), db = enc.encode(text), crc = crc32(db);
        const h = new DataView(new ArrayBuffer(30));
        h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
        h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true); h.setUint16(26, nb.length, true);
        parts.push(new Uint8Array(h.buffer), nb, db);
        const c = new DataView(new ArrayBuffer(46));
        c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
        c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
        central.push(new Uint8Array(c.buffer), nb);
        off += 30 + nb.length + db.length;
      });
      const csize = central.reduce((a, b) => a + b.length, 0);
      const e = new DataView(new ArrayBuffer(22));
      e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
      return new Blob([...parts, ...central, new Uint8Array(e.buffer)]);
    };
    const x = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const run = (t, o = {}) => `<w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${o.sz || 22}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r>`;
    const p = (runs, o = {}) => `<w:p><w:pPr>${o.bullet ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : ''}<w:spacing w:before="0" w:after="${o.after == null ? 60 : o.after}"/></w:pPr>${runs}</w:p>`;
    const cell = (w, paras, o = {}) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ''}${o.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${o.fill}"/>` : ''}</w:tcPr>${paras || p('')}</w:tc>`;
    const borders = '<w:tblBorders><w:top w:val="single" w:sz="4" w:color="808080"/><w:left w:val="single" w:sz="4" w:color="808080"/><w:bottom w:val="single" w:sz="4" w:color="808080"/><w:right w:val="single" w:sz="4" w:color="808080"/><w:insideH w:val="single" w:sz="4" w:color="808080"/><w:insideV w:val="single" w:sz="4" w:color="808080"/></w:tblBorders>';
    const table = (w, grid, rows) => `<w:tbl><w:tblPr><w:tblW w:w="${w}" w:type="dxa"/>${borders}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="100" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${grid.map((g) => `<w:gridCol w:w="${g}"/>`).join('')}</w:tblGrid>${rows.map((r) => `<w:tr>${r}</w:tr>`).join('')}</w:tbl>`;
    const bullets = (items, none) => (items.length ? items : [none]).map((t) => (typeof t === 'string' ? p(run(t), { bullet: true }) : p(t.map((s) => run(s.t, s)).join(''), { bullet: true }))).join('');
    const build = (rep) => {
      const W1 = [2529, 6685], W2 = [3690, 5440];
      const red = (t, b) => p(run(t, { b, color: 'FFFFFF', sz: 28 }), { after: 0 });
      let body = table(9214, W1, [
        cell(W1[0], red('Delegation:'), { fill: 'C00000' }) + cell(W1[1], red(rep.delegation, true), { fill: 'C00000' }),
        cell(W1[0], red('Date:'), { fill: 'C00000' }) + cell(W1[1], red(rep.dateLabel, true), { fill: 'C00000' }),
        cell(9214, p(run('Flags & mitigation measures: ', { b: true, i: true }) + run('1-3 new risks or challenges within this reporting period, and any existing or planned mitigation measures to address the risk(s).', { i: true, sz: 20 })) + bullets(rep.delFlags, '-') + p('') + p(run('Key operational highlights: ', { b: true, i: true }) + run('2-5 operational updates and achievements within this reporting period, related to activity implementation, reporting commitments, finance, procurement, HR, funding, etc.', { i: true, sz: 20 })) + bullets(rep.delHl, '-'), { span: 2, fill: 'D9D9D9' }),
      ]);
      body += p('');
      const head = (o) => p(run(o.code + ' ', { b: true, color: 'FF0000' }), { after: 0 }) + p(run(o.name, { b: true }), { after: 0 })
        + (o.am ? p(run('Appeal Manager:', { b: true }) + run(' ' + o.am), { after: 0 }) : '')
        + (o.pm ? p(run('Project Manager:', { b: true }) + run(' ' + o.pm), { after: 0 }) : '')
        + (o.tf ? p(run('Time Frame:', { b: true }) + run(' ' + o.tf), { after: 0 }) : '');
      const right = (o) => p(run('Flags and mitigation measures:', { b: true })) + bullets(o.flags, o.noChange ? 'No changes since last reporting period.' : 'N/A') + p('') + p(run('Key operational highlights:', { b: true })) + bullets(o.highlights, o.noChange ? 'No changes since last reporting period.' : '-');
      const sec = (title) => cell(W2[0], p(run(title, { b: true }), { after: 0 }), { fill: 'D9D9D9' }) + cell(W2[1], p(''), { fill: 'D9D9D9' });
      const rows = [sec('Active Operations:')];
      rep.ops.filter((o) => o.part !== 'Active EAPs/sEAPs').forEach((o) => rows.push(cell(W2[0], head(o)) + cell(W2[1], right(o))));
      const eap = rep.ops.filter((o) => o.part === 'Active EAPs/sEAPs');
      if (eap.length) { rows.push(sec('Active EAPs/sEAPs: updates only required if there have been changes since last reporting period')); eap.forEach((o) => rows.push(cell(W2[0], head(o)) + cell(W2[1], right(o)))); }
      body += table(9130, W2, rows);
      const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
      const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${ns}><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
      const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${ns}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="259" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
      const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering ${ns}><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="\u2022"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="360" w:hanging="360"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/></w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`;
      return zip([
        { name: '[Content_Types].xml', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>' },
        { name: '_rels/.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
        { name: 'word/_rels/document.xml.rels', text: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>' },
        { name: 'word/document.xml', text: doc },
        { name: 'word/styles.xml', text: styles },
        { name: 'word/numbering.xml', text: numbering },
      ]);
    };
    return { build };
  })();
  
