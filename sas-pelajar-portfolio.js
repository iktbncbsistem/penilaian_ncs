// ============================================================================
// MODUL PELAJAR & SEMAKAN AI: RAK 3 e-PORTFOLIO, KANVAS LUKISAN, TULISAN TANGAN
// Fail: sas-pelajar-portfolio.js (Dimuatkan selepas sas-kbs-ai.js)
// ============================================================================

let semPortfolioAktif = 1;
let bilUlanganSemasa = 0;
let masaKebalKamera = 0;
let konteksKanvasMap = {};
let sejarahKanvasMap = {};
let tetapanAlatKanvas = {};
let jawapanModalSemasa = [];

// 0. SUNTIK GAYA CSS & TAB PORTAL PELAJAR (DEWAN UJIAN vs RAK 3 e-PORTFOLIO)
function suntikAntaramukaPelajarPortfolio() {
  if (!document.getElementById('gaya-kanvas-sas')) {
    document.head.insertAdjacentHTML('beforeend', `
      <style id="gaya-kanvas-sas">
        .benarkan-taip { -webkit-user-select: text !important; user-select: text !important; }
      </style>
    `);
  }

  const skrinDaftar = document.getElementById('skrin-pelajar-daftar');
  if (!skrinDaftar || document.getElementById('nav-tab-pelajar')) return;

  skrinDaftar.classList.remove('max-w-2xl');
  skrinDaftar.classList.add('max-w-5xl');

  const kotakUjianAsal = skrinDaftar.firstElementChild;
  kotakUjianAsal.id = 'panel-pelajar-ujian';
  kotakUjianAsal.classList.add('max-w-2xl', 'mx-auto');

  skrinDaftar.insertAdjacentHTML('afterbegin', `
    <div id="nav-tab-pelajar" class="bg-white rounded-2xl shadow-sm p-3 mb-5 flex flex-wrap justify-center sm:justify-between items-center gap-2 border border-slate-200">
      <div class="flex flex-wrap gap-2">
        <button type="button" id="btn-tab-pel-ujian" onclick="tukarTabPelajar('ujian')"
          class="bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition">
          📝 Dewan Penilaian &amp; Tugasan
        </button>
        <button type="button" id="btn-tab-pel-portfolio" onclick="tukarTabPelajar('portfolio')"
          class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-2">
          <span>📚 Rak 3 e-Portfolio Saya</span>
          <span id="lencana-peti-kertas" class="hidden bg-red-600 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">0</span>
        </button>
      </div>
      <span class="text-[11px] text-slate-500 font-semibold px-2">1 Akaun Sepanjang Pengajian (Sem 1 – Diploma)</span>
    </div>
  `);

  skrinDaftar.insertAdjacentHTML('beforeend', `
    <div id="panel-pelajar-portfolio" class="hidden space-y-6">
      <!-- Profil Kulit Portfolio D1C(a): Gambar Pasport & Elektif -->
      <div class="bg-white rounded-2xl shadow-sm p-5 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-4">
          <div class="w-16 h-20 rounded-lg border-2 border-slate-300 bg-rose-50/60 overflow-hidden flex items-center justify-center shrink-0">
            <img id="pratonton-pasport-akaun" src="" class="hidden w-full h-full object-cover">
            <span id="teks-tiada-pasport" class="text-[9px] text-center font-bold text-slate-500 leading-tight px-1">Tiada<br>Foto<br>Pasport</span>
          </div>
          <div class="space-y-1">
            <h3 class="font-bold text-sm sm:text-base text-slate-900">Tetapan Kulit Portfolio Rasmi — Lampiran D1C(a)</h3>
            <p class="text-xs text-slate-500">Gambar berukuran pasport ini dipaparkan secara automatik pada ketiga-tiga kulit depan e-Portfolio anda.</p>
            <div class="flex flex-wrap items-center gap-2 pt-1">
              <input type="file" id="input-muatnaik-pasport" accept="image/*" class="hidden" onchange="simpanFotoPasportPelajar(event)">
              <button type="button" id="btn-tukar-pasport" onclick="document.getElementById('input-muatnaik-pasport').click()"
                class="bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold px-3 py-1.5 rounded-lg transition">
                📷 Muat Naik Gambar Pasport
              </button>
              <select id="pilih-elektif-pelajar" onchange="simpanElektifPelajar()"
                class="border rounded-lg px-2.5 py-1.5 text-xs font-bold bg-slate-50 text-slate-800">
                <option value="ISLAM">Elektif: UIS 110 (Pengetahuan Islam)</option>
                <option value="MORAL">Elektif: UML 110 (Pendidikan Moral)</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Pilihan Semester 1 - 5+ -->
      <div class="bg-white rounded-2xl shadow-sm p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <span class="text-xs font-extrabold uppercase text-slate-600">Pilih Rak Semester:</span>
        <div class="flex flex-wrap gap-1.5" id="tab-sem-portfolio">
          ${[1,2,3,4,5].map(n => `
            <button type="button" onclick="pilihSemPortfolio(${n})" id="btn-psem-${n}"
              class="btn-psem border rounded-xl px-3.5 py-2 text-xs font-bold transition">
              SEM ${n} ${n === 5 ? '(Diploma)' : ''}
            </button>
          `).join('')}
        </div>
      </div>

      <!-- Peti Kertas Sedia Difailkan (Telah Disahkan PS & PVS / PP & PPD) -->
      <div class="bg-amber-50/80 border-2 border-amber-300 rounded-2xl p-5 space-y-3">
        <div class="flex flex-wrap justify-between items-center gap-2">
          <div>
            <h4 class="font-extrabold text-sm text-amber-950">📥 Peti Kertas Telah Disahkan — Sedia Dimasukkan ke Portfolio</h4>
            <p class="text-xs text-amber-800">Kertas di bawah telah lengkap disahkan oleh Pengajar &amp; Pegawai Verifikasi. Klik <strong>Masukkan ke Portfolio</strong> untuk menjilidnya ke dalam buku anda.</p>
          </div>
        </div>
        <div id="senarai-peti-disahkan" class="space-y-2"></div>
        <div id="senarai-peti-menunggu" class="pt-2 border-t border-amber-200/80"></div>
      </div>

      <!-- Rak 3 Set e-Portfolio -->
      <div class="grid md:grid-cols-3 gap-5" id="rak-tiga-portfolio"></div>
    </div>
  `);
}

function tukarTabPelajar(tab) {
  const u = document.getElementById('panel-pelajar-ujian');
  const p = document.getElementById('panel-pelajar-portfolio');
  const bu = document.getElementById('btn-tab-pel-ujian');
  const bp = document.getElementById('btn-tab-pel-portfolio');

  if (tab === 'portfolio') {
    u.classList.add('hidden');
    p.classList.remove('hidden');
    bp.className = 'bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition flex items-center gap-2';
    bu.className = 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition';
    muatDataRakPortfolio();
  } else {
    p.classList.add('hidden');
    u.classList.remove('hidden');
    bu.className = 'bg-blue-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-sm transition';
    bp.className = 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-2';
  }
}

// Pembantu Tukar DataURL ke Blob (Kalis CSP & Mesra Offline Sync)
function dataUrlKeBlob(dataUrl) {
  const bahagian = dataUrl.split(',');
  const mime = bahagian[0].match(/:(.*?);/)?.[1] || 'image/jpeg';
  const bstr = atob(bahagian[1]);
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while (n--) u8[n] = bstr.charCodeAt(n);
  return new Blob([u8], { type: mime });
}

