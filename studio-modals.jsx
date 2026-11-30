// Studio modals — New Project, Edit Item, Export PDF preview.
(function () {
  const { useState } = React;
  const S = window.STUDIO_STYLES;
  const T = S.T;

  function ModalShell({ title, onClose, children, footer, width }) {
    return (
      <div style={S.modalOverlay} onClick={onClose}>
        <div style={{ ...S.modal, width: width || 540 }} onClick={e => e.stopPropagation()}>
          <div style={S.modalHead}>
            <div style={S.modalTitle}>{title}</div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: T.textMute, padding: 0, width: 28, height: 28 }}>×</button>
          </div>
          <div style={S.modalBody}>{children}</div>
          {footer && <div style={S.modalFoot}>{footer}</div>}
        </div>
      </div>
    );
  }

  function NewProjectModal({ onClose, onCreate }) {
    const [form, setForm] = useState({ name: '', client: '', shoot: '', location: '', status: 'planning' });
    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
    const submit = () => { if (!form.name) return; onCreate({ ...form, id: 'p' + Date.now(), items: [] }); onClose(); };
    const sCol = window.GEAR.statusColor[form.status] || { bg: '#f1ece2', fg: T.ink };
    const statuses = [
      { k: 'planning', l: 'Planning' },
      { k: 'active', l: 'Active' },
      { k: 'wrapped', l: 'Wrapped' },
    ];
    return (
      <div style={S.modalOverlay} onClick={onClose}>
        <div style={{ ...S.modal, width: 580, padding: 0 }} onClick={e => e.stopPropagation()}>
          {/* Branded header — paper texture, slip-card vibe */}
          <div style={{ background: '#faf7f2', padding: '24px 28px 20px', borderBottom: `1px solid ${T.paperEdge}`, position: 'relative', overflow: 'hidden' }}>
            <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, width: 4, background: T.orange }}></div>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <div style={{ fontFamily: S.mono, fontSize: 9, color: T.textMute, letterSpacing: '0.16em', textTransform: 'uppercase', marginBottom: 8 }}>The Gear App · New job slip</div>
                <div style={{ fontFamily: S.mono, fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.1 }}>{form.name || 'Untitled project'}</div>
                <div style={{ fontSize: 11, color: T.textMute, marginTop: 6, fontFamily: S.mono, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  {(form.client || 'No client')} · {(form.shoot || 'TBD')} · {(form.location || 'No location')}
                </div>
              </div>
              <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: T.textMute, padding: 0, width: 30, height: 30, lineHeight: 1 }}>×</button>
            </div>
          </div>

          {/* Body */}
          <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={S.field}>
              <label style={S.label}>Project name</label>
              <input style={{ ...S.input, fontSize: 15, padding: '11px 14px', fontFamily: S.mono, letterSpacing: '-0.01em' }} placeholder="e.g. Atlas Doc — Day 2" value={form.name} onChange={e => set('name', e.target.value)} autoFocus />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={S.field}>
                <label style={S.label}>Client</label>
                <input style={S.input} placeholder="Atlas Films" value={form.client} onChange={e => set('client', e.target.value)} />
              </div>
              <div style={S.field}>
                <label style={S.label}>Shoot dates</label>
                <input style={S.input} placeholder="Nov 14–18" value={form.shoot} onChange={e => set('shoot', e.target.value)} />
              </div>
            </div>
            <div style={S.field}>
              <label style={S.label}>Location</label>
              <input style={S.input} placeholder="Topanga, CA" value={form.location} onChange={e => set('location', e.target.value)} />
            </div>
            <div style={S.field}>
              <label style={S.label}>Status</label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {statuses.map(s => {
                  const active = form.status === s.k;
                  const c = window.GEAR.statusColor[s.k];
                  return (
                    <button key={s.k} onClick={() => set('status', s.k)} style={{
                      padding: '8px 14px', fontSize: 10, fontFamily: S.mono, fontWeight: 600,
                      letterSpacing: '0.1em', textTransform: 'uppercase',
                      border: active ? 'none' : `1px solid ${T.paperEdge}`,
                      background: active ? c.bg : 'transparent',
                      color: active ? c.fg : T.textMute, cursor: 'pointer',
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                    }}>
                      <span style={{ width: 6, height: 6, background: c.fg, opacity: active ? 1 : 0.5 }}></span>
                      {s.l}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ padding: '16px 28px', borderTop: `1px solid ${T.paperEdge}`, background: '#faf7f2', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ fontFamily: S.mono, fontSize: 9, color: T.textMute, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              Slip #{Date.now().toString().slice(-6)}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button style={S.btnG} onClick={onClose}>Cancel</button>
              <button style={{ ...S.btnP, opacity: form.name ? 1 : 0.45, cursor: form.name ? 'pointer' : 'not-allowed' }} disabled={!form.name} onClick={submit}>Create Project</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function EditItemModal({ item, onClose, onSave }) {
    const [form, setForm] = useState({ ...item });
    const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
    // Name and category of a catalog-linked item follow the database.
    const linked = !!item.equipment_id;
    const lockedStyle = linked ? { opacity: 0.6, cursor: 'not-allowed' } : null;
    return (
      <ModalShell title={item.id ? 'Edit Item' : 'New Item'} onClose={onClose} footer={
        <React.Fragment>
          <button style={S.btnG} onClick={onClose}>Cancel</button>
          <button style={S.btnP} onClick={() => { onSave(form); onClose(); }}>Save</button>
        </React.Fragment>
      }>
        <div style={{ display: 'flex', gap: 16 }}>
          <img src={window.GEAR.itemImage(form)} onError={(e) => { e.currentTarget.src = window.GEAR_PLACEHOLDER(form.category || 'Camera'); }} style={{ width: 88, height: 88, background: T.paperLight, objectFit: 'cover', flexShrink: 0 }} alt="" />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={S.label}>Item name</label>
            <input style={{ ...S.input, ...lockedStyle }} value={form.name || ''} onChange={e => set('name', e.target.value)} readOnly={linked} autoFocus={!linked} />
            {linked && <div style={{ fontSize: 11, opacity: 0.6 }}>Name and category come from the database.</div>}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={S.field}>
            <label style={S.label}>Category</label>
            <select style={{ ...S.input, ...lockedStyle }} value={form.category || 'Camera'} onChange={e => set('category', e.target.value)} disabled={linked}>
              {linked && form.category && !window.GEAR_CATEGORIES.includes(form.category) && <option>{form.category}</option>}
              {window.GEAR_CATEGORIES.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div style={S.field}>
            <label style={S.label}>Brand</label>
            <input style={S.input} value={form.brand || ''} onChange={e => set('brand', e.target.value)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Model</label>
            <input style={S.input} value={form.model || ''} onChange={e => set('model', e.target.value)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Serial</label>
            <input style={S.input} value={form.serial || ''} onChange={e => set('serial', e.target.value)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Quantity</label>
            <input type="number" style={S.input} value={form.qty || 1} onChange={e => set('qty', parseInt(e.target.value) || 1)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Value (USD)</label>
            <input type="number" style={S.input} value={form.value || 0} onChange={e => set('value', parseInt(e.target.value) || 0)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Location</label>
            <input style={S.input} value={form.location || ''} onChange={e => set('location', e.target.value)} />
          </div>
          <div style={S.field}>
            <label style={S.label}>Status</label>
            <select style={S.input} value={form.status || 'available'} onChange={e => set('status', e.target.value)}>
              <option value="available">Available</option>
              <option value="checked-out">Checked out</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>
        </div>
      </ModalShell>
    );
  }

  // `branding` (Free plan) stamps The Gear App on the sheet; Pro exports are
  // clean and show the studio name, if one is set, in its place.
  function ExportPDFModal({ project, items = [], mode = 'project', groups = [], branding = true, studioName, onUpgrade, onClose }) {
    const [showPhotos, setShowPhotos] = useState(true);
    const [density, setDensity] = useState('comfortable'); // 'tight' | 'comfortable'
    // Subheaders default on — for projects this groups by category (Camera /
    // Lens / etc.), for inventory by user-created group with an "Items"
    // bucket for ungrouped rows.
    const [showSubheaders, setShowSubheaders] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    // The PDF's title; starts as the project name and can be edited for this export.
    const [title, setTitle] = useState(project.name || '');
    const docTitle = title.trim() || project.name || 'Kit list';
    // Phones: the finished PDF, handed over by Share / Open. iOS ignores a
    // scripted download (and share() needs a fresh tap), so it's two steps.
    const [pdf, setPdf] = useState(null); // { blob, url, file }
    // Phones and other touch devices (including an iPhone set to "Request
    // Desktop Website") use the light jsPDF export; html2canvas can run them
    // out of memory.
    const narrow = window.STUDIO_AUTH ? window.STUDIO_AUTH.useIsMobile() : false;
    const isPhone = narrow || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 1;
    const sheetRef = React.useRef(null);
    const dropPdf = () => setPdf(p => { if (p) URL.revokeObjectURL(p.url); return null; });
    React.useEffect(() => dropPdf, []);
    React.useEffect(() => { dropPdf(); }, [showPhotos, density, showSubheaders, docTitle]);

    const totalQty = items.reduce((s, pi) => s + (pi.qty || 0), 0);
    const uniqueCount = items.length;
    const isTight = density === 'tight';
    const thumb = isTight ? 28 : 44;

    // Group items into named sections for the subheader render path.
    // Project: category. Inventory: group name (or "Items" if ungrouped).
    const sections = React.useMemo(() => {
      if (!showSubheaders) return null;
      const buckets = new Map();
      const ungroupedKey = mode === 'inventory' ? 'Items' : 'Other';
      let labelFor;
      if (mode === 'inventory') {
        const idToGroupName = new Map();
        (groups || []).forEach(g => g.itemIds.forEach(id => idToGroupName.set(id, g.name)));
        labelFor = (pi) => idToGroupName.get(pi.id) || ungroupedKey;
      } else {
        labelFor = (pi) => pi.category || ungroupedKey;
      }
      items.forEach(pi => {
        const k = labelFor(pi);
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(pi);
      });
      // Stable ordering: alphabetical, with the ungrouped fallback last.
      const keys = Array.from(buckets.keys()).filter(k => k !== ungroupedKey).sort((a, b) => a.localeCompare(b));
      if (buckets.has(ungroupedKey)) keys.push(ungroupedKey);
      return keys.map(k => ({ name: k, rows: buckets.get(k) }));
    }, [showSubheaders, items, mode, groups]);

    const colCount = showPhotos ? 4 : 3;
    // Print-friendly gridded sheet: ink rules and light fills only.
    const pdfLabel = { fontFamily: S.mono, fontSize: 8, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textMute };
    const pdfFact = { padding: '8px 16px', borderRight: `1px solid ${T.ink}`, minWidth: 0 };
    const pdfHead = { textAlign: 'left', padding: '7px 12px', fontFamily: S.mono, fontSize: 8, fontWeight: 400, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.textMute, borderRight: `1px solid ${T.ink}`, borderBottom: `1px solid ${T.ink}` };
    const pdfTitle = { fontFamily: S.mono, fontSize: 26, lineHeight: 1.1, letterSpacing: '0.01em', wordBreak: 'break-word' };
    const pdfCell = { borderRight: `1px solid ${T.ink}`, borderBottom: `1px solid ${T.ink}`, verticalAlign: 'middle' };

    // Inline every <img> as a data: URL before html2canvas runs. html2canvas
    // can only bake cross-origin images into the canvas when the source
    // server returns CORS headers, and many product CDNs don't — so fetching
    // each image to a Blob and replacing the src removes the CORS dependency
    // entirely. Falls back to the category placeholder if a fetch can't
    // succeed (e.g. truly no-CORS hosts) so the PDF row still has an icon.
    // Convert a remote URL into a data: URL. Tries the direct CORS fetch
    // first (works for Supabase Storage and other CORS-friendly hosts), then
    // falls through to our /api/proxy serverless route which re-serves
    // anything CORS-restricted with the right headers attached.
    // Each fetch gives up after a few seconds so one slow image host can't
    // leave the export stuck on "Generating…".
    const fetchToDataUrl = async (url) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(url, { mode: 'cors', cache: 'no-store', signal: ctrl.signal }).finally(() => clearTimeout(timer));
      if (!res.ok) throw new Error('fetch ' + res.status);
      const blob = await res.blob();
      return await new Promise((resolve, reject) => {
        const fr = new FileReader();
        fr.onload = () => resolve(fr.result);
        fr.onerror = reject;
        fr.readAsDataURL(blob);
      });
    };

    const inlineImagesAsDataUrls = async (node) => {
      const imgs = Array.from(node.querySelectorAll('img'));
      await Promise.all(imgs.map(async (img) => {
        if (!img.src || img.src.startsWith('data:')) return;
        const orig = img.src;
        try {
          img.src = await fetchToDataUrl(orig);
        } catch (e1) {
          try {
            // Fallback: our same-origin serverless image proxy.
            img.src = await fetchToDataUrl('/api/proxy?url=' + encodeURIComponent(orig));
          } catch (e2) {
            // Last resort — the category-shaped placeholder so the row isn't blank.
            const cat = img.getAttribute('data-category') || 'Camera';
            img.src = window.GEAR_PLACEHOLDER(cat);
          }
        }
        // Wait for the (possibly swapped) source to decode before html2canvas runs.
        if (!img.complete || img.naturalWidth === 0) {
          await new Promise(resolve => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
          });
        }
      }));
    };

    // A small JPEG thumbnail for the phone PDF, or null if the image can't be
    // had within a few seconds. Works from a Blob and an object URL rather
    // than a base64 data URL, and frees both straight away, so a long list of
    // large product photos doesn't push Safari past its memory limit.
    const fetchBlob = async (url) => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      try {
        const res = await fetch(url, { mode: 'cors', cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) throw new Error('fetch ' + res.status);
        return await res.blob();
      } finally { clearTimeout(timer); }
    };
    const thumbFor = async (url) => {
      let src = url, objectUrl = null;
      if (!url.startsWith('data:')) {
        let blob;
        try { blob = await fetchBlob(url); }
        catch (e1) {
          try { blob = await fetchBlob('/api/proxy?url=' + encodeURIComponent(url)); }
          catch (e2) { return null; }
        }
        src = objectUrl = URL.createObjectURL(blob);
      }
      try {
        return await new Promise(resolve => {
          const img = new Image();
          const timer = setTimeout(() => resolve(null), 4000);
          img.onload = () => {
            clearTimeout(timer);
            try {
              // SVGs without a size report 0×0 on iOS; treat those as square.
              const nw = img.naturalWidth || 120, nh = img.naturalHeight || 120;
              const k = Math.min(1, 120 / Math.max(nw, nh));
              const c = document.createElement('canvas');
              c.width = Math.max(1, Math.round(nw * k));
              c.height = Math.max(1, Math.round(nh * k));
              const ctx = c.getContext('2d');
              ctx.fillStyle = '#fff';
              ctx.fillRect(0, 0, c.width, c.height);
              ctx.drawImage(img, 0, 0, c.width, c.height);
              const out = { data: c.toDataURL('image/jpeg', 0.85), w: c.width, h: c.height };
              c.width = c.height = 0; // release the canvas's memory now (iOS keeps it otherwise)
              resolve(out);
            } catch (e) { resolve(null); }
          };
          img.onerror = () => { clearTimeout(timer); resolve(null); };
          img.src = src;
        });
      } finally {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    };

    // Phones: draw the list straight into a PDF with jsPDF, as text plus
    // small thumbnails. Rendering the whole sheet to one big canvas
    // (html2canvas) freezes iPhones on all but the shortest lists.
    const buildPhonePdf = async () => {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'pt', format: 'letter' });
      // Same ruled grid as the desktop sheet: ink lines, light fills only.
      const W = 612, H = 792, M = 36, right = W - M, TW = right - M;
      const ink = [25, 25, 25], mute = [122, 113, 106], orange = [255, 87, 12];
      const bar = [235, 229, 220], head = [244, 240, 234], many = [255, 233, 222];
      const th = showPhotos ? (isTight ? 22 : 34) : 0;
      const pad = isTight ? 5 : 9;
      const photoW = th ? th + 10 : 0, qtyW = 44, catW = 96;
      const nameX = M + photoW, catX = right - qtyW - catW, qtyX = right - qtyW, nameW = catX - nameX - 16;
      let y = M;
      const box = (x, yy, w, h, fill) => {
        doc.setDrawColor(...ink); doc.setLineWidth(0.75);
        if (fill) { doc.setFillColor(...fill); doc.rect(x, yy, w, h, 'FD'); } else doc.rect(x, yy, w, h);
      };
      const vline = (x, y1, y2) => { doc.setDrawColor(...ink); doc.setLineWidth(0.75); doc.line(x, y1, x, y2); };
      const label = (t, x, yy) => { doc.setFont('courier', 'normal'); doc.setFontSize(7); doc.setTextColor(...mute); doc.text(String(t).toUpperCase(), x, yy); };

      const thumbs = new Map();
      if (th) {
        // Three at a time: enough to be quick, few enough that only a handful
        // of full-size photos are ever decoded at once.
        const queue = items.slice();
        const worker = async () => {
          for (let pi; (pi = queue.shift());) {
            thumbs.set(pi.id, await thumbFor(window.GEAR_CLEAN_IMG(pi.image_url) || window.GEAR_PLACEHOLDER(pi.category)));
          }
        };
        await Promise.all([worker(), worker(), worker()]);
      }

      // Header box: title (+ logo or studio name), then a ruled facts row.
      const logo = branding ? await thumbFor('app-icon.jpg') : null;
      const mark = !branding && studioName ? String(studioName).toUpperCase() : '';
      doc.setFont('courier', 'bold'); doc.setFontSize(10);
      const markW = branding ? 64 : (mark ? doc.getTextWidth(mark) + 24 : 0);
      doc.setFontSize(20);
      const titleLines = doc.splitTextToSize(docTitle, TW - markW - 24);
      const titleH = 30 + titleLines.length * 22;
      box(M, y, TW, titleH);
      label(mode === 'inventory' ? 'Inventory' : 'Kit list', M + 12, y + 16);
      doc.setFont('courier', 'bold'); doc.setFontSize(20); doc.setTextColor(...ink);
      titleLines.forEach((line, i) => doc.text(line, M + 12, y + 38 + i * 22));
      if (markW) {
        vline(right - markW, y, y + titleH);
        if (logo) {
          const k = Math.min(36 / logo.w, 36 / logo.h);
          doc.addImage(logo.data, 'JPEG', right - markW / 2 - (logo.w * k) / 2, y + titleH / 2 - (logo.h * k) / 2, logo.w * k, logo.h * k);
        } else if (mark) {
          doc.setFont('courier', 'bold'); doc.setFontSize(10); doc.setTextColor(...ink); doc.text(mark, right - markW / 2, y + titleH / 2 + 3, { align: 'center' });
        }
      }
      y += titleH;
      const facts = mode === 'inventory'
        ? [['Exported', new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })]]
        : [['Client', project.client], ['Shoot', project.shoot], ['Location', project.location]];
      const numW = 66, factW = (TW - numW * 2) / facts.length, factH = 38;
      box(M, y, TW, factH);
      facts.forEach(([k, v], i) => {
        const x = M + i * factW;
        if (i) vline(x, y, y + factH);
        label(k, x + 10, y + 13);
        doc.setFont('courier', 'normal'); doc.setFontSize(10); doc.setTextColor(...ink);
        doc.text(doc.splitTextToSize(v || '—', factW - 20)[0] || '—', x + 10, y + 29);
      });
      [['Items', totalQty], ['Unique', uniqueCount]].forEach(([k, v], i) => {
        const x = right - numW * (2 - i);
        vline(x, y, y + factH);
        label(k, x + 10, y + 13);
        doc.setFont('courier', 'bold'); doc.setFontSize(14); doc.setTextColor(...orange);
        doc.text(String(v), x + 10, y + 31);
      });
      y += factH + 14;

      if (items.length === 0) {
        doc.setFont('courier', 'normal'); doc.setFontSize(9); doc.setTextColor(...mute);
        doc.text('NO ITEMS IN THIS LIST', W / 2, y + 30, { align: 'center' });
      } else {
        const colHead = () => {
          box(M, y, TW, 18, head);
          if (th) vline(nameX, y, y + 18);
          vline(catX, y, y + 18); vline(qtyX, y, y + 18);
          label('Item', nameX + 8, y + 12); label('Category', catX + 8, y + 12); label('Qty', qtyX + qtyW / 2 - 6, y + 12);
          y += 18;
        };
        // New page: repeat the column heads so each page reads on its own.
        const ensure = (h) => { if (y + h > H - M - 20) { doc.addPage(); y = M; colHead(); } };
        colHead();
        (sections || [{ name: null, rows: items }]).forEach(sec => {
          if (sec.name) {
            ensure(20 + Math.max(th, 12) + pad * 2); // keep the bar with its first row
            box(M, y, TW, 20, bar);
            doc.setFont('courier', 'bold'); doc.setFontSize(8); doc.setTextColor(...ink);
            doc.text(String(sec.name).toUpperCase(), M + 10, y + 13);
            doc.setTextColor(...orange);
            doc.text(String(sec.rows.reduce((n, pi) => n + (pi.qty || 0), 0)), right - 10, y + 13, { align: 'right' });
            y += 20;
          }
          sec.rows.forEach(pi => {
            doc.setFont('courier', 'normal'); doc.setFontSize(9.5);
            const lines = doc.splitTextToSize(pi.name || '', nameW);
            const h = Math.max(th + 8, lines.length * 12 + pad * 2);
            ensure(h);
            const mid = y + h / 2;
            box(M, y, TW, h);
            if (pi.qty > 1) { doc.setFillColor(...many); doc.rect(qtyX, y, qtyW, h, 'F'); box(M, y, TW, h); }
            if (th) {
              vline(nameX, y, y + h);
              const t = thumbs.get(pi.id);
              if (t) {
                const k = Math.min(th / t.w, (h - 8) / t.h, th / t.h);
                const w = t.w * k, ih = t.h * k;
                doc.addImage(t.data, 'JPEG', M + (photoW - w) / 2, mid - ih / 2, w, ih);
              }
            }
            vline(catX, y, y + h); vline(qtyX, y, y + h);
            doc.setFont('courier', 'normal'); doc.setFontSize(9.5); doc.setTextColor(...ink);
            const top = mid - (lines.length * 12) / 2 + 9;
            lines.forEach((line, i) => doc.text(line, nameX + 8, top + i * 12));
            doc.setFontSize(7); doc.setTextColor(...mute);
            doc.text((doc.splitTextToSize(String(pi.category || '').toUpperCase(), catW - 16)[0]) || '', catX + 8, mid + 3);
            doc.setFont('courier', 'bold'); doc.setFontSize(10); doc.setTextColor(...(pi.qty > 1 ? orange : ink));
            doc.text(`x${pi.qty}`, qtyX + qtyW / 2, mid + 3, { align: 'center' });
            y += h;
          });
        });
      }

      if (branding) {
        if (y + 30 > H - M) { doc.addPage(); y = M; }
        y += 18;
        doc.setFont('courier', 'normal'); doc.setFontSize(7); doc.setTextColor(...mute);
        doc.text('MADE WITH THE GEAR APP', M, y);
        doc.text('GEARAPP.IO', right, y, { align: 'right' });
      }
      return doc.output('blob');
    };

    const downloadPDF = async () => {
      const node = sheetRef.current;
      if (busy || (!isPhone && !node)) return;
      const filename = `${docTitle.replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'pull-list'}.pdf`;

      if (isPhone) {
        if (!window.jspdf) { setError('The PDF tool didn’t load. Check your connection and try again.'); return; }
        setBusy(true);
        setError('');
        try {
          const blob = await buildPhonePdf();
          dropPdf();
          setPdf({ blob, url: URL.createObjectURL(blob), file: new File([blob], filename, { type: 'application/pdf' }) });
        } catch (err) {
          console.warn('[Export] phone PDF failed:', err);
          setError('Couldn’t create the PDF. Try again, or turn Photos off.');
        } finally {
          setBusy(false);
        }
        return;
      }

      if (!window.html2pdf) return;
      setBusy(true);
      setError('');
      // html2canvas refuses to render elements that are positioned far off-
      // screen (the cloned-and-hidden approach was producing blank PDFs), so
      // mutate the visible preview's <img> srcs in place, generate the PDF,
      // then restore the original sources. The user briefly sees the images
      // swap to inlined data URLs during generation, which is acceptable.
      const imgs = Array.from(node.querySelectorAll('img'));
      const originalSrcs = imgs.map(img => img.getAttribute('src'));
      try {
        await inlineImagesAsDataUrls(node);
        await window.html2pdf().from(node).set({
          margin: [0.4, 0.5, 0.5, 0.5],
          filename,
          image: { type: 'jpeg', quality: 0.95 },
          html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', logging: false },
          jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
          pagebreak: { mode: ['css', 'legacy'], avoid: 'tr' },
        }).save();
      } catch (err) {
        console.warn('[Export] html2pdf failed:', err);
        setError('Couldn’t create the PDF. Try Compact, or turn Photos off for a long list.');
      } finally {
        // Restore original sources so the preview keeps showing actual remote
        // images (the data-URL versions would still look identical but are
        // wasteful to keep in memory after we're done generating).
        imgs.forEach((img, i) => {
          if (originalSrcs[i] != null) img.setAttribute('src', originalSrcs[i]);
        });
        setBusy(false);
      }
    };

    const canShare = !!(pdf && navigator.canShare && navigator.canShare({ files: [pdf.file] }));
    const sharePdf = async () => {
      try { await navigator.share({ files: [pdf.file], title: docTitle }); }
      catch (err) { if (err && err.name !== 'AbortError') setError('Sharing didn’t work. Use Open PDF instead.'); }
    };

    const toggleBtn = (active) => ({
      padding: '7px 14px',
      fontSize: 11,
      fontFamily: S.mono,
      fontWeight: 600,
      letterSpacing: '0.06em',
      textTransform: 'uppercase',
      border: `1px solid ${active ? T.orange : T.paperEdge}`,
      background: active ? '#fff3ed' : '#fff',
      color: active ? T.orange : T.ink,
      cursor: 'pointer',
    });

    // Phones: a full-screen sheet sized with inset (not vh, which iOS Safari
    // measures as if its toolbar weren't there, hiding the buttons), with the
    // options and a summary instead of the wide desktop preview.
    if (isPhone) {
      const sectionCount = sections ? sections.length : 0;
      return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, background: '#faf7f2', display: 'flex', flexDirection: 'column' }} role="dialog" aria-label="Export PDF">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 'calc(env(safe-area-inset-top) + 12px) 16px 12px', background: '#fff', borderBottom: `1px solid ${T.paperEdge}`, flexShrink: 0 }}>
            <div style={{ fontFamily: S.mono, fontSize: 16, fontWeight: 700 }}>Export PDF</div>
            <button onClick={onClose} disabled={busy} aria-label="Close" style={{ background: T.paperLight, border: 'none', width: 32, height: 32, fontSize: 18, lineHeight: 1, color: T.textMute, cursor: 'pointer' }}>×</button>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: '#fff', border: `1px solid ${T.paperEdge}`, padding: 16 }}>
              <div style={{ ...S.label, marginBottom: 6 }}>Full list</div>
              <input value={title} onChange={e => setTitle(e.target.value)} onBlur={() => { if (!title.trim()) setTitle(project.name || ''); }}
                     aria-label="PDF title" placeholder={project.name || 'Kit list'}
                     style={{ ...S.input, fontFamily: S.mono, fontSize: 20, padding: '8px 10px' }} />
              <div style={{ fontSize: 10, color: T.textMute, fontFamily: S.mono, marginTop: 4, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Title on the PDF · tap to edit</div>
              {[project.client, project.shoot, project.location].some(Boolean) && (
                <div style={{ fontSize: 12, color: T.textMute, marginTop: 4 }}>{[project.client, project.shoot, project.location].filter(Boolean).join(' · ')}</div>
              )}
              <div style={{ display: 'flex', gap: 24, fontFamily: S.mono, marginTop: 14 }}>
                <div><div style={{ ...S.label, fontSize: 9 }}>Items</div><div style={{ fontSize: 18, marginTop: 2 }}>{totalQty}</div></div>
                <div><div style={{ ...S.label, fontSize: 9 }}>Unique</div><div style={{ fontSize: 18, marginTop: 2 }}>{uniqueCount}</div></div>
                {sectionCount > 0 && <div><div style={{ ...S.label, fontSize: 9 }}>Sections</div><div style={{ fontSize: 18, marginTop: 2 }}>{sectionCount}</div></div>}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button style={toggleBtn(showPhotos)} onClick={() => setShowPhotos(v => !v)}>{showPhotos ? '✓' : '○'} Photos</button>
              <button style={toggleBtn(showSubheaders)} onClick={() => setShowSubheaders(v => !v)}>{showSubheaders ? '✓' : '○'} Subheaders</button>
              <button style={toggleBtn(isTight)} onClick={() => setDensity('tight')}>▤ Compact</button>
              <button style={toggleBtn(!isTight)} onClick={() => setDensity('comfortable')}>≡ Spacious</button>
            </div>
            {error && (
              <div style={{ background: '#fde6dd', color: T.err, border: `1px solid ${T.err}`, padding: '9px 12px', fontSize: 12, fontFamily: S.mono }}>{error}</div>
            )}
            {branding && onUpgrade && (
              <div style={{ fontSize: 11, color: T.textMute, fontFamily: S.mono, lineHeight: 1.5 }}>
                Free exports carry Gear branding. <a href="#" onClick={(e) => { e.preventDefault(); onUpgrade(); }} style={{ color: T.orange, fontWeight: 600 }}>Go Pro for clean exports</a>
              </div>
            )}
          </div>
          <div style={{ padding: '12px 16px calc(env(safe-area-inset-bottom) + 12px)', background: '#fff', borderTop: `1px solid ${T.paperEdge}`, display: 'flex', gap: 8, flexShrink: 0 }}>
            {pdf ? (
              <React.Fragment>
                <a href={pdf.url} target="_blank" rel="noopener" download={pdf.file.name} style={{ ...S.btnG, flex: 1, padding: 13, textAlign: 'center', textDecoration: 'none' }}>Open PDF</a>
                {canShare && <button style={{ ...S.btnP, flex: 1, padding: 13 }} onClick={sharePdf}>Share PDF</button>}
              </React.Fragment>
            ) : (
              <button style={{ ...S.btnP, flex: 1, padding: 13, opacity: busy ? 0.6 : 1 }} onClick={downloadPDF} disabled={busy}>{busy ? 'Generating…' : 'Create PDF'}</button>
            )}
          </div>
        </div>
      );
    }

    return (
      <ModalShell title="Export Full List" onClose={onClose} width={760} footer={
        <React.Fragment>
          <button style={S.btnG} onClick={onClose} disabled={busy}>Cancel</button>
          {pdf ? (
            <React.Fragment>
              <a href={pdf.url} target="_blank" rel="noopener" download={pdf.file.name} style={{ ...S.btnG, textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>Open PDF</a>
              {canShare && <button style={S.btnP} onClick={sharePdf}>Share PDF</button>}
            </React.Fragment>
          ) : (
            <button style={{ ...S.btnP, opacity: busy ? 0.6 : 1 }} onClick={downloadPDF} disabled={busy}>{busy ? 'Generating…' : isPhone ? 'Create PDF' : 'Download PDF'}</button>
          )}
        </React.Fragment>
      }>
        {/* Appearance toggles */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <button style={toggleBtn(showPhotos)} onClick={() => setShowPhotos(v => !v)}>{showPhotos ? '✓' : '○'} Photos</button>
          <button style={toggleBtn(showSubheaders)} onClick={() => setShowSubheaders(v => !v)}>{showSubheaders ? '✓' : '○'} Subheaders</button>
          <div style={{ width: 1, background: T.paperEdge }} />
          <button style={toggleBtn(isTight)} onClick={() => setDensity('tight')}>▤ Compact</button>
          <button style={toggleBtn(!isTight)} onClick={() => setDensity('comfortable')}>≡ Spacious</button>
        </div>

        {/* sheetRef wraps the receipt-style border directly so it appears in
            the exported PDF too. This was previously the source of an orphan
            trailing page, but only because pagebreak mode `avoid-all` forced
            the whole table onto a later page; with the current `avoid: 'tr'`
            mode the wrapper height matches the content and the border lays
            out cleanly across pages. */}
        {/* minWidth keeps the sheet at its desktop width on a phone (the
            preview scrolls sideways), so the PDF comes out the same. */}
        <div style={{ overflowX: 'auto' }}>
        <div ref={sheetRef} style={{ background: '#fff', padding: '28px 32px', minWidth: 680, color: T.ink }}>
            {/* Header: title + mark, then the shoot facts as a ruled grid */}
            <div style={{ border: `1.5px solid ${T.ink}` }}>
              <div style={{ display: 'flex', alignItems: 'stretch', borderBottom: `1px solid ${T.ink}` }}>
                <div style={{ flex: 1, minWidth: 0, padding: '14px 16px' }}>
                  <div style={{ ...pdfLabel, marginBottom: 6 }}>{mode === 'inventory' ? 'Inventory' : 'Kit list'}</div>
                  {busy ? (
                    <div style={pdfTitle}>{docTitle}</div>
                  ) : (
                    <input value={title} onChange={e => setTitle(e.target.value)} onBlur={() => { if (!title.trim()) setTitle(project.name || ''); }}
                           aria-label="PDF title" title="Click to edit the title" placeholder={project.name || 'Kit list'}
                           style={{ ...pdfTitle, display: 'block', width: '100%', border: 'none', borderBottom: '1px dashed #c2b7a9', background: 'transparent', padding: '0 0 2px', outline: 'none', color: T.ink }} />
                  )}
                </div>
                {branding ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 84, borderLeft: `1px solid ${T.ink}` }}>
                    <img src="app-icon.jpg" alt="The Gear App" style={{ width: 44, height: 44, display: 'block' }} />
                  </div>
                ) : studioName ? (
                  <div style={{ display: 'flex', alignItems: 'center', padding: '0 16px', borderLeft: `1px solid ${T.ink}`, fontFamily: S.mono, fontSize: 12, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                    {studioName}
                  </div>
                ) : null}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: mode === 'inventory' ? '1fr 90px 90px' : 'repeat(3, minmax(0, 1fr)) 90px 90px' }}>
                {mode !== 'inventory' && [['Client', project.client], ['Shoot', project.shoot], ['Location', project.location]].map(([k, v]) => (
                  <div key={k} style={pdfFact}>
                    <div style={pdfLabel}>{k}</div>
                    <div style={{ fontFamily: S.mono, fontSize: 12, marginTop: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v || '—'}</div>
                  </div>
                ))}
                {mode === 'inventory' && <div style={pdfFact}><div style={pdfLabel}>Exported</div><div style={{ fontFamily: S.mono, fontSize: 12, marginTop: 4 }}>{new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</div></div>}
                <div style={pdfFact}><div style={pdfLabel}>Items</div><div style={{ fontFamily: S.mono, fontSize: 18, marginTop: 2, color: T.orange }}>{totalQty}</div></div>
                <div style={{ ...pdfFact, borderRight: 'none' }}><div style={pdfLabel}>Unique</div><div style={{ fontFamily: S.mono, fontSize: 18, marginTop: 2, color: T.orange }}>{uniqueCount}</div></div>
              </div>
            </div>

            {items.length === 0 ? (
              <div style={{ marginTop: 16, padding: '40px 0', textAlign: 'center', border: `1px dashed ${T.ink}`, fontFamily: S.mono, fontSize: 11, color: T.textMute, textTransform: 'uppercase', letterSpacing: '0.08em' }}>No items in this list</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 16, fontSize: 12, border: `1.5px solid ${T.ink}` }}>
                <thead>
                  <tr style={{ background: '#f4f0ea' }}>
                    {showPhotos && <th style={{ ...pdfHead, width: thumb + 12 }}></th>}
                    <th style={pdfHead}>Item</th>
                    <th style={{ ...pdfHead, width: 120 }}>Category</th>
                    <th style={{ ...pdfHead, width: 56, textAlign: 'center', borderRight: 'none' }}>Qty</th>
                  </tr>
                </thead>
                {(() => {
                  const renderRow = (pi) => (
                    <tr key={pi.id} style={{ pageBreakInside: 'avoid' }}>
                      {showPhotos && (
                        <td style={{ ...pdfCell, padding: 4, width: thumb + 12 }}>
                          <div style={{ width: thumb, height: thumb, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                            <img src={pi.image_url || window.GEAR_PLACEHOLDER(pi.category)} onError={(e) => { e.currentTarget.src = window.GEAR_PLACEHOLDER(pi.category); }} data-category={pi.category || 'Camera'} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} alt="" />
                          </div>
                        </td>
                      )}
                      <td style={{ ...pdfCell, padding: isTight ? '5px 10px' : '10px 12px', fontFamily: S.mono, fontSize: 12 }}>{pi.name}</td>
                      <td style={{ ...pdfCell, padding: '0 10px', fontFamily: S.mono, fontSize: 9, letterSpacing: '0.08em', textTransform: 'uppercase', color: T.textMute }}>{pi.category}</td>
                      <td style={{ ...pdfCell, borderRight: 'none', textAlign: 'center', fontFamily: S.mono, fontSize: 13, background: pi.qty > 1 ? '#ffe9de' : '#fff', color: pi.qty > 1 ? T.orange : T.ink }}>×{pi.qty}</td>
                    </tr>
                  );
                  if (sections) {
                    return sections.map(sec => (
                      <tbody key={sec.name}>
                        <tr style={{ pageBreakAfter: 'avoid' }}>
                          <td colSpan={colCount} style={{ padding: '6px 12px', background: '#ebe5dc', borderTop: `1px solid ${T.ink}`, borderBottom: `1px solid ${T.ink}`, fontFamily: S.mono, fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                            <span style={{ display: 'flex', justifyContent: 'space-between' }}>
                              <span>{sec.name}</span>
                              <span style={{ color: T.orange }}>{sec.rows.reduce((s, pi) => s + (pi.qty || 0), 0)}</span>
                            </span>
                          </td>
                        </tr>
                        {sec.rows.map(renderRow)}
                      </tbody>
                    ));
                  }
                  return <tbody>{items.map(renderRow)}</tbody>;
                })()}
              </table>
            )}
            {branding && (
              <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', fontFamily: S.mono, fontSize: 9, color: T.textMute, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                <span>Made with The Gear App</span>
                <span>gearapp.io</span>
              </div>
            )}
        </div>
        </div>
        {error && (
          <div style={{ background: '#fde6dd', color: T.err, border: `1px solid ${T.err}`, padding: '9px 12px', fontSize: 12, fontFamily: S.mono, marginTop: 10 }}>{error}</div>
        )}
        {branding && onUpgrade && (
          <div style={{ fontSize: 11, color: T.textMute, fontFamily: S.mono, marginTop: 10 }}>
            Free exports carry Gear branding. <a href="#" onClick={(e) => { e.preventDefault(); onUpgrade(); }} style={{ color: T.orange, fontWeight: 600 }}>Go Pro for clean exports</a>
          </div>
        )}
      </ModalShell>
    );
  }

  // ─── Leave feedback ─────────────────────────────────────────────────
  function FeedbackModal({ email, page, onClose, onSend }) {
    const kinds = [['idea', 'Idea'], ['problem', 'Problem'], ['praise', 'Praise'], ['other', 'Other']];
    const [kind, setKind] = useState('idea');
    const [message, setMessage] = useState('');
    const [canContact, setCanContact] = useState(true);
    const [state, setState] = useState('idle'); // idle | sending | sent
    const [error, setError] = useState('');
    const send = async () => {
      if (!message.trim() || state === 'sending') return;
      setState('sending'); setError('');
      try {
        await onSend({ kind, message: message.trim(), canContact: canContact && !!email, email, page });
        setState('sent');
      } catch (e) {
        setError(e.message || 'Could not send. Try again.');
        setState('idle');
      }
    };
    const placeholder = {
      idea: 'What would make The Gear App more useful on your shoots?',
      problem: 'What went wrong, and what were you trying to do?',
      praise: 'What’s working well for you?',
      other: 'Tell us anything.',
    }[kind];
    return (
      <div style={S.modalOverlay} onClick={onClose}>
        <div style={{ ...S.modal, width: 520 }} onClick={e => e.stopPropagation()}>
          <div style={S.modalHead}>
            <div style={S.modalTitle}>Leave feedback</div>
            <button onClick={onClose} aria-label="Close" style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: T.textMute, padding: 0, width: 30, height: 30, lineHeight: 1 }}>×</button>
          </div>
          {state === 'sent' ? (
            <div style={{ ...S.modalBody, alignItems: 'flex-start' }}>
              <div style={{ fontFamily: S.mono, fontSize: 20 }}>Thanks — got it.</div>
              <div style={{ fontSize: 13, color: T.textMute, lineHeight: 1.5 }}>
                Every message is read. {canContact && email ? 'If we need more detail we’ll get in touch by email.' : ''}
              </div>
              <button style={S.btnP} onClick={onClose}>Done</button>
            </div>
          ) : (
            <React.Fragment>
              <div style={S.modalBody}>
                <div style={S.field}>
                  <label style={S.label}>What’s it about?</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', border: `1px solid ${T.ink}`, alignSelf: 'flex-start' }}>
                    {kinds.map(([k, l], i) => (
                      <button key={k} onClick={() => setKind(k)}
                        style={{ padding: '8px 14px', border: 'none', borderLeft: i ? `1px solid ${T.ink}` : 'none', background: kind === k ? T.orange : '#fff', color: kind === k ? '#fff' : T.ink, fontFamily: S.mono, fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', cursor: 'pointer' }}>
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={S.field}>
                  <label htmlFor="feedback-message" style={S.label}>Your feedback</label>
                  <textarea id="feedback-message" autoFocus value={message} onChange={e => setMessage(e.target.value.slice(0, 5000))}
                    onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }}
                    placeholder={placeholder} rows={6}
                    style={{ ...S.input, resize: 'vertical', lineHeight: 1.5, fontSize: 14, minHeight: 130 }} />
                </div>
                {email && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: T.ink, cursor: 'pointer' }}>
                    <input type="checkbox" checked={canContact} onChange={e => setCanContact(e.target.checked)} style={{ accentColor: T.orange, width: 15, height: 15 }} />
                    It’s OK to reply to me by email
                  </label>
                )}
                {error && <div style={{ fontSize: 12, color: T.err }}>{error}</div>}
              </div>
              <div style={S.modalFoot}>
                <button style={S.btnG} onClick={onClose}>Cancel</button>
                <button style={{ ...S.btnP, opacity: message.trim() && state !== 'sending' ? 1 : 0.5 }} disabled={!message.trim() || state === 'sending'} onClick={send}>
                  {state === 'sending' ? 'Sending…' : 'Send feedback'}
                </button>
              </div>
            </React.Fragment>
          )}
        </div>
      </div>
    );
  }

  // ─── Share a kit list ──────────────────────────────────────────────
  // Creates and manages the public link for a project (api/share.js serves it
  // to anyone, no account needed). Client, location and dates stay hidden
  // from visitors unless switched on here.
  function ShareModal({ project, session, onClose }) {
    // project.kind === 'inventory' shares the whole inventory instead of one kit list.
    const isInv = project.kind === 'inventory';
    const what = isInv ? 'inventory' : 'kit list';
    const [share, setShare] = useState(undefined); // undefined = loading, null = no link yet
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [copied, setCopied] = useState(false);
    const inputRef = React.useRef(null);
    const [title, setTitle] = useState(''); // inventory links only; blank = "Inventory"

    React.useEffect(() => {
      let live = true;
      window.GEAR_DB.loadShare(project.id, session, isInv ? 'inventory' : 'project')
        .then(row => { if (live) { setShare(row); setTitle((row && row.title) || ''); } })
        .catch(e => { if (live) { setError(e.message || 'Could not load sharing.'); setShare(null); } });
      return () => { live = false; };
    }, [project.id]);

    // The slug is for people reading the link; only the token after it matters.
    const slug = String((isInv ? share && share.title : project.name) || '').toLowerCase().normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30).replace(/-+$/, '') || (isInv ? 'inventory' : 'kit-list');
    const url = share ? `${window.location.origin}/s/${slug}-${share.token}` : '';

    const friendly = (e) => /foreign key|violates/i.test(e.message || '')
      ? "This project hasn't finished saving yet. Try again in a moment."
      : (e.message || 'Something went wrong. Try again.');
    const run = async (fn) => {
      setBusy(true); setError('');
      try { await fn(); } catch (e) { setError(friendly(e)); }
      setBusy(false);
    };
    const create = () => run(async () => { setShare(await window.GEAR_DB.createShare(project.id, session, isInv ? 'inventory' : 'project', title)); });
    const patch = (p) => run(async () => {
      const prev = share;
      setShare({ ...share, ...p });
      try { setShare(await window.GEAR_DB.updateShare(share.token, p, session)); }
      catch (e) { setShare(prev); throw e; }
    });
    // Saves when the field loses focus, on Enter, and when the window is closed.
    const saveTitle = () => {
      const next = title.trim();
      if (share && next !== (share.title || '')) patch({ title: next });
    };
    const close = () => { saveTitle(); onClose(); };
    const copy = async () => {
      try { await navigator.clipboard.writeText(url); }
      catch (e) { if (inputRef.current) { inputRef.current.select(); try { document.execCommand('copy'); } catch (e2) { /* selected for manual copy */ } } }
      setCopied(true); setTimeout(() => setCopied(false), 1800);
    };

    const options = isInv ? [] : [['show_client', 'client', project.client], ['show_location', 'location', project.location], ['show_dates', 'shoot dates', project.shoot]]
      .filter(([, , v]) => v && String(v).trim());
    const note = { fontSize: 13, lineHeight: 1.55, color: T.textMute };

    const titleField = isInv && (
      <div style={S.field}>
        <div style={S.label}>Title on the shared page</div>
        <input value={title} maxLength={80} placeholder="Inventory" aria-label="Title on the shared page"
               onChange={e => setTitle(e.target.value)} onBlur={saveTitle}
               onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} style={S.input} />
      </div>
    );

    return (
      <ModalShell title={isInv ? 'Share inventory' : 'Share kit list'} onClose={close} width={520}
        footer={
          <React.Fragment>
            {share && (
              <button style={{ ...S.btnG, marginRight: 'auto' }} disabled={busy} onClick={() => patch({ active: !share.active })}>
                {share.active ? 'Turn off link' : 'Turn on link'}
              </button>
            )}
            <button style={S.btnP} onClick={close}>Done</button>
          </React.Fragment>
        }>
        {share === undefined ? (
          <div style={{ ...note, fontFamily: S.mono, fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Loading…</div>
        ) : share === null ? (
          <React.Fragment>
            <div style={note}>Anyone with the link can see your {what} without an account: item names, photos, categories{isInv ? ', quantities and folder names' : ' and quantities'}. You can turn the link off whenever you like.</div>
            <div style={note}>{isInv ? 'Your name and email are not shown. The link always shows your current inventory, so changes you make appear on it.' : 'Your client, location and shoot dates stay hidden unless you choose to show them.'}</div>
            {titleField}
            <div><button style={S.btnP} disabled={busy} onClick={create}>{busy ? 'Creating…' : 'Create link'}</button></div>
          </React.Fragment>
        ) : (
          <React.Fragment>
            {titleField}
            <div style={S.field}>
              <div style={S.label}>Link</div>
              <div style={{ display: 'flex' }}>
                <input ref={inputRef} readOnly value={url} onFocus={e => e.target.select()} aria-label="Share link"
                       style={{ ...S.input, flex: 1, minWidth: 0, color: share.active ? T.ink : T.textMute }} />
                <button style={{ ...S.btnDark, minWidth: 92 }} onClick={copy}>{copied ? 'Copied' : 'Copy link'}</button>
              </div>
              <div style={{ ...note, fontSize: 12 }}>
                {share.active
                  ? `Anyone with this link can view the ${what}.`
                  : 'The link is off. Nobody can open it until you turn it back on.'}
                {' '}{share.views > 0 ? `Viewed ${share.views} time${share.views === 1 ? '' : 's'}.` : 'Not viewed yet.'}
              </div>
            </div>
            {options.length > 0 && (
              <div style={S.field}>
                <div style={S.label}>Show on the shared page</div>
                {options.map(([key, label, value]) => (
                  <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, cursor: busy ? 'default' : 'pointer', minWidth: 0 }}>
                    <input type="checkbox" checked={!!share[key]} disabled={busy} onChange={e => patch({ [key]: e.target.checked })} style={{ accentColor: T.orange, width: 15, height: 15, margin: 0, flexShrink: 0 }} />
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>Show {label} <span style={{ color: T.textMute }}>({String(value)})</span></span>
                  </label>
                ))}
              </div>
            )}
          </React.Fragment>
        )}
        {error && <div role="alert" style={{ fontSize: 13, color: T.err }}>{error}</div>}
      </ModalShell>
    );
  }

  window.STUDIO_MODALS = { NewProjectModal, EditItemModal, ExportPDFModal, FeedbackModal, ShareModal };
})();