async function kecilkanImejKeDataUrl(fail, maksPx = 1200, kualiti = 0.76) {
  const bitmap = await createImageBitmap(fail);
  let w = bitmap.width, h = bitmap.height;
  if (w > maksPx || h > maksPx) {
    if (w > h) { h = Math.round((h * maksPx) / w); w = maksPx; }
    else { w = Math.round((w * maksPx) / h); h = maksPx; }
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  return c.toDataURL('image/jpeg', kualiti);
}

// ============================================================================
// 1. PENGURUSAN PROFIL PORTFOLIO & RAK 3 SET e-PORTFOLIO PELAJAR
// ============================================================================
async function simpanFotoPasportPelajar(ev) {
  const fail = ev.target.files?.[0];
  if (!fail || !profilPelajar) return;
  const btn = document.getElementById('btn-tukar-pasport');
  btn.disabled = true;
  btn.innerText = 'Memampat & memuat naik...';
  try {
    const dataUrl = await kecilkanImejKeDataUrl(fail, 480, 0.82);
    const blob = dataUrlKeBlob(dataUrl);
    const laluan = `pasport/${bersihkanKp(profilPelajar.no_kp)}_${Date.now()}.jpg`;
    const { error: upErr } = await db.storage.from('evidens-sas').upload(laluan, blob, { contentType: 'image/jpeg' });
    if (upErr) throw new Error(upErr.message);

    const { data: pub } = db.storage.from('evidens-sas').getPublicUrl(laluan);
    const { error: dbErr } = await db.from('akaun_pelajar').update({ url_foto_pasport: pub.publicUrl }).eq('id', profilPelajar.id);
    if (dbErr) throw new Error(dbErr.message);

    profilPelajar.url_foto_pasport = pub.publicUrl;
    kemaskiniPaparanProfilPasport();
    alert('✓ Gambar berukuran pasport berjaya disimpan!');
  } catch (e) {
    alert('Gagal memuat naik gambar pasport: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '📷 Muat Naik Gambar Pasport';
  }
}

async function simpanElektifPelajar() {
  if (!profilPelajar) return;
  const nilai = document.getElementById('pilih-elektif-pelajar').value;
  await db.from('akaun_pelajar').update({ elektif_agama: nilai }).eq('id', profilPelajar.id);
  profilPelajar.elektif_agama = nilai;
  pilihSemester(parseInt(profilPelajar.semester) || 1);
  muatDataRakPortfolio();
}

function kemaskiniPaparanProfilPasport() {
  if (!profilPelajar) return;
  const img = document.getElementById('pratonton-pasport-akaun');
  const txt = document.getElementById('teks-tiada-pasport');
  const sel = document.getElementById('pilih-elektif-pelajar');
  if (sel) sel.value = profilPelajar.elektif_agama || 'ISLAM';
  if (profilPelajar.url_foto_pasport && img) {
    img.src = profilPelajar.url_foto_pasport;
    img.classList.remove('hidden');
    txt?.classList.add('hidden');
  }
}

function pilihSemPortfolio(sem) {
  semPortfolioAktif = sem;
  document.querySelectorAll('.btn-psem').forEach(b => {
    b.className = 'btn-psem border rounded-xl px-3.5 py-2 text-xs font-bold bg-slate-50 text-slate-700 hover:border-blue-600 transition';
  });
  const aktif = document.getElementById(`btn-psem-${sem}`);
  if (aktif) aktif.className = 'btn-psem border border-blue-800 rounded-xl px-3.5 py-2 text-xs font-bold bg-blue-800 text-white shadow-sm transition';
  muatDataRakPortfolio();
}

async function muatDataRakPortfolio() {
  if (!profilPelajar) return;
  kemaskiniPaparanProfilPasport();

  const kpBersih = bersihkanKp(profilPelajar.no_kp);
  const kpSengkang = formatKpSengkang(kpBersih);

  const [{ data: subjekList }, { data: semuaRekod }, { data: semuaItemFail }] = await Promise.all([
    db.from('subjek_umum').select('*').eq('semester', semPortfolioAktif).eq('aktif', true).order('kod_subjek'),
    db.from('rekod_calon').select('*, kertas_penilaian(*)').or(`no_kp.eq.${kpBersih},no_kp.eq.${kpSengkang}`).order('tarikh_ujian', { ascending: true }),
    db.from('item_portfolio_pelajar').select('*').eq('no_kp', kpBersih).eq('semester', semPortfolioAktif)
  ]);

  const rekodSem = (semuaRekod || []).filter(r => parseInt(r.kertas_penilaian?.semester || 1) === semPortfolioAktif);
  const setSudahFail = new Set((semuaItemFail || []).map(i => i.rekod_id));

  // Asingkan kertas yang telah disahkan penuh (PS+PVS / PP+PPD) tetapi belum difailkan pelajar
  const sediaFail = rekodSem.filter(r => r.status === 'DISAHKAN_PPD' && !setSudahFail.has(r.id));
  const masihProses = rekodSem.filter(r => r.status !== 'DISAHKAN_PPD');

  const lencana = document.getElementById('lencana-peti-kecil') || document.getElementById('lencana-peti-kertas');
  if (lencana) {
    if (sediaFail.length > 0) {
      lencana.innerText = sediaFail.length;
      lencana.classList.remove('hidden');
    } else {
      lencana.classList.add('hidden');
    }
  }

  const bekasSedia = document.getElementById('senarai-peti-disahkan');
  if (!sediaFail.length) {
    bekasSedia.innerHTML = `<p class="text-xs text-amber-800/80 italic py-2">Tiada kertas baharu menunggu untuk difailkan pada Semester ${semPortfolioAktif}.</p>`;
  } else {
    bekasSedia.innerHTML = sediaFail.map(r => {
      const k = r.kertas_penilaian || {};
      const kat = k.kategori_kertas === 'UMUM_KBS' ? 'UMUM_KBS' : (String(k.kod_unit || '').includes('Z-009') ? 'CORE_JPK' : 'TEKNIKAL_JPK');
      const namaKat = kat === 'UMUM_KBS' ? 'Portfolio Subjek Umum' : (kat === 'CORE_JPK' ? 'Portfolio Core Abilities' : 'Portfolio Teknikal');
      const labelUlangan = r.bil_ulangan > 0 ? `<span class="ml-1.5 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold">Ulangan ${r.bil_ulangan}</span>` : '';
      return `
        <div class="bg-white border border-amber-300 rounded-xl p-3 flex flex-wrap justify-between items-center gap-3 shadow-sm">
          <div>
            <p class="text-xs font-extrabold text-slate-900">${k.kod_unit || ''} — ${k.nama_unit || ''} ${labelUlangan}</p>
            <p class="text-[11px] text-slate-600">Markah: <strong>${r.peratus}% (${r.keputusan})</strong> • ✓ Telah Disahkan Penuh</p>
          </div>
          <button type="button" onclick="failkanKePortfolio('${r.id}', '${kat}', ${semPortfolioAktif}, '${k.kod_subjek || ''}')"
            class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow transition">
            📁 Masukkan ke ${namaKat}
          </button>
        </div>
      `;
    }).join('');
  }

  const bekasMenunggu = document.getElementById('senarai-peti-menunggu');
  if (masihProses.length > 0) {
    bekasMenunggu.innerHTML = `
      <p class="text-[11px] font-bold text-amber-900 mb-1.5">⏳ Dalam Proses Semakan &amp; Pengesahan Pengajar (${masihProses.length} kertas — belum boleh difailkan):</p>
      <div class="flex flex-wrap gap-2">
        ${masihProses.map(r => {
          const k = r.kertas_penilaian || {};
          const st = r.status === 'SELESAI'
            ? (k.kategori_kertas === 'UMUM_KBS' ? 'Menunggu PS' : 'Menunggu PP')
            : (k.kategori_kertas === 'UMUM_KBS' ? 'Menunggu PVS' : 'Menunggu PPD');
          return `<span class="text-[11px] bg-white/80 border border-amber-200 px-2.5 py-1 rounded-lg text-slate-700">🔒 <strong>${k.kod_unit}</strong>: ${k.nama_unit} (<em>${st}</em>)</span>`;
        }).join('')}
      </div>
    `;
  } else {
    bekasMenunggu.innerHTML = '';
  }

  // Tapis 5 Subjek Umum mengikut elektif pelajar (ISLAM -> UIS 110, MORAL -> UML 110)
  const elektif = profilPelajar.elektif_agama || 'ISLAM';
  const subjekPelajar = (subjekList || []).filter(s => {
    if (s.jenis_ambil === 'ELEKTIF_ISLAM') return elektif === 'ISLAM';
    if (s.jenis_ambil === 'ELEKTIF_MORAL') return elektif === 'MORAL';
    return true;
  });

  const bilUmum = (semuaItemFail || []).filter(i => i.jenis_portfolio === 'UMUM_KBS').length;
  const bilCore = (semuaItemFail || []).filter(i => i.jenis_portfolio === 'CORE_JPK').length;
  const bilTek = (semuaItemFail || []).filter(i => i.jenis_portfolio === 'TEKNIKAL_JPK').length;

  const senaraiSemakUmumHtml = subjekPelajar.length
    ? subjekPelajar.map(s => {
        const kira = (semuaItemFail || []).filter(i => i.kod_subjek === s.kod_subjek).length;
        return `<div class="flex justify-between text-[11px] py-1 border-b border-slate-100">
          <span class="font-semibold text-slate-700">${s.kod_subjek} — ${s.nama_subjek}</span>
          <span class="font-bold ${kira > 0 ? 'text-emerald-700' : 'text-slate-400'}">${kira} evidens</span>
        </div>`;
      }).join('')
    : `<p class="text-[11px] text-slate-400 italic">Tiada subjek umum berdaftar bagi Semester ${semPortfolioAktif}.</p>`;

  document.getElementById('rak-tiga-portfolio').innerHTML = `
    <!-- SET 1: PORTFOLIO SUBJEK UMUM (LAMPIRAN D1C(a)) -->
    <div class="bg-white rounded-2xl shadow-md border-2 border-rose-200 overflow-hidden flex flex-col justify-between">
      <div>
        <div class="bg-gradient-to-r from-rose-100 to-rose-50 p-4 border-b border-rose-200">
          <div class="flex justify-between items-start">
            <span class="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-600 text-white">Set 1 • Aktif Digital</span>
            <span class="text-[10px] font-mono font-bold text-rose-900">LAMPIRAN “D1C(a)”</span>
          </div>
          <h4 class="font-extrabold text-base text-slate-900 mt-2">📘 Portfolio Subjek Umum</h4>
          <p class="text-[11px] text-slate-600">Sistem Penilaian CGPA (PS &amp; PVS) • Sem ${semPortfolioAktif}</p>
        </div>
        <div class="p-4 space-y-2">
          <p class="text-[11px] font-bold text-slate-500 uppercase">Kandungan Fail (${bilUmum} Kertas Difailkan):</p>
          <div>${senaraiSemakUmumHtml}</div>
        </div>
      </div>
      <div class="p-4 pt-0">
        <a href="eportfolio.html?sem=${semPortfolioAktif}&jenis=UMUM_KBS" target="_blank"
          class="block text-center w-full bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold py-3 rounded-xl shadow transition">
          📖 Buka &amp; Selak Buku e-Portfolio
        </a>
      </div>
    </div>

    <!-- SET 2: PORTFOLIO CORE ABILITIES (JPK) -->
    <div class="bg-white rounded-2xl shadow-md border border-blue-200 overflow-hidden flex flex-col justify-between">
      <div>
        <div class="bg-gradient-to-r from-blue-900 to-blue-800 text-white p-4">
          <div class="flex justify-between items-start">
            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/40">Set 2 • Core Abilities</span>
            <span class="text-[10px] font-mono text-blue-200">Z-009 JPK</span>
          </div>
          <h4 class="font-extrabold text-base mt-2">📗 Portfolio Core Abilities</h4>
          <p class="text-[11px] text-blue-200">Pengesahan PP, PPD &amp; PPL • Sem ${semPortfolioAktif}</p>
        </div>
        <div class="p-4 space-y-2 text-xs text-slate-600">
          <p class="font-bold text-slate-700">Kertas Difailkan: ${bilCore} Evidens</p>
          <p class="text-[11px] bg-slate-50 border rounded-lg p-2.5 leading-relaxed">
            Slot e-Portfolio <em>Core Abilities</em> telah tersedia dalam akaun anda (menunggu kelulusan pelaksanaan tanpa kertas JPK).
          </p>
        </div>
      </div>
      <div class="p-4 pt-0">
        <a href="eportfolio.html?sem=${semPortfolioAktif}&jenis=CORE_JPK" target="_blank"
          class="block text-center w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-3 rounded-xl transition">
          📖 Pratonton Buku Core Abilities
        </a>
      </div>
    </div>

    <!-- SET 3: PORTFOLIO TEKNIKAL / NOSS (JPK) -->
    <div class="bg-white rounded-2xl shadow-md border border-slate-300 overflow-hidden flex flex-col justify-between">
      <div>
        <div class="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-4">
          <div class="flex justify-between items-start">
            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-300/40">Set 3 • Teknikal NOSS</span>
            <span class="text-[10px] font-mono text-slate-300">${profilPelajar.kod_kursus || 'NOSS'}</span>
          </div>
          <h4 class="font-extrabold text-base mt-2">📙 Portfolio Pembangunan Kemahiran</h4>
          <p class="text-[11px] text-slate-300">Subjek Teknikal Kursus (PP &amp; PPD) • Sem ${semPortfolioAktif}</p>
        </div>
        <div class="p-4 space-y-2 text-xs text-slate-600">
          <p class="font-bold text-slate-700">Kertas Difailkan: ${bilTek} Evidens</p>
          <p class="text-[11px] bg-slate-50 border rounded-lg p-2.5 leading-relaxed">
            Slot e-Portfolio Teknikal program <strong>${profilPelajar.kod_kursus || '-'}</strong> tersedia sehingga tamat Sijil / Diploma.
          </p>
        </div>
      </div>
      <div class="p-4 pt-0">
        <a href="eportfolio.html?sem=${semPortfolioAktif}&jenis=TEKNIKAL_JPK" target="_blank"
          class="block text-center w-full bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold py-3 rounded-xl transition">
          📖 Pratonton Buku Teknikal
        </a>
      </div>
    </div>
  `;
}

async function failkanKePortfolio(rekodId, jenisPortfolio, semester, kodSubjek) {
  if (!profilPelajar) return;
  const { error } = await db.from('item_portfolio_pelajar').insert([{
    no_kp: bersihkanKp(profilPelajar.no_kp),
    rekod_id: rekodId,
    jenis_portfolio: jenisPortfolio,
    semester: semester,
    kod_subjek: kodSubjek || null
  }]);
  if (error) return alert('Gagal memfailkan kertas: ' + error.message);
  await muatDataRakPortfolio();
}

// ============================================================================
// 2. KANVAS LUKISAN DIGITAL, TULISAN TANGAN & OFFLINE SYNC PELAJAR
// ============================================================================
const asalBukaPortalPelajar = window.bukaPortalPelajarDisahkan;
window.bukaPortalPelajarDisahkan = async function(akaun) {
  await asalBukaPortalPelajar(akaun);
  semPortfolioAktif = Math.min(Math.max(parseInt(akaun.semester) || 1, 1), 5);
  pilihSemPortfolio(semPortfolioAktif);
};

// Tapis kertas ikut semester & elektif pelajar (elak pelajar Islam nampak Moral & sebaliknya)
window.pilihSemester = function(sem) {
  document.querySelectorAll('.btn-sem').forEach(b => b.classList.remove('bg-blue-800', 'text-white', 'border-blue-800'));
  document.getElementById(`sem-${sem}`)?.classList.add('bg-blue-800', 'text-white', 'border-blue-800');

  const elektif = profilPelajar?.elektif_agama || 'ISLAM';
  const kertasSem = semuaKertasAktif.filter(k => {
    if (parseInt(k.semester || 1) !== parseInt(sem)) return false;
    if (k.kod_subjek === 'UIS 110' && elektif !== 'ISLAM') return false;
    if (k.kod_subjek === 'UML 110' && elektif !== 'MORAL') return false;
    return true;
  });

  const sel = document.getElementById('pilihan-kertas');
  if (!kertasSem.length) {
    sel.innerHTML = `<option value="">Tiada kertas penilaian dibuka untuk Semester ${sem}</option>`;
    kertasDipilih = null;
    document.getElementById('ruang-pin').classList.add('hidden');
    return;
  }
  sel.innerHTML = kertasSem.map(k =>
    `<option value="${k.id}">[${k.jenis_elemen || 'UJIAN'}] ${k.kod_unit} — ${k.nama_unit}</option>`
  ).join('');
  kemaskiniInfoKertas();
};

// Perlindungan Anti-Curang Pintar: Kecualikan Tugasan & masa kamera tangkap gambar tulisan tangan
window.rekodPelanggaranSkrin = function() {
  if (!ujianSedangBerjalan) return;
  if (kertasDipilih?.jenis_elemen === 'TUGASAN') return;
  if (Date.now() < masaKebalKamera) return;

  const sekarang = Date.now();
  if (sekarang - masaTerakhirAmaran < 1500) return;
  masaTerakhirAmaran = sekarang;

  kiraanTukarSkrin++;
  simpanDrafUjianTempatan();

  const lencana = document.getElementById('badge-amaran-kecil');
  lencana.innerText = `Amaran: ${kiraanTukarSkrin}/3`;
  lencana.classList.remove('hidden');

  if (kiraanTukarSkrin >= 3) {
    document.getElementById('overlay-amaran').classList.add('hidden');
    hantarPenilaianAkhir('AUTO_HANTAR_TUKAR_SKRIN_3X');
  } else {
    document.getElementById('teks-kiraan-amaran').innerText = `${kiraanTukarSkrin} / 3`;
    document.getElementById('overlay-amaran').classList.remove('hidden');
  }
};

window.addEventListener('focus', () => {
  if (masaKebalKamera > Date.now()) {
    setTimeout(() => { masaKebalKamera = 0; }, 1800);
  }
});

function aktifkanKebalKamera() {
  masaKebalKamera = Date.now() + 60000;
}

// Papar Borang Soalan: Menyokong MCQ, STRUKTUR_TEKS, LUKISAN_KANVAS & TULISAN_GAMBAR
window.paparBorangSoalan = function() {
  const hurufPaparan = ['A', 'B', 'C', 'D'];
  const borang = document.getElementById('borang-semua-soalan');

  borang.innerHTML = senaraiSoalanUjian.map((s, index) => {
    const jenis = s.jenis_soalan || 'MCQ';
    const simpan = jawapanSemasaMap[s.id] || null;
    const imejSoalanHtml = s.imej_soalan_url
      ? `<div class="my-3"><img src="${s.imej_soalan_url}" class="max-h-64 rounded-xl border bg-white p-1.5 mx-auto object-contain"></div>`
      : '';

    let ruangInputHtml = '';

    if (jenis === 'MCQ') {
      const hurufDipilih = typeof simpan === 'string' ? simpan : simpan?.huruf;
      ruangInputHtml = `
        <div class="space-y-2.5 text-sm">
          ${(s.pilihanRawak || []).map((pil, idx) => `
            <label class="flex items-start gap-3 p-3 rounded-xl border border-slate-100 bg-white hover:bg-blue-50 cursor-pointer transition">
              <input type="radio" name="soalan_${s.id}" value="${pil.hurufAsal}"
                ${hurufDipilih === pil.hurufAsal ? 'checked' : ''}
                onchange="tandakanJawapanMcq('${s.id}', '${pil.hurufAsal}')"
                class="mt-1 accent-blue-800 w-4 h-4">
              <span class="leading-relaxed"><strong>${hurufPaparan[idx]}.</strong> ${pil.teks}</span>
            </label>
          `).join('')}
        </div>
      `;
    } else if (jenis === 'STRUKTUR_TEKS') {
      ruangInputHtml = `
        <textarea rows="5" placeholder="Taip jawapan anda di ruang ini..."
          oninput="simpanJawapanTeks('${s.id}', this.value)"
          class="benarkan-taip w-full border-2 border-slate-200 rounded-xl p-3.5 text-sm focus:border-blue-600 focus:outline-none">${simpan?.teks || ''}</textarea>
      `;
    } else if (jenis === 'LUKISAN_KANVAS') {
      ruangInputHtml = `
        <div class="space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-1.5 bg-slate-100 p-2 rounded-xl text-xs">
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="setAlatKanvas('${s.id}', '#1d4ed8', 2.8)" class="bg-blue-700 text-white font-bold px-2.5 py-1 rounded-lg">🔵 Pen Biru</button>
              <button type="button" onclick="setAlatKanvas('${s.id}', '#0f172a', 2.8)" class="bg-slate-800 text-white font-bold px-2.5 py-1 rounded-lg">⚫ Hitam</button>
              <button type="button" onclick="setAlatKanvas('${s.id}', '#ffffff', 18)" class="bg-white border text-slate-700 font-bold px-2.5 py-1 rounded-lg">🧽 Pemadam</button>
            </div>
            <div class="flex flex-wrap gap-1">
              <button type="button" onclick="tukarLatarKanvas('${s.id}', 'KOSONG')" class="bg-white border px-2 py-1 rounded-lg">Kosong</button>
              <button type="button" onclick="tukarLatarKanvas('${s.id}', 'GARIS')" class="bg-white border px-2 py-1 rounded-lg">Bergaris</button>
              <button type="button" onclick="tukarLatarKanvas('${s.id}', 'GRID')" class="bg-white border px-2 py-1 rounded-lg">Grid</button>
              <button type="button" onclick="undurKanvas('${s.id}')" class="bg-amber-100 text-amber-900 font-bold px-2.5 py-1 rounded-lg">↩️ Undur</button>
              <button type="button" onclick="resetKanvasSoalan('${s.id}')" class="bg-red-100 text-red-700 font-bold px-2.5 py-1 rounded-lg">🗑️ Padam</button>
            </div>
          </div>
          <canvas id="kanvas_lukis_${s.id}" width="720" height="420"
            class="w-full border-2 border-slate-300 rounded-xl bg-white touch-none cursor-crosshair shadow-inner"></canvas>
          <p class="text-[11px] text-slate-500">💡 Lukis atau tulis menggunakan jari, stylus, atau tetikus (disimpan automatik setiap garisan).</p>
        </div>
      `;
    } else if (jenis === 'TULISAN_GAMBAR') {
      const adaImej = simpan?.imejB64;
      ruangInputHtml = `
        <div class="space-y-3">
          <div class="flex flex-wrap gap-2">
            <label onclick="aktifkanKebalKamera()" class="bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow transition">
              📷 Tangkap Gambar Tulisan Tangan / Pilih Imej
              <input type="file" accept="image/*" capture="environment" class="hidden" onchange="terimaFailJawapan('${s.id}', event, 'IMEJ')">
            </label>
            <label onclick="aktifkanKebalKamera()" class="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer shadow transition">
              📄 Muat Naik Fail PDF (Maks 1.5MB)
              <input type="file" accept="application/pdf" class="hidden" onchange="terimaFailJawapan('${s.id}', event, 'PDF')">
            </label>
          </div>
          <div id="pratonton_fail_${s.id}" class="${adaImej ? '' : 'hidden'} p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
            ${adaImej && simpan.mime === 'application/pdf'
              ? `<p class="text-xs font-bold text-emerald-800">📄 Fail PDF Dilampirkan: ${simpan.namaFail || 'Tugasan.pdf'}</p>`
              : `<img src="${adaImej || ''}" class="max-h-56 rounded-lg border bg-white mx-auto object-contain">`}
          </div>
          <textarea rows="2" placeholder="Catatan / penerangan ringkas jawapan (pilihan)..."
            oninput="simpanCatatanFail('${s.id}', this.value)"
            class="benarkan-taip w-full border rounded-xl p-2.5 text-xs">${simpan?.teks || ''}</textarea>
        </div>
      `;
    }

    return `
      <div id="kad_soalan_${s.id}" class="bg-white rounded-2xl shadow-sm p-5 border border-slate-200 transition-all">
        <div class="flex justify-between items-start gap-2 mb-2">
          <p class="font-bold text-base leading-relaxed">${index + 1}. ${s.teks_soalan}</p>
          <span class="shrink-0 text-[11px] font-bold bg-slate-100 text-slate-700 px-2.5 py-1 rounded-lg">${s.markah_soalan || 1}m</span>
        </div>
        ${imejSoalanHtml}
        <p id="ralat_soalan_${s.id}" class="hidden text-xs font-bold text-red-700 bg-red-100 border border-red-300 px-3 py-2 rounded-lg mb-3">
          ⚠️ Sila lengkapkan jawapan / lukisan bagi soalan ini sebelum menghantar.
        </p>
        ${ruangInputHtml}
      </div>
    `;
  }).join('');

  // Inisialisasi semua kanvas lukisan selepas DOM sedia
  senaraiSoalanUjian.filter(s => s.jenis_soalan === 'LUKISAN_KANVAS').forEach(s => sediaKanvasSoalan(s.id));
};

function bersihkanMerahKad(soalanId) {
  const kad = document.getElementById(`kad_soalan_${soalanId}`);
  const ralat = document.getElementById(`ralat_soalan_${soalanId}`);
  if (kad) {
    kad.classList.remove('border-red-500', 'ring-2', 'ring-red-200', 'bg-red-50');
    kad.classList.add('border-slate-200', 'bg-white');
  }
  ralat?.classList.add('hidden');
  kemaskiniKiraanDijawab();
}

function tandakanJawapanMcq(soalanId, hurufAsal) {
  jawapanSemasaMap[soalanId] = { jenis: 'MCQ', huruf: hurufAsal };
  simpanDrafUjianTempatan();
  bersihkanMerahKad(soalanId);
}

function simpanJawapanTeks(soalanId, teks) {
  jawapanSemasaMap[soalanId] = { jenis: 'STRUKTUR_TEKS', teks: teks };
  simpanDrafUjianTempatan();
  if (teks.trim().length > 0) bersihkanMerahKad(soalanId);
  else kemaskiniKiraanDijawab();
}

async function terimaFailJawapan(soalanId, ev, jenisFail) {
  const fail = ev.target.files?.[0];
  if (!fail) return;

  try {
    let b64 = '', mime = fail.type;
    if (jenisFail === 'PDF' || fail.type === 'application/pdf') {
      if (fail.size > 1600000) return alert('Saiz PDF melebihi had 1.5 MB. Sila kecilkan saiz fail PDF anda.');
      b64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result);
        r.onerror = rej;
        r.readAsDataURL(fail);
      });
      mime = 'application/pdf';
    } else {
      b64 = await kecilkanImejKeDataUrl(fail, 1200, 0.76);
      mime = 'image/jpeg';
    }

    const sedia = jawapanSemasaMap[soalanId] || {};
    jawapanSemasaMap[soalanId] = { jenis: 'TULISAN_GAMBAR', imejB64: b64, mime: mime, namaFail: fail.name, teks: sedia.teks || '' };
    simpanDrafUjianTempatan();

    const kotak = document.getElementById(`pratonton_fail_${soalanId}`);
    if (kotak) {
      kotak.classList.remove('hidden');
      kotak.innerHTML = mime === 'application/pdf'
        ? `<p class="text-xs font-bold text-emerald-800">✓ Fail PDF Dilampirkan: ${fail.name} (${Math.round(fail.size / 1024)} KB)</p>`
        : `<img src="${b64}" class="max-h-56 rounded-lg border bg-white mx-auto object-contain"><p class="text-[11px] text-center text-emerald-800 font-bold mt-1">✓ Gambar tulisan tangan disimpan (Auto-Compress)</p>`;
    }
    bersihkanMerahKad(soalanId);
  } catch (e) {
    alert('Ralat memproses fail: ' + e.message);
  }
}

function simpanCatatanFail(soalanId, teks) {
  const sedia = jawapanSemasaMap[soalanId] || { jenis: 'TULISAN_GAMBAR' };
  sedia.teks = teks;
  jawapanSemasaMap[soalanId] = sedia;
  simpanDrafUjianTempatan();
  kemaskiniKiraanDijawab();
}

// Enjin Kanvas Lukisan Digital Pelajar
function lukisGarisPanduan(ctx, w, h, latar) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1;
  if (latar === 'GARIS') {
    for (let y = 36; y < h; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  } else if (latar === 'GRID') {
    for (let x = 28; x < w; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 28; y < h; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
  }
}

function sediaKanvasSoalan(soalanId) {
  const c = document.getElementById(`kanvas_lukis_${soalanId}`);
  if (!c) return;
  const ctx = c.getContext('2d');
  konteksKanvasMap[soalanId] = ctx;
  tetapanAlatKanvas[soalanId] = { warna: '#1d4ed8', tebal: 2.8, latar: 'GARIS' };
  sejarahKanvasMap[soalanId] = [];

  const simpan = jawapanSemasaMap[soalanId];
  if (simpan?.imejB64) {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, c.width, c.height);
      sejarahKanvasMap[soalanId].push(c.toDataURL('image/jpeg', 0.78));
    };
    img.src = simpan.imejB64;
  } else {
    lukisGarisPanduan(ctx, c.width, c.height, 'GARIS');
    sejarahKanvasMap[soalanId].push(c.toDataURL('image/jpeg', 0.78));
  }

  let melukis = false;
  const koor = (e) => {
    const r = c.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (cx - r.left) * (c.width / r.width), y: (cy - r.top) * (c.height / r.height) };
  };

  const mula = (e) => {
    e.preventDefault();
    melukis = true;
    const alat = tetapanAlatKanvas[soalanId];
    ctx.strokeStyle = alat.warna;
    ctx.lineWidth = alat.tebal;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const p = koor(e);
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
  };

  const gerak = (e) => {
    if (!melukis) return;
    e.preventDefault();
    const p = koor(e);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  };

  const tamat = () => {
    if (!melukis) return;
    melukis = false;
    const snap = c.toDataURL('image/jpeg', 0.78);
    const sej = sejarahKanvasMap[soalanId];
    sej.push(snap);
    if (sej.length > 10) sej.shift();
    jawapanSemasaMap[soalanId] = { jenis: 'LUKISAN_KANVAS', imejB64: snap, mime: 'image/jpeg', adaLukisan: true };
    simpanDrafUjianTempatan();
    bersihkanMerahKad(soalanId);
  };

  c.addEventListener('mousedown', mula);
  c.addEventListener('mousemove', gerak);
  window.addEventListener('mouseup', tamat);
  c.addEventListener('touchstart', mula, { passive: false });
  c.addEventListener('touchmove', gerak, { passive: false });
  window.addEventListener('touchend', tamat);
}

function setAlatKanvas(soalanId, warna, tebal) {
  if (tetapanAlatKanvas[soalanId]) {
    tetapanAlatKanvas[soalanId].warna = warna;
    tetapanAlatKanvas[soalanId].tebal = tebal;
  }
}

function tukarLatarKanvas(soalanId, latar) {
  const c = document.getElementById(`kanvas_lukis_${soalanId}`);
  const ctx = konteksKanvasMap[soalanId];
  if (!c || !ctx) return;
  if (jawapanSemasaMap[soalanId]?.adaLukisan && !confirm('Menukar latar kertas akan mengosongkan lukisan semasa. Teruskan?')) return;
  tetapanAlatKanvas[soalanId].latar = latar;
  lukisGarisPanduan(ctx, c.width, c.height, latar);
  delete jawapanSemasaMap[soalanId];
  sejarahKanvasMap[soalanId] = [c.toDataURL('image/jpeg', 0.78)];
  simpanDrafUjianTempatan();
  kemaskiniKiraanDijawab();
}

function undurKanvas(soalanId) {
  const sej = sejarahKanvasMap[soalanId];
  const c = document.getElementById(`kanvas_lukis_${soalanId}`);
  const ctx = konteksKanvasMap[soalanId];
  if (!sej || sej.length <= 1 || !c || !ctx) return;
  sej.pop();
  const prev = sej[sej.length - 1];
  const img = new Image();
  img.onload = () => {
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    if (sej.length > 1) {
      jawapanSemasaMap[soalanId] = { jenis: 'LUKISAN_KANVAS', imejB64: prev, mime: 'image/jpeg', adaLukisan: true };
    } else {
      delete jawapanSemasaMap[soalanId];
    }
    simpanDrafUjianTempatan();
    kemaskiniKiraanDijawab();
  };
  img.src = prev;
}

function resetKanvasSoalan(soalanId) {
  if (!confirm('Kosongkan lukisan pada soalan ini?')) return;
  const c = document.getElementById(`kanvas_lukis_${soalanId}`);
  const ctx = konteksKanvasMap[soalanId];
  lukisGarisPanduan(ctx, c.width, c.height, tetapanAlatKanvas[soalanId]?.latar || 'GARIS');
  delete jawapanSemasaMap[soalanId];
  sejarahKanvasMap[soalanId] = [c.toDataURL('image/jpeg', 0.78)];
  simpanDrafUjianTempatan();
  kemaskiniKiraanDijawab();
}

function adakahSoalanDijawab(s) {
  const j = jawapanSemasaMap[s.id];
  const jenis = s.jenis_soalan || 'MCQ';
  if (jenis === 'MCQ') return Boolean(typeof j === 'string' ? j : j?.huruf);
  if (jenis === 'STRUKTUR_TEKS') return Boolean(j?.teks && j.teks.trim().length > 0);
  if (jenis === 'LUKISAN_KANVAS') return Boolean(j?.adaLukisan && j?.imejB64);
  if (jenis === 'TULISAN_GAMBAR') return Boolean(j?.imejB64 || (j?.teks && j.teks.trim().length > 0));
  return false;
}

window.kemaskiniKiraanDijawab = function() {
  const dijawab = senaraiSoalanUjian.filter(adakahSoalanDijawab).length;
  document.getElementById('label-kemajuan').innerText = `Dijawab: ${dijawab} / ${senaraiSoalanUjian.length} soalan`;
};

window.semakDanHantar = function() {
  let kadPertamaKosong = null;
  senaraiSoalanUjian.forEach(s => {
    const kad = document.getElementById(`kad_soalan_${s.id}`);
    const ralat = document.getElementById(`ralat_soalan_${s.id}`);
    if (!adakahSoalanDijawab(s)) {
      kad.classList.remove('border-slate-200', 'bg-white');
      kad.classList.add('border-red-500', 'ring-2', 'ring-red-200', 'bg-red-50');
      ralat.classList.remove('hidden');
      if (!kadPertamaKosong) kadPertamaKosong = kad;
    } else {
      kad.classList.remove('border-red-500', 'ring-2', 'ring-red-200', 'bg-red-50');
      kad.classList.add('border-slate-200', 'bg-white');
      ralat.classList.add('hidden');
    }
  });
  if (kadPertamaKosong) {
    kadPertamaKosong.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  hantarPenilaianAkhir('NORMAL');
};

// Override mulaUjian: Pengesanan Automatik Bilangan Ulangan + Sokongan Tugasan
window.mulaUjian = async function() {
  if (!kertasDipilih || !profilPelajar) return alert('Sila pilih Kertas Penilaian terlebih dahulu.');

  const nama = profilPelajar.nama_penuh;
  const kpBersih = bersihkanKp(profilPelajar.no_kp);
  const kpSengkang = formatKpSengkang(kpBersih);
  const btnMula = document.getElementById('btn-mula-ujian');
  btnMula.disabled = true;
  btnMula.innerText = 'Mengesahkan PIN & rekod cubaan...';

  const { data: kertasTerkini, error: errK } = await db.from('kertas_penilaian').select('*').eq('id', kertasDipilih.id).single();
  if (errK || !kertasTerkini || !kertasTerkini.aktif) {
    btnMula.disabled = false;
    btnMula.innerText = 'Masuk Mod Skrin Penuh & Mula Penilaian';
    return alert('Kertas penilaian ini telah ditutup atau talian terputus.');
  }
  kertasDipilih = kertasTerkini;

  if (kertasTerkini.pin_sesi && kertasTerkini.pin_sesi.trim() !== '') {
    const pinInput = document.getElementById('input-pin').value.trim().toUpperCase();
    if (!pinInput || pinInput !== kertasTerkini.pin_sesi.trim().toUpperCase()) {
      btnMula.disabled = false;
      btnMula.innerText = 'Masuk Mod Skrin Penuh & Mula Penilaian';
      return alert('Kod PIN Sesi tidak tepat!');
    }
  }

  const { data: rekodLama } = await db
    .from('rekod_calon')
    .select('id, keputusan, status')
    .eq('kertas_id', kertasDipilih.id)
    .or(`no_kp.eq.${kpBersih},no_kp.eq.${kpSengkang}`);

  bilUlanganSemasa = 0;
  if (rekodLama && rekodLama.length > 0) {
    if (rekodLama.some(r => r.keputusan === 'LULUS')) {
      btnMula.disabled = false;
      btnMula.innerText = 'Masuk Mod Skrin Penuh & Mula Penilaian';
      return alert('Akses Disekat: Anda telah LULUS kertas penilaian ini.');
    }
    if (rekodLama.some(r => r.status === 'SELESAI' || r.keputusan === 'MENUNGGU SEMAKAN')) {
      btnMula.disabled = false;
      btnMula.innerText = 'Masuk Mod Skrin Penuh & Mula Penilaian';
      return alert('Akses Disekat: Kertas anda sebelum ini sedang menunggu semakan Pengajar.');
    }
    bilUlanganSemasa = rekodLama.length;
  }

  const { data: soalanDb, error } = await db.from('soalan').select('*').eq('kertas_id', kertasDipilih.id).order('no_soalan', { ascending: true });
  btnMula.disabled = false;
  btnMula.innerText = 'Masuk Mod Skrin Penuh & Mula Penilaian';
  if (error || !soalanDb || !soalanDb.length) return alert('Tiada soalan ditemui dalam set ini.');

  if (kertasDipilih.jenis_elemen !== 'TUGASAN') {
    try { if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); } catch (e) {}
  }

  const susunAsal = kertasDipilih.jenis_elemen === 'TUGASAN' ? soalanDb : acakArray(soalanDb);
  senaraiSoalanUjian = susunAsal.map(s => {
    if ((s.jenis_soalan || 'MCQ') !== 'MCQ') return { ...s, pilihanRawak: [] };
    return {
      ...s,
      pilihanRawak: acakArray([
        { hurufAsal: 'A', teks: s.pilihan_a },
        { hurufAsal: 'B', teks: s.pilihan_b },
        { hurufAsal: 'C', teks: s.pilihan_c },
        { hurufAsal: 'D', teks: s.pilihan_d }
      ])
    };
  });

  jawapanSemasaMap = {};
  kiraanTukarSkrin = 0;
  const tempohSaat = (kertasDipilih.masa_minit || 45) * 60;
  masaTamatUjianTs = Date.now() + (tempohSaat * 1000);
  ujianSedangBerjalan = true;

  simpanDrafUjianTempatan();
  paparBorangSoalan();

  const teksUlangan = bilUlanganSemasa > 0 ? ` • ULANGAN KE-${bilUlanganSemasa}` : '';
  document.getElementById('papar-calon-ujian').innerText = `${nama} (${kpBersih})${teksUlangan}`;
  kemaskiniKiraanDijawab();
  kemaskiniPenunjukTalian();

  document.getElementById('skrin-pelajar-daftar').classList.add('hidden');
  document.getElementById('header-utama').classList.add('hidden');
  document.getElementById('banner-sync-global').classList.add('hidden');
  document.getElementById('skrin-ujian').classList.remove('hidden');

  aktifkanPerisaiAntiCurang();
  mulaPemasaCountdown(tempohSaat);
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

window.hantarPenilaianAkhir = async function(sebab = 'NORMAL') {
  if (!ujianSedangBerjalan) return;
  ujianSedangBerjalan = false;
  clearInterval(pemasaKeseluruhan);

  const btn = document.getElementById('btn-hantar-akhir');
  if (btn) { btn.disabled = true; btn.innerText = 'Menyimpan jawapan & lukisan...'; }

  let skorAuto = 0;
  let jumlahMarkahPenuh = 0;
  let adaManual = false;

  const senaraiJawapan = senaraiSoalanUjian.map(s => {
    const jenis = s.jenis_soalan || 'MCQ';
    const markahPenuh = parseFloat(s.markah_soalan) || 1;
    jumlahMarkahPenuh += markahPenuh;
    const j = jawapanSemasaMap[s.id] || null;

    if (jenis === 'MCQ') {
      const huruf = typeof j === 'string' ? j : (j?.huruf || null);
      const betul = huruf === s.jawapan_betul;
      const mDapat = betul ? markahPenuh : 0;
      skorAuto += mDapat;
      return {
        soalan_id: s.id,
        jawapan_dipilih: huruf,
        adalah_betul: betul,
        markah_diperoleh: mDapat,
        telah_disemak_ps: true
      };
    } else {
      adaManual = true;
      return {
        soalan_id: s.id,
        jawapan_dipilih: null,
        adalah_betul: false,
        jawapan_teks: j?.teks || null,
        markah_diperoleh: 0,
        telah_disemak_ps: false,
        _failB64: j?.imejB64 || null,
        _mime: j?.mime || 'image/jpeg'
      };
    }
  });

  const peratus = jumlahMarkahPenuh > 0 ? ((skorAuto / jumlahMarkahPenuh) * 100).toFixed(2) : '0.00';
  const keputusan = adaManual
    ? 'MENUNGGU SEMAKAN'
    : (parseFloat(peratus) >= (kertasDipilih.markah_lulus_peratus || 50) ? 'LULUS' : 'GAGAL');

  const rekodData = {
    kertas_id: kertasDipilih.id,
    nama_calon: profilPelajar.nama_penuh,
    no_kp: bersihkanKp(profilPelajar.no_kp),
    kod_kursus: profilPelajar.kod_kursus || null,
    sesi_batch: profilPelajar.sesi_batch || null,
    emel_calon: penggunaSemasa.email.toLowerCase(),
    markah_betul: Math.round(skorAuto),
    jumlah_markah: Math.round(jumlahMarkahPenuh),
    peratus: peratus,
    keputusan: keputusan,
    kiraan_tukar_skrin: kiraanTukarSkrin,
    sebab_hantar: sebab,
    bil_ulangan: bilUlanganSemasa,
    perlu_semakan_manual: adaManual,
    status: 'SELESAI'
  };

  padamDrafUjianTempatan();
  const barisan = bacaBarisanSync();
  barisan.push({ idSementara: `OFF-${Date.now()}`, tarikhDicipta: new Date().toISOString(), rekodData, senaraiJawapan });
  simpanBarisanSync(barisan);

  if (document.fullscreenElement && document.exitFullscreen) {
    try { await document.exitFullscreen(); } catch (e) {}
  }

  document.getElementById('skrin-ujian').classList.add('hidden');
  document.getElementById('header-utama').classList.remove('hidden');
  document.getElementById('skrin-selesai').classList.remove('hidden');

  document.getElementById('papar-markah').innerText = adaManual
    ? 'Menunggu Semakan Lukisan / Tulisan PS'
    : `${Math.round(skorAuto)} / ${Math.round(jumlahMarkahPenuh)} (${peratus}%)`;
  document.getElementById('papar-keputusan').innerText = `STATUS: ${keputusan}`;
  window.scrollTo({ top: 0, behavior: 'smooth' });

  kemaskiniPaparanSync();
  await cubaSyncBarisan(false);
};

// Override cubaSyncBarisan: Muat naik imej lukisan/tulisan tangan ke Supabase Storage sebelum insert jawapan_calon
window.cubaSyncBarisan = async function(tunjukNotis = false) {
  const barisan = bacaBarisanSync();
  if (!barisan.length) { kemaskiniPaparanSync(); return true; }
  if (!navigator.onLine) {
    if (tunjukNotis) alert('Tiada sambungan internet. Sambungkan Wi-Fi/hotspot dahulu.');
    kemaskiniPaparanSync();
    return false;
  }
  if (sedangSync) return false;
  sedangSync = true;

  const bakiGagal = [];
  let berjayaCount = 0;

  for (const item of barisan) {
    try {
      const { data: rekod, error } = await db.from('rekod_calon').insert([item.rekodData]).select().single();
      if (error || !rekod) throw new Error(error?.message || 'Gagal simpan rekod');

      const jawapanBersih = [];
      for (const j of item.senaraiJawapan) {
        let urlFail = j.jawapan_imej_url || null;
        if (j._failB64) {
          const blob = dataUrlKeBlob(j._failB64);
          const sambungan = j._mime === 'application/pdf' ? 'pdf' : 'jpg';
          const laluan = `jawapan_pelajar/${rekod.id}_${j.soalan_id}.${sambungan}`;
          const { error: upErr } = await db.storage.from('evidens-sas').upload(laluan, blob, { contentType: j._mime || 'image/jpeg', upsert: true });
          if (upErr) throw new Error(upErr.message);
          urlFail = db.storage.from('evidens-sas').getPublicUrl(laluan).data.publicUrl;
        }
        const salinan = { ...j, rekod_id: rekod.id, jawapan_imej_url: urlFail };
        delete salinan._failB64;
        delete salinan._mime;
        jawapanBersih.push(salinan);
      }

      const { error: errJ } = await db.from('jawapan_calon').insert(jawapanBersih);
      if (errJ) throw new Error(errJ.message);
      berjayaCount++;
    } catch (err) {
      bakiGagal.push(item);
    }
  }

  simpanBarisanSync(bakiGagal);
  sedangSync = false;
  if (bakiGagal.length === 0 && berjayaCount > 0 && tunjukNotis) {
    alert('✓ Semua jawapan & lampiran berjaya dihantar ke pelayan SAS!');
  }
  return bakiGagal.length === 0;
};

// ============================================================================
// 3. SEMAKAN PEGAWAI (PS & PVS) + PEMBANTU SEMAKAN AI VISION
// ============================================================================
window.muatSenaraiCalon = async function() {
  const { data, error } = await db
    .from('rekod_calon')
    .select(`*, kertas_penilaian (kod_unit, nama_unit, semester, tahap, kategori_kertas, kod_subjek, markah_lulus_peratus), ppl:pegawai!rekod_calon_ppl_id_fkey (nama_penuh)`)
    .order('tarikh_ujian', { ascending: false });

  if (error || !data) return;

  let senarai = data;
  // Tapis automatik mengikut subjek pegangan jika peranan ialah PS atau PVS
  if ((profilPegawai.jawatan === 'PS' || profilPegawai.jawatan === 'PVS') && Array.isArray(profilPegawai.subjek_pegangan) && profilPegawai.subjek_pegangan.length > 0) {
    senarai = senarai.filter(r => profilPegawai.subjek_pegangan.includes(r.kertas_penilaian?.kod_subjek));
  }

  const selKursus = document.getElementById('tapis-kursus');
  const nilaiKursusSemasa = selKursus.value || 'SEMUA';
  const kursusUnik = [...new Set(senarai.map(r => r.kod_kursus).filter(Boolean))].sort();
  selKursus.innerHTML = `<option value="SEMUA">Semua Kursus</option>` +
    kursusUnik.map(k => `<option value="${k}" ${k === nilaiKursusSemasa ? 'selected' : ''}>${k}</option>`).join('');

  const tapisSem = document.getElementById('tapis-semester').value;
  if (tapisSem !== 'SEMUA') senarai = senarai.filter(r => String(r.kertas_penilaian?.semester || 1) === tapisSem);
  if (selKursus.value !== 'SEMUA') senarai = senarai.filter(r => (r.kod_kursus || '') === selKursus.value);

  senaraiCalonSemasa = senarai;

  const lulus = senarai.filter(r => r.keputusan === 'LULUS').length;
  document.getElementById('stat-jumlah').innerText = senarai.length;
  document.getElementById('stat-lulus').innerText = `${lulus} / ${senarai.length - lulus}`;
  document.getElementById('stat-pp').innerText = senarai.filter(r => r.status === 'SELESAI').length;
  document.getElementById('stat-ppd').innerText = senarai.filter(r => r.status === 'DISAHKAN_PPD').length;

  const tbody = document.getElementById('jadual-calon');
  if (!senarai.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">Tiada rekod penilaian ditemui.</td></tr>`;
    return;
  }

  tbody.innerHTML = senarai.map(r => {
    const k = r.kertas_penilaian || {};
    const ialahKbs = k.kategori_kertas === 'UMUM_KBS';
    const labelP1 = ialahKbs ? 'PS' : 'PP';
    const labelP2 = ialahKbs ? 'PVS' : 'PPD';
    const tarikh = new Date(r.tarikh_ujian).toLocaleDateString('ms-MY', { day: '2-digit', month: 'short', year: 'numeric' });
    const ulanganBadge = r.bil_ulangan > 0 ? `<span class="ml-1 px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-extrabold">Ulangan ${r.bil_ulangan}</span>` : '';

    const warnaKep = r.keputusan === 'LULUS' ? 'bg-emerald-50 text-emerald-700' : (r.keputusan === 'MENUNGGU SEMAKAN' ? 'bg-purple-50 text-purple-800' : 'bg-red-50 text-red-700');
    let badgeStatus = `<span class="px-2 py-1 rounded text-xs font-semibold bg-amber-100 text-amber-800">Menunggu ${labelP1}</span>`;
    if (r.status === 'DISAHKAN_PP') badgeStatus = `<span class="px-2 py-1 rounded text-xs font-semibold bg-blue-100 text-blue-800">Menunggu ${labelP2}</span>`;
    if (r.status === 'DISAHKAN_PPD') badgeStatus = `<span class="px-2 py-1 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">✓ Lengkap ${labelP1} &amp; ${labelP2}</span>`;

    let butangAksi = '';
    if ((profilPegawai.jawatan === 'PS' || profilPegawai.jawatan === 'PP') && r.status === 'SELESAI') {
      butangAksi = `<button onclick="bukaModalSemak('${r.id}')" class="bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">🔍 Semak &amp; Sahkan ${labelP1}</button>`;
    } else if ((profilPegawai.jawatan === 'PVS' || profilPegawai.jawatan === 'PPD') && r.status === 'DISAHKAN_PP') {
      butangAksi = `<button onclick="bukaModalSemak('${r.id}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">🔍 Verifikasi ${labelP2}</button>`;
    } else if (profilPegawai.jawatan === 'CPKK') {
      butangAksi = `<button onclick="padamRekod('${r.id}', '${r.nama_calon.replace(/'/g, "\\'")}')" class="bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg">Padam</button>`;
    }

    return `
      <tr class="hover:bg-slate-50 align-top">
        <td class="px-4 py-3">
          <div class="font-bold">${r.nama_calon} ${ulanganBadge}</div>
          <div class="text-xs text-slate-500 font-mono">${r.no_kp} • <span class="font-sans">${tarikh}</span></div>
          <div class="text-[11px] font-semibold text-blue-700 mt-0.5">${r.kod_kursus || ''} • Sem ${k.semester || 1} • ${k.kod_unit || ''} (${k.nama_unit || ''})</div>
        </td>
        <td class="px-4 py-3">
          <span class="font-bold">${r.markah_betul}/${r.jumlah_markah} (${r.peratus}%)</span>
          <span class="ml-1 px-2 py-0.5 rounded text-xs font-bold ${warnaKep}">${r.keputusan}</span>
        </td>
        <td class="px-4 py-3">${badgeStatus}</td>
        <td class="px-4 py-3 text-xs font-medium">${r.ulasan_pp || '-'}</td>
        <td class="px-4 py-3 text-xs text-slate-500">${r.ulasan_ppl || '-'}</td>
        <td class="px-4 py-3 text-right space-x-1 whitespace-nowrap">
          ${butangAksi}
          <a href="eportfolio.html?kp=${bersihkanKp(r.no_kp)}&sem=${k.semester || 1}&jenis=${ialahKbs ? 'UMUM_KBS' : 'CORE_JPK'}" target="_blank"
            class="inline-block bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-bold px-2.5 py-1.5 rounded-lg">
            📖 e-Portfolio
          </a>
        </td>
      </tr>
    `;
  }).join('');
};

window.bukaModalSemak = async function(rekodIdMula) {
  if (!profilPegawai?.url_tandatangan) {
    alert('Sila lukis dan simpan Tandatangan Digital anda terlebih dahulu sebelum membuat pengesahan.');
    bukaModalTandatangan();
    return;
  }
  const adalahTahap1 = ['PP', 'PS'].includes(profilPegawai.jawatan);
  const statusTarget = adalahTahap1 ? 'SELESAI' : 'DISAHKAN_PP';
  giliranSemak = senaraiCalonSemasa.filter(r => r.status === statusTarget);
  indeksSemakSemasa = giliranSemak.findIndex(r => String(r.id) === String(rekodIdMula));
  if (indeksSemakSemasa === -1) return alert('Rekod tidak ditemui. Sila klik Muat Semula.');

  document.getElementById('skrin-pegawai').classList.add('hidden');
  document.getElementById('modal-semak').classList.remove('hidden');
  window.scrollTo(0, 0);
  await paparCalonDalamModal();
};

window.paparCalonDalamModal = async function() {
  const r = giliranSemak[indeksSemakSemasa];
  const adalahTahap1 = ['PP', 'PS'].includes(profilPegawai.jawatan);

  document.getElementById('semak-baki-giliran').innerText = `Semakan ${indeksSemakSemasa + 1} daripada ${giliranSemak.length} calon menunggu`;
  document.getElementById('semak-nama-calon').innerText = `${r.nama_calon} ${r.bil_ulangan > 0 ? `(ULANGAN ${r.bil_ulangan})` : ''}`;
  document.getElementById('semak-info-calon').innerText = `${r.no_kp} • ${r.kertas_penilaian?.nama_unit || ''}`;

  const ruangCatatan = document.getElementById('ruang-catatan-modal');
  if (adalahTahap1) {
    ruangCatatan.classList.remove('hidden');
    document.getElementById('input-ulasan-modal').value = r.ulasan_pp || 'DISEMAK & DISAHKAN';
  } else {
    ruangCatatan.classList.add('hidden');
  }

  kunciButangSemak(true);
  const kotak = document.getElementById('kotak-scroll-semak');
  kotak.innerHTML = `<p class="text-center text-sm text-slate-400 py-10">Memuatkan skrip jawapan &amp; lukisan calon...</p>`;

  const { data: jawapan, error } = await db
    .from('jawapan_calon')
    .select(`*, soalan (*)`)
    .eq('rekod_id', r.id);

  if (error || !jawapan || !jawapan.length) {
    kotak.innerHTML = `<p class="text-center text-sm text-red-500 py-10">Tiada rekod jawapan ditemui.</p>`;
    kunciButangSemak(false);
    return;
  }

  jawapanModalSemasa = jawapan;

  kotak.innerHTML = jawapan.map((j, idx) => {
    const s = j.soalan || {};
    const jenis = s.jenis_soalan || 'MCQ';
    const mPenuh = parseFloat(s.markah_soalan) || 1;

    if (jenis === 'MCQ') {
      const teksDipilih = j.jawapan_dipilih ? s[`pilihan_${j.jawapan_dipilih.toLowerCase()}`] : 'Tidak dijawab';
      return `
        <div class="border rounded-xl p-4 ${j.adalah_betul ? 'border-emerald-200 bg-white' : 'border-red-200 bg-red-50/40'}">
          <div class="flex justify-between items-start gap-2 mb-1">
            <p class="font-bold text-sm text-slate-800">${idx + 1}. ${s.teks_soalan}</p>
            <span class="text-xs font-bold px-2 py-0.5 rounded ${j.adalah_betul ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'}">
              ${j.adalah_betul ? `✓ BETUL (${mPenuh}/${mPenuh})` : `✗ SALAH • Skema Sulit: ${s.jawapan_betul}`}
            </span>
          </div>
          <p class="text-xs text-slate-600">Jawapan Calon: <strong>${j.jawapan_dipilih || '-'}. ${teksDipilih}</strong></p>
        </div>
      `;
    }

    // Paparan Soalan Lukisan / Tulisan Tangan / Struktur + Pembantu Semakan AI Vision
    const lampiranHtml = j.jawapan_imej_url
      ? (j.jawapan_imej_url.endsWith('.pdf')
          ? `<a href="${j.jawapan_imej_url}" target="_blank" class="inline-block bg-blue-50 text-blue-800 border border-blue-200 text-xs font-bold px-3 py-2 rounded-lg my-2">📄 Buka Fail PDF Tugasan Pelajar ↗</a>`
          : `<img src="${j.jawapan_imej_url}" class="max-h-80 rounded-xl border bg-white p-1.5 my-2 object-contain">`)
      : '';

    return `
      <div class="border-2 border-purple-200 rounded-2xl p-4 bg-white space-y-3">
        <div class="flex flex-wrap justify-between items-start gap-2">
          <p class="font-bold text-sm text-slate-900">${idx + 1}. ${s.teks_soalan}</p>
          <span class="text-xs font-extrabold bg-purple-100 text-purple-900 px-2.5 py-1 rounded-lg">Markah Penuh: ${mPenuh}m</span>
        </div>
        ${s.skema_rubrik ? `<p class="text-xs bg-slate-50 border rounded-lg p-2 text-slate-600"><strong>Skema / Rubrik PS:</strong> ${s.skema_rubrik}</p>` : ''}
        ${lampiranHtml}
        ${j.jawapan_teks ? `<div class="p-3 bg-slate-50 border rounded-xl text-xs whitespace-pre-line text-slate-800"><strong>Jawapan Bertulis:</strong>\n${j.jawapan_teks}</div>` : ''}

        <div id="kotak_ai_hasil_${j.id}" class="${j.ai_transkripsi || j.ai_ulasan ? '' : 'hidden'} p-3 bg-purple-50 border border-purple-200 rounded-xl text-xs space-y-1 text-purple-950">
          <p class="font-extrabold uppercase text-[10px] text-purple-800">🤖 Hasil Analisis AI Vision:</p>
          <p id="teks_ai_trans_${j.id}"><strong>Transkripsi / Pemerhatian:</strong> ${j.ai_transkripsi || '-'}</p>
          <p id="teks_ai_ulas_${j.id}"><strong>Cadangan AI:</strong> ${j.ai_ulasan || '-'} (${j.ai_cadangan_markah ?? '-'} / ${mPenuh}m)</p>
        </div>

        <div class="grid sm:grid-cols-4 gap-3 items-end pt-2 border-t">
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Markah Diberi (Maks ${mPenuh})</label>
            <input type="number" id="markah_ps_${j.id}" value="${j.markah_diperoleh ?? 0}" min="0" max="${mPenuh}" step="0.5"
              ${adalahTahap1 ? '' : 'disabled'}
              class="w-full border-2 border-emerald-400 rounded-lg px-3 py-1.5 text-sm font-extrabold bg-emerald-50/40">
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Ulasan Semakan PS</label>
            <input type="text" id="ulasan_item_ps_${j.id}" value="${(j.ulasan_ps || '').replace(/"/g, '&quot;')}"
              ${adalahTahap1 ? '' : 'disabled'}
              placeholder="Catatan pen merah pada kertas..." class="w-full border rounded-lg px-3 py-1.5 text-xs">
          </div>
          <div>
            ${adalahTahap1 ? `
              <button type="button" id="btn_ai_semak_${j.id}" onclick="semakJawapanDenganAI('${j.id}')"
                class="w-full bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold py-2 px-3 rounded-lg shadow transition">
                🤖 Semak AI Vision
              </button>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }).join('');

  setTimeout(semakPosisiScroll, 200);
};

async function imejUrlKeBase64(url) {
  const res = await fetch(url);
  const blob = await res.blob();
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve({ mime: blob.type || 'image/jpeg', b64: reader.result.split(',')[1] });
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function semakJawapanDenganAI(jawapanId) {
  const j = jawapanModalSemasa.find(x => String(x.id) === String(jawapanId));
  if (!j) return;
  const apiKey = await ambilKunciGeminiDb();
  if (!apiKey) return alert('Kunci Gemini AI belum ditetapkan oleh CPKK.');

  const btn = document.getElementById(`btn_ai_semak_${j.id}`);
  btn.disabled = true;
  btn.innerText = '⏳ Menganalisis...';

  try {
    const s = j.soalan || {};
    const mPenuh = parseFloat(s.markah_soalan) || 1;
    const parts = [];

    if (j.jawapan_imej_url && !j.jawapan_imej_url.endsWith('.pdf')) {
      const imgData = await imejUrlKeBase64(j.jawapan_imej_url);
      parts.push({ inlineData: { mimeType: imgData.mime, data: imgData.b64 } });
    }

    parts.push({
      text: `Anda ialah pemeriksa akademik IKTBN Chembong. Semak jawapan/lukisan/tulisan tangan pelajar ini secara objektif.
Soalan: ${s.teks_soalan}
Markah Penuh: ${mPenuh}
Skema / Rubrik Pengajar: ${s.skema_rubrik || 'Nilai mengikut ketepatan fakta/lukisan.'}
Jawapan Teks Pelajar (jika ada): ${j.jawapan_teks || '-'}

Pulangkan JSON sahaja dengan medan:
- "transkripsi": bacaan penuh tulisan tangan pelajar atau pemerhatian terperinci terhadap lukisan pelajar.
- "cadangan_markah": nombor antara 0 hingga ${mPenuh}.
- "ulasan": ulasan ringkas membina dalam Bahasa Melayu untuk pengajar.`
    });

    const teksJson = await panggilGeminiApi(apiKey, parts, true);
    const hasil = JSON.parse(teksJson);

    j.ai_transkripsi = hasil.transkripsi || '';
    j.ai_cadangan_markah = Math.min(mPenuh, Math.max(0, parseFloat(hasil.cadangan_markah) || 0));
    j.ai_ulasan = hasil.ulasan || '';

    document.getElementById(`markah_ps_${j.id}`).value = j.ai_cadangan_markah;
    document.getElementById(`ulasan_item_ps_${j.id}`).value = j.ai_ulasan;
    document.getElementById(`teks_ai_trans_${j.id}`).innerHTML = `<strong>Transkripsi / Pemerhatian:</strong> ${j.ai_transkripsi}`;
    document.getElementById(`teks_ai_ulas_${j.id}`).innerHTML = `<strong>Cadangan AI:</strong> ${j.ai_ulasan} (${j.ai_cadangan_markah} / ${mPenuh}m)`;
    document.getElementById(`kotak_ai_hasil_${j.id}`).classList.remove('hidden');
  } catch (e) {
    alert('Ralat semakan AI Vision: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '🤖 Semak AI Vision';
  }
}

window.sahkanDanSeterusnya = async function() {
  const r = giliranSemak[indeksSemakSemasa];
  const btn = document.getElementById('btn-sahkan-modal');
  btn.disabled = true;
  btn.innerText = 'Menyimpan markah & pengesahan...';

  const adalahTahap1 = ['PP', 'PS'].includes(profilPegawai.jawatan);
  let kemaskiniRekod = {};

  if (adalahTahap1) {
    let jumlahDapat = 0;
    let jumlahPenuh = 0;

    for (const j of jawapanModalSemasa) {
      const s = j.soalan || {};
      const mPenuh = parseFloat(s.markah_soalan) || 1;
      jumlahPenuh += mPenuh;

      if ((s.jenis_soalan || 'MCQ') === 'MCQ') {
        jumlahDapat += j.adalah_betul ? mPenuh : 0;
      } else {
        const mInput = Math.min(mPenuh, Math.max(0, parseFloat(document.getElementById(`markah_ps_${j.id}`)?.value) || 0));
        const uInput = document.getElementById(`ulasan_item_ps_${j.id}`)?.value.trim() || null;
        jumlahDapat += mInput;

        await db.from('jawapan_calon').update({
          markah_diperoleh: mInput,
          adalah_betul: mInput >= (mPenuh * 0.5),
          ulasan_ps: uInput,
          ai_transkripsi: j.ai_transkripsi || null,
          ai_cadangan_markah: j.ai_cadangan_markah ?? null,
          ai_ulasan: j.ai_ulasan || null,
          telah_disemak_ps: true
        }).eq('id', j.id);
      }
    }

    const peratus = jumlahPenuh > 0 ? ((jumlahDapat / jumlahPenuh) * 100).toFixed(2) : '0.00';
    const hadLulus = r.kertas_penilaian?.markah_lulus_peratus || 50;
    const keputusan = parseFloat(peratus) >= hadLulus ? 'LULUS' : 'GAGAL';
    const ulasan = document.getElementById('input-ulasan-modal').value.trim().toUpperCase() || (keputusan === 'LULUS' ? 'TERAMPIL' : 'ULANG NILAI');

    kemaskiniRekod = {
      markah_betul: Math.round(jumlahDapat),
      jumlah_markah: Math.round(jumlahPenuh),
      peratus: peratus,
      keputusan: keputusan,
      perlu_semakan_manual: false,
      pp_id: profilPegawai.id,
      ulasan_pp: ulasan,
      tarikh_sahkan_pp: new Date().toISOString(),
      status: 'DISAHKAN_PP'
    };
  } else {
    kemaskiniRekod = {
      ppd_id: profilPegawai.id,
      tarikh_sahkan_ppd: new Date().toISOString(),
      status: 'DISAHKAN_PPD'
    };
  }

  const { error } = await db.from('rekod_calon').update(kemaskiniRekod).eq('id', r.id);
  if (error) {
    alert('Ralat menyimpan pengesahan: ' + error.message);
    kunciButangSemak(false);
    return;
  }

  if (indeksSemakSemasa < giliranSemak.length - 1) {
    indeksSemakSemasa++;
    await paparCalonDalamModal();
  } else {
    alert('✓ Selesai! Semua kertas calon dalam senarai menunggu telah disahkan.');
    tutupModalSemak();
  }
};

// Mulakan suntikan antaramuka & penyelarasan sekiranya profilPelajar sudah dimuatkan
suntikAntaramukaPelajarPortfolio();
if (typeof profilPelajar !== 'undefined' && profilPelajar) {
  semPortfolioAktif = Math.min(Math.max(parseInt(profilPelajar.semester) || 1, 1), 5);
  pilihSemPortfolio(semPortfolioAktif);
}
