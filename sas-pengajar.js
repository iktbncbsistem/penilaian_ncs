// ============================================================================
// ENJIN UTAMA PORTAL PENGAJAR (PS / PVS / PP) & KAWALAN AGIHAN CPKK
// Fail: sas-pengajar.js (Dipautkan oleh pengajar.html)
// ============================================================================

const SUPABASE_URL = 'https://aigndndoujdcngtwsusg.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFpZ25kbmRvdWpkY25ndHdzdXNnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDQzNDQsImV4cCI6MjExMTY4MDM0NH0.3MOuRJtgepgDS8WeQid1PD5QpX0ETZobP-sPWexvlGo';
const db = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const DEFINISI_ELEMEN = [
  { kod: 'KUIZ_1', label: '1. KUIZ 1', jenisDb: 'KUIZ', noSet: 1, mingguAsas: 4, masaLalai: 30 },
  { kod: 'UJIAN_1', label: '2. UJIAN 1', jenisDb: 'UJIAN_TEORI', noSet: 1, mingguAsas: 7, masaLalai: 60 },
  { kod: 'TUGASAN', label: '3. TUGASAN', jenisDb: 'TUGASAN', noSet: 1, mingguAsas: 11, masaLalai: 120 },
  { kod: 'KUIZ_2', label: '4. KUIZ 2', jenisDb: 'KUIZ', noSet: 2, mingguAsas: 12, masaLalai: 30 },
  { kod: 'OA', label: '5. OA (OTHERS ASSESSMENT)', jenisDb: 'TUGASAN', noSet: 2, mingguAsas: 15, masaLalai: 120 },
  { kod: 'UJIAN_2', label: '6. UJIAN 2', jenisDb: 'UJIAN_TEORI', noSet: 2, mingguAsas: 17, masaLalai: 60 }
];

const KATA_HENTI = new Set([
  'apakah','manakah','siapakah','mengapakah','bagaimanakah','bilakah','nyatakan','berikan','terangkan',
  'pilih','antara','berikut','yang','adalah','ialah','untuk','dalam','pada','dengan','atau','dan','tidak',
  'bukan','satu','dua','tiga','empat','fungsi','utama','maksud','betul','tepat','the','which','what','is','of','to','in','for'
]);

let profilPegawai = null;
let takwimSemasa = null;
let semuaSubjekUmum = [];
let semuaPegawai = [];
let semuaPelajarAkaun = [];
let senaraiTugasanSaya = [];
let agihanAktif = null;
let kertasMengikutElemen = {};
let kolamBankSemasa = [];
let soalanBakulSemasa = [];
let tapisBankSemasa = 'SEMUA';
let idSuntingBank = null;
let modModalAiSemasa = 'NOTA';
let drafAiBank = [];
let drafAgihanAi = [];
let rekodKelasSemasa = [];
let itemPortfolioKelas = [];
let jawapanSkripAktif = [];
let rekodSkripAktif = null;

// ============================================================================
// 1. AUTENTIKASI GOOGLE SSO & PEMUATAN DATA AWAL
// ============================================================================
async function logMasukGoogle() {
  await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
}

async function logKeluar() {
  await db.auth.signOut();
  window.location.reload();
}

async function mulakanStudioPengajar() {
  sediaKanvasTandatangan();
  const { data: { session } } = await db.auth.getSession();
  if (!session?.user?.email) return;

  const emel = session.user.email.toLowerCase();
  const { data: peg } = await db.from('pegawai').select('*').ilike('emel', emel).eq('aktif', true).maybeSingle();
  if (!peg) {
    document.getElementById('mesej-auth').innerHTML = `<span class="text-red-600 font-bold">Akses Ditolak:</span> E-mel <strong>${emel}</strong> belum didaftarkan sebagai Pegawai/Pengajar oleh CPKK.`;
    return;
  }

  profilPegawai = peg;
  document.getElementById('skrin-auth').classList.add('hidden');
  document.getElementById('nav-utama').classList.remove('hidden');
  document.getElementById('kotak-profil-kanan').classList.remove('hidden');
  document.getElementById('nama-pegawai-header').innerText = peg.nama_penuh;
  document.getElementById('peranan-pegawai-header').innerText = `Akaun Induk: ${peg.jawatan}`;

  if (peg.jawatan === 'CPKK') {
    document.getElementById('tab-utama-cpkk').classList.remove('hidden');
  }

  await muatDataAsasGlobal();
  await muatTugasanSaya();
  document.getElementById('panel-utama-tugasan').classList.remove('hidden');
}

async function muatDataAsasGlobal() {
  const [{ data: takwim }, { data: sub }, { data: pel }] = await Promise.all([
    db.from('takwim_semester').select('*').eq('nama_sesi', 'SESI SEMASA').maybeSingle(),
    db.from('subjek_umum').select('*').eq('aktif', true).order('kod_subjek'),
    db.from('akaun_pelajar').select('*').order('nama_penuh')
  ]);

  takwimSemasa = takwim || { nama_sesi: 'SESI SEMASA', label_sesi: 'SESI LATIHAN SEMASA (20 MINGGU)', tarikh_mula: new Date().toISOString().slice(0, 10), jumlah_minggu: 20, senarai_cuti: [] };
  semuaSubjekUmum = sub || [];
  semuaPelajarAkaun = pel || [];

  // Cuba gabung jadual pelajar_aktif jika wujud dalam DB yang sama
  try {
    const { data: pelAktif } = await db.from('pelajar_aktif').select('*').limit(1000);
    if (Array.isArray(pelAktif) && pelAktif.length) {
      const petaKp = new Set(semuaPelajarAkaun.map(p => bersihkanKp(p.no_kp)));
      pelAktif.forEach(pa => {
        const kp = bersihkanKp(pa.no_kp || pa.nokp || '');
        if (kp && !petaKp.has(kp)) {
          petaKp.add(kp);
          semuaPelajarAkaun.push({
            no_kp: kp,
            nama_penuh: (pa.nama_penuh || pa.nama || '-').toUpperCase(),
            kod_kursus: (pa.kod_kursus || pa.kursus || '').toUpperCase(),
            semester: String(pa.semester || 1),
            elektif_agama: 'ISLAM'
          });
        }
      });
    }
  } catch (e) {}

  kemaskiniHeaderMingguTakwim();
}

function bersihkanKp(kp) { return String(kp || '').replace(/[^0-9]/g, ''); }

function kiraMingguSemasa() {
  if (!takwimSemasa?.tarikh_mula) return 1;
  const mula = new Date(takwimSemasa.tarikh_mula + 'T00:00:00');
  const bezaHari = Math.floor((Date.now() - mula.getTime()) / 86400000);
  const m = Math.floor(bezaHari / 7) + 1;
  return Math.min(Math.max(m, 1), takwimSemasa.jumlah_minggu || 20);
}

function kemaskiniHeaderMingguTakwim() {
  const m = kiraMingguSemasa();
  const jum = takwimSemasa?.jumlah_minggu || 20;
  document.getElementById('info-sesi-semasa').innerText = `📅 ${takwimSemasa?.label_sesi || 'SESI SEMASA'} • MINGGU ${m} / ${jum}`;
}

function tukarTabUtama(tab) {
  document.getElementById('panel-utama-tugasan').classList.toggle('hidden', tab !== 'tugasan');
  document.getElementById('panel-utama-cpkk').classList.toggle('hidden', tab !== 'cpkk');
  document.getElementById('panel-ruang-subjek').classList.add('hidden');

  const bTug = document.getElementById('tab-utama-tugasan');
  const bCpkk = document.getElementById('tab-utama-cpkk');
  bTug.className = tab === 'tugasan' ? 'bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl';
  if (bCpkk && !bCpkk.classList.contains('hidden')) {
    bCpkk.className = tab === 'cpkk' ? 'bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl' : 'bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl';
  }

  if (tab === 'tugasan') muatTugasanSaya();
  if (tab === 'cpkk') muatPanelCpkk();
}

// ============================================================================
// 2. ENJIN PENJADUALAN PINTAR 20 MINGGU (ISNIN-JUMAAT & ANJAKAN CUTI UMUM)
// ============================================================================
const PETA_INDEKS_HARI = { 'ISNIN': 0, 'SELASA': 1, 'RABU': 2, 'KHAMIS': 3, 'JUMAAT': 4 };

function janaCadanganTarikh6Elemen(hariKuliah = 'ISNIN', kodSubjek = '') {
  const tarikhMulaStr = takwimSemasa?.tarikh_mula || new Date().toISOString().slice(0, 10);
  const mula = new Date(tarikhMulaStr + 'T00:00:00');
  // Selaraskan kepada Isnin minggu pertama
  const hariAsal = mula.getDay(); // 0=Ahad, 1=Isnin..
  const anjakKeIsnin = hariAsal === 0 ? 1 : (hariAsal === 6 ? 2 : 1 - hariAsal);
  mula.setDate(mula.getDate() + anjakKeIsnin);

  const indeksHari = PETA_INDEKS_HARI[hariKuliah.toUpperCase()] ?? 0;
  const setCuti = new Set((takwimSemasa?.senarai_cuti || []).map(c => c.tarikh));
  // Elak semua 5 subjek jatuh pada minggu yang sama tepat (agihan seimbang ikut abjad kod_subjek)
  const giliranSubjek = (kodSubjek.charCodeAt(2) || 0) % 2;

  const hasil = {};
  DEFINISI_ELEMEN.forEach(el => {
    let mingguSasaran = el.mingguAsas;
    if ((el.kod === 'UJIAN_1' || el.kod === 'KUIZ_1') && giliranSubjek === 1) {
      mingguSasaran = Math.max(3, mingguSasaran - 1);
    }
    let tarikhCalon = new Date(mula);
    tarikhCalon.setDate(mula.getDate() + ((mingguSasaran - 1) * 7) + indeksHari);

    // Jika jatuh pada cuti umum atau Sabtu/Ahad, anjak ke minggu berikutnya pada hari kuliah yang sama
    let cubaan = 0;
    while (cubaan < 5) {
      const iso = tarikhCalon.toISOString().slice(0, 10);
      const hr = tarikhCalon.getDay();
      if (hr !== 0 && hr !== 6 && !setCuti.has(iso)) {
        hasil[el.kod] = iso;
        break;
      }
      tarikhCalon.setDate(tarikhCalon.getDate() + 7);
      cubaan++;
    }
    if (!hasil[el.kod]) hasil[el.kod] = tarikhCalon.toISOString().slice(0, 10);
  });
  return hasil;
}

// ============================================================================
// 3. TAB TUGASAN SAYA (1 AKAUN PELBAGAI PERANAN: PS, PVS, PP)
// ============================================================================
async function muatTugasanSaya() {
  let query = db.from('agihan_pengajar').select('*, pegawai(nama_penuh)').eq('aktif', true).order('semester').order('kod_subjek');
  if (profilPegawai.jawatan !== 'CPKK') {
    query = query.eq('pegawai_id', profilPegawai.id);
  }
  const { data } = await query;
  senaraiTugasanSaya = data || [];

  const bilPs = senaraiTugasanSaya.filter(a => a.peranan_tugas === 'PS').length;
  const bilPvs = senaraiTugasanSaya.filter(a => a.peranan_tugas === 'PVS').length;
  const bilTek = senaraiTugasanSaya.filter(a => a.kategori !== 'UMUM_KBS' || ['PP', 'PPD'].includes(a.peranan_tugas)).length;

  document.getElementById('ringkasan-beban-tugas').innerHTML = `
    <span class="px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">📘 ${bilPs} Kelas PS</span>
    <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">✅ ${bilPvs} Verifikasi PVS</span>
    <span class="px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">🔧 ${bilTek} Teknikal</span>
  `;

  const grid = document.getElementById('grid-kad-tugasan');
  if (!senaraiTugasanSaya.length) {
    grid.innerHTML = `
      <div class="md:col-span-2 bg-white rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center space-y-2">
        <p class="text-sm font-extrabold text-slate-700">Belum Ada Agihan Subjek Bagi Akaun Anda</p>
        <p class="text-xs text-slate-500">${profilPegawai.jawatan === 'CPKK' ? 'Klik tab "⚙️ Agihan & Takwim CPKK" di atas untuk mengagihkan subjek kepada pengajar.' : 'Sila hubungi Pentadbir CPKK untuk pengesahan agihan subjek semester semasa.'}</p>
      </div>`;
    return;
  }

  grid.innerHTML = senaraiTugasanSaya.map(a => {
    const bilPel = tapisPelajarIkutKelasDanSubjek(a.kod_kursus, a.semester, a.kod_subjek).length;
    const ialahTeknikal = a.kategori !== 'UMUM_KBS' || ['PP', 'PPD'].includes(a.peranan_tugas);
    const namaPeg = profilPegawai.jawatan === 'CPKK' ? `<span class="text-[11px] font-bold text-indigo-700">👤 ${a.pegawai?.nama_penuh || '-'}</span> • ` : '';

    if (ialahTeknikal) {
      return `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between opacity-85">
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-slate-200 text-slate-700">${a.peranan_tugas} • SUBJEK TEKNIKAL NOSS</span>
              <span class="text-[10px] font-bold text-slate-500">Ditangguhkan</span>
            </div>
            <h3 class="text-base font-extrabold text-slate-800">${a.kod_subjek} — ${a.nama_subjek}</h3>
            <p class="text-xs text-slate-500">${namaPeg}Kelas: <strong>${a.kod_kursus}</strong> (Sem ${a.semester}) • ${bilPel} Pelajar</p>
            <p class="text-[11px] bg-slate-50 border rounded-xl p-2.5 text-slate-600">⏳ Mod Fizikal — Modul digital Subjek Teknikal ditangguhkan sementara bagi memantapkan Subjek Umum.</p>
          </div>
          <button type="button" disabled class="mt-4 w-full bg-slate-200 text-slate-500 text-xs font-extrabold py-2.5 rounded-xl cursor-not-allowed">
            Menunggu Pengaktifan Modul Teknikal
          </button>
        </div>`;
    }

    const ialahPvs = a.peranan_tugas === 'PVS';
    const warnaLencana = ialahPvs ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800';
    const warnaButang = ialahPvs ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-700 hover:bg-blue-800';
    const teksButang = ialahPvs ? 'Buka Meja Verifikasi PVS →' : 'Buka Ruang Kerja Subjek →';

    return `
      <div class="bg-white rounded-2xl shadow-sm hover:shadow-md border border-slate-200 p-5 flex flex-col justify-between transition">
        <div class="space-y-2.5">
          <div class="flex justify-between items-center">
            <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${warnaLencana}">
              ${ialahPvs ? 'PVS • VERIFIKASI SUBJEK UMUM' : 'PS • PENGAJAR SUBJEK UMUM'}
            </span>
            <span class="text-[11px] font-bold text-slate-500">${a.hari_kuliah} (${a.masa_kuliah || '-'})</span>
          </div>
          <h3 class="text-base font-extrabold text-slate-900">${a.kod_subjek} — ${a.nama_subjek}</h3>
          <p class="text-xs text-slate-600">${namaPeg}Kelas: <strong>${a.kod_kursus}</strong> (Sem ${a.semester}) • <strong>${bilPel} Pelajar</strong></p>
          <div class="flex flex-wrap gap-1.5 pt-1 text-[10px] font-bold text-slate-600">
            <span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800">🔗 Kongsi Bank Soalan ${a.kod_subjek}</span>
            <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800">📅 6 Elemen Auto-Takwim</span>
          </div>
        </div>
        <button type="button" onclick="bukaRuangKerjaSubjek('${a.id}')"
          class="mt-4 w-full ${warnaButang} text-white text-xs font-extrabold py-2.5 rounded-xl shadow-sm transition">
          ${teksButang}
        </button>
      </div>`;
  }).join('');
}

function tapisPelajarIkutKelasDanSubjek(kodKursus, semester, kodSubjek) {
  return semuaPelajarAkaun.filter(p => {
    const padanKursus = (p.kod_kursus || '').toUpperCase() === String(kodKursus || '').toUpperCase();
    const padanSem = parseInt(p.semester || 1) === parseInt(semester || 1);
    if (!padanKursus || !padanSem) return false;
    const el = p.elektif_agama || 'ISLAM';
    if (kodSubjek === 'UIS 110' && el !== 'ISLAM') return false;
    if (kodSubjek === 'UML 110' && el !== 'MORAL') return false;
    return true;
  });
}

// ============================================================================
// 4. RUANG KERJA SUBJEK: TAKWIM 6 PENILAIAN & MATRIKS PELAJAR
// ============================================================================
async function bukaRuangKerjaSubjek(agihanId) {
  agihanAktif = senaraiTugasanSaya.find(a => a.id === agihanId);
  if (!agihanAktif) return;

  // Pastikan cadangan tarikh 6 elemen wujud
  if (!agihanAktif.tarikh_cadangan_json || Object.keys(agihanAktif.tarikh_cadangan_json).length < 6) {
    const cadangan = janaCadanganTarikh6Elemen(agihanAktif.hari_kuliah, agihanAktif.kod_subjek);
    agihanAktif.tarikh_cadangan_json = { ...cadangan, ...(agihanAktif.tarikh_cadangan_json || {}) };
    await db.from('agihan_pengajar').update({ tarikh_cadangan_json: agihanAktif.tarikh_cadangan_json }).eq('id', agihanAktif.id);
  }

  document.getElementById('panel-utama-tugasan').classList.add('hidden');
  document.getElementById('panel-ruang-subjek').classList.remove('hidden');

  const lencana = document.getElementById('lencana-peranan-aktif');
  lencana.innerText = agihanAktif.peranan_tugas;
  lencana.className = agihanAktif.peranan_tugas === 'PVS'
    ? 'text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800'
    : 'text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded bg-blue-100 text-blue-800';

  document.getElementById('tajuk-subjek-aktif').innerText = `${agihanAktif.kod_subjek} — ${agihanAktif.nama_subjek}`;
  document.getElementById('subtajuk-subjek-aktif').innerText = `Kelas ${agihanAktif.kod_kursus} • Semester ${agihanAktif.semester} • Kuliah ${agihanAktif.hari_kuliah} (${agihanAktif.masa_kuliah || '-'})`;
  document.getElementById('label-kod-bank').innerText = agihanAktif.kod_subjek;

  // Sembunyikan Studio Bina Soalan jika peranan kad ialah PVS tulen
  document.getElementById('subtab-btn-studio').classList.toggle('hidden', agihanAktif.peranan_tugas === 'PVS');

  await muatDataPenuhRuangSubjek();
  tukarSubTab(agihanAktif.peranan_tugas === 'PVS' ? 'semak' : 'takwim');
}

function kembaliKeTugasanSaya() {
  agihanAktif = null;
  document.getElementById('panel-ruang-subjek').classList.add('hidden');
  document.getElementById('panel-utama-tugasan').classList.remove('hidden');
  muatTugasanSaya();
}

function tukarSubTab(sub) {
  ['takwim', 'studio', 'semak'].forEach(s => {
    document.getElementById(`subpanel-${s}`).classList.toggle('hidden', s !== sub);
    const b = document.getElementById(`subtab-btn-${s}`);
    b.className = s === sub
      ? 'bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition'
      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl transition';
    if (s === 'studio' && agihanAktif?.peranan_tugas === 'PVS') b.classList.add('hidden');
  });

  if (sub === 'studio') { muatKolamBankInduk(); tukarBakulElemen(); }
  if (sub === 'semak') { document.getElementById('kotak-skrip-individu').classList.add('hidden'); muatSenaraiUntukSemakan(); }
}

async function muatDataPenuhRuangSubjek() {
  if (!agihanAktif) return;
  const { data: kertasList } = await db
    .from('kertas_penilaian')
    .select('*')
    .eq('kod_subjek', agihanAktif.kod_subjek)
    .eq('semester', agihanAktif.semester);

  kertasMengikutElemen = {};
  (kertasList || []).forEach(k => {
    const sepadanKelas = !k.kod_kursus_sasaran || k.kod_kursus_sasaran.toUpperCase() === agihanAktif.kod_kursus.toUpperCase();
    if (!sepadanKelas) return;
    let kodEl = k.kod_elemen;
    if (!kodEl) {
      if (k.jenis_elemen === 'KUIZ') kodEl = (k.no_set === 2) ? 'KUIZ_2' : 'KUIZ_1';
      else if (k.jenis_elemen === 'UJIAN_TEORI') kodEl = (k.no_set === 2) ? 'UJIAN_2' : 'UJIAN_1';
      else if (k.jenis_elemen === 'TUGASAN') kodEl = (k.no_set === 2) ? 'OA' : 'TUGASAN';
    }
    if (kodEl) kertasMengikutElemen[kodEl] = k;
  });

  const idsKertas = Object.values(kertasMengikutElemen).map(k => k.id);
  if (idsKertas.length) {
    const [{ data: rekod }, { data: itemFail }] = await Promise.all([
      db.from('rekod_calon').select('*, kertas_penilaian(kod_elemen, jenis_elemen, no_set, markah_lulus_peratus, nama_unit)').in('kertas_id', idsKertas).order('tarikh_ujian', { ascending: false }),
      db.from('item_portfolio_pelajar').select('*').eq('kod_subjek', agihanAktif.kod_subjek).eq('semester', agihanAktif.semester)
    ]);
    rekodKelasSemasa = (rekod || []).filter(r => !r.kod_kursus || r.kod_kursus.toUpperCase() === agihanAktif.kod_kursus.toUpperCase());
    itemPortfolioKelas = itemFail || [];
  } else {
    rekodKelasSemasa = [];
    itemPortfolioKelas = [];
  }

  lukisKadEnamElemen();
  lukisMatriksPelajar();
}

function lukisKadEnamElemen() {
  const bekas = document.getElementById('grid-enam-elemen');
  const ialahPs = agihanAktif.peranan_tugas !== 'PVS';

  bekas.innerHTML = DEFINISI_ELEMEN.map(el => {
    const k = kertasMengikutElemen[el.kod] || null;
    const tarikhCadang = k?.tarikh_penilaian || agihanAktif.tarikh_cadangan_json?.[el.kod] || '';
    const rekodEl = rekodKelasSemasa.filter(r => k && r.kertas_id === k.id);
    const menungguPs = rekodEl.filter(r => r.status === 'SELESAI').length;
    const menungguPvs = rekodEl.filter(r => r.status === 'DISAHKAN_PP').length;

    let statusBadge = `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">Belum Dibina</span>`;
    if (k) {
      statusBadge = k.aktif
        ? `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">🟢 Dibuka (PIN: ${k.pin_sesi || '-'})</span>`
        : `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">🔒 Draf / Ditutup</span>`;
    }

    return `
      <div class="border rounded-2xl p-4 bg-slate-50/70 flex flex-col justify-between space-y-3">
        <div class="space-y-1.5">
          <div class="flex justify-between items-center gap-1">
            <span class="text-xs font-extrabold text-slate-900">${el.label}</span>
            ${statusBadge}
          </div>
          <div class="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span>📅 Sasaran (Minggu ${el.mingguAsas}):</span>
            <input type="date" value="${tarikhCadang}" ${ialahPs ? '' : 'disabled'}
              onchange="simpanTarikhElemen('${el.kod}', this.value)"
              class="border rounded px-1.5 py-0.5 text-[11px] font-bold bg-white">
          </div>
          <p class="text-[11px] text-slate-500">
            Hantar: <strong>${rekodEl.length}</strong> calon
            ${menungguPs ? ` • <span class="text-blue-700 font-bold">${menungguPs} Menunggu PS</span>` : ''}
            ${menungguPvs ? ` • <span class="text-emerald-700 font-bold">${menungguPvs} Menunggu PVS</span>` : ''}
          </p>
        </div>
        <div class="flex gap-2 pt-1">
          ${ialahPs ? `
            <button type="button" onclick="lompatBinaSet('${el.kod}')" class="flex-1 bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold py-2 rounded-xl transition">
              ⚙️ ${k ? 'Urus Set' : 'Bina Set'}
            </button>` : ''}
          <button type="button" onclick="lompatSemakElemen('${el.kod}')" class="flex-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-bold py-2 rounded-xl transition">
            🤖 Semak (${rekodEl.length})
          </button>
        </div>
      </div>`;
  }).join('');
}

async function simpanTarikhElemen(kodElemen, tarikhBaru) {
  if (!tarikhBaru || !agihanAktif) return;
  const hari = new Date(tarikhBaru + 'T00:00:00').getDay();
  if (hari === 0 || hari === 6) {
    alert('Sabtu & Ahad tiada aktiviti pembelajaran. Sila pilih hari Isnin hingga Jumaat.');
    lukisKadEnamElemen();
    return;
  }
  const setCuti = new Set((takwimSemasa?.senarai_cuti || []).map(c => c.tarikh));
  if (setCuti.has(tarikhBaru)) {
    alert('⚠️ Perhatian: Tarikh tersebut jatuh pada hari Cuti Umum/Institut dalam Takwim Semester!');
  }

  agihanAktif.tarikh_cadangan_json = { ...(agihanAktif.tarikh_cadangan_json || {}), [kodElemen]: tarikhBaru };
  await db.from('agihan_pengajar').update({ tarikh_cadangan_json: agihanAktif.tarikh_cadangan_json }).eq('id', agihanAktif.id);
  const k = kertasMengikutElemen[kodElemen];
  if (k) await db.from('kertas_penilaian').update({ tarikh_penilaian: tarikhBaru }).eq('id', k.id);
}

function lompatBinaSet(kodElemen) {
  document.getElementById('pilih-bakul-elemen').value = kodElemen;
  tukarSubTab('studio');
}

function lompatSemakElemen(kodElemen) {
  document.getElementById('tapis-semak-elemen').value = kodElemen;
  tukarSubTab('semak');
}

function lukisMatriksPelajar() {
  if (!agihanAktif) return;
  const carian = (document.getElementById('cari-pelajar-matriks')?.value || '').trim().toLowerCase();
  const senaraiAsas = tapisPelajarIkutKelasDanSubjek(agihanAktif.kod_kursus, agihanAktif.semester, agihanAktif.kod_subjek);
  const petaPelajar = new Map();

  senaraiAsas.forEach(p => petaPelajar.set(bersihkanKp(p.no_kp), { nama: p.nama_penuh, no_kp: bersihkanKp(p.no_kp) }));
  rekodKelasSemasa.forEach(r => {
    const kp = bersihkanKp(r.no_kp);
    if (kp && !petaPelajar.has(kp)) petaPelajar.set(kp, { nama: r.nama_calon, no_kp: kp });
  });

  let senarai = Array.from(petaPelajar.values()).sort((a, b) => a.nama.localeCompare(b.nama));
  if (carian) senarai = senarai.filter(p => p.nama.toLowerCase().includes(carian) || p.no_kp.includes(carian));

  document.getElementById('info-bil-pelajar').innerText = `${senarai.length} Pelajar Kelas ${agihanAktif.kod_kursus} (Sem ${agihanAktif.semester})`;
  const tbody = document.getElementById('tbody-matriks-pelajar');

  if (!senarai.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">Tiada rekod pelajar ditemui bagi kelas ${agihanAktif.kod_kursus}.</td></tr>`;
    return;
  }

  const setRekodDifail = new Set(itemPortfolioKelas.map(i => i.rekod_id));

  tbody.innerHTML = senarai.map(pel => {
    let kiraDisahkanPvs = 0;
    let kiraDifail = 0;

    const selElemen = DEFINISI_ELEMEN.map(el => {
      const k = kertasMengikutElemen[el.kod];
      if (!k) return `<td class="py-2.5 px-2 text-center text-slate-300">--</td>`;
      const rekodCalon = rekodKelasSemasa.filter(r => r.kertas_id === k.id && bersihkanKp(r.no_kp) === pel.no_kp);
      if (!rekodCalon.length) return `<td class="py-2.5 px-2 text-center text-slate-400">Belum</td>`;

      const terkini = rekodCalon[0];
      if (terkini.status === 'DISAHKAN_PPD') {
        kiraDisahkanPvs++;
        if (setRekodDifail.has(terkini.id)) kiraDifail++;
      }
      const ul = terkini.bil_ulangan > 0 ? `<div class="text-[9px] text-blue-700 font-extrabold">Ulangan ${terkini.bil_ulangan}</div>` : '';
      const warna = terkini.keputusan === 'LULUS' ? 'text-emerald-700' : (terkini.keputusan === 'MENUNGGU SEMAKAN' ? 'text-purple-700' : 'text-red-600');
      return `<td class="py-2.5 px-2 text-center"><div class="font-extrabold ${warna}">${terkini.markah_betul}/${terkini.jumlah_markah}</div>${ul}</td>`;
    }).join('');

    let badgeFail = `<span class="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-500">Tiada Kertas Sah</span>`;
    if (kiraDisahkanPvs > 0) {
      badgeFail = kiraDifail >= kiraDisahkanPvs
        ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">✓ ${kiraDifail}/${kiraDisahkanPvs} Difailkan</span>`
        : `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800">⏳ ${kiraDifail}/${kiraDisahkanPvs} Difailkan</span>`;
    }

    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2.5 px-3">
          <div class="font-bold text-slate-900">${pel.nama}</div>
          <div class="text-[10px] font-mono text-slate-500">${pel.no_kp}</div>
        </td>
        ${selElemen}
        <td class="py-2.5 px-3 text-center">${badgeFail}</td>
      </tr>`;
  }).join('');
}

// ============================================================================
// 5. ENJIN 3 LAPISAN PENGESAN & PENGHALANG SOALAN HAMPIR SAMA (ANTI-PERTINDIHAN)
// ============================================================================
function tokenisasiBersih(teks) {
  return String(teks || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !KATA_HENTI.has(w));
}

function bigramSet(teks) {
  const b = String(teks || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const s = new Set();
  for (let i = 0; i < b.length - 1; i++) s.add(b.slice(i, i + 2));
  return s;
}

function kiraPeratusPersamaanSoalan(s1, s2) {
  // Lapisan Kunci Keluarga Variasi (Variant Lock)
  if (s1.kumpulan_variasi_id && s2.kumpulan_variasi_id && s1.kumpulan_variasi_id === s2.kumpulan_variasi_id) {
    return { peratus: 100, sebab: 'Keluarga Variasi Ulangan Sama' };
  }

  const gabung1 = `${s1.teks_soalan || ''} ${s1.pilihan_a || ''} ${s1.pilihan_b || ''} ${s1.pilihan_c || ''} ${s1.pilihan_d || ''}`;
  const gabung2 = `${s2.teks_soalan || ''} ${s2.pilihan_a || ''} ${s2.pilihan_b || ''} ${s2.pilihan_c || ''} ${s2.pilihan_d || ''}`;

  const t1 = new Set(tokenisasiBersih(gabung1));
  const t2 = new Set(tokenisasiBersih(gabung2));
  let jaccard = 0;
  if (t1.size && t2.size) {
    let sama = 0;
    t1.forEach(w => { if (t2.has(w)) sama++; });
    jaccard = sama / (t1.size + t2.size - sama);
  }

  const bg1 = bigramSet(s1.teks_soalan || '');
  const bg2 = bigramSet(s2.teks_soalan || '');
  let dice = 0;
  if (bg1.size && bg2.size) {
    let samaBg = 0;
    bg1.forEach(g => { if (bg2.has(g)) samaBg++; });
    dice = (2 * samaBg) / (bg1.size + bg2.size);
  }

  const skor = Math.round(Math.max(jaccard, (jaccard * 0.55) + (dice * 0.45)) * 100);
  return { peratus: skor, sebab: 'Persamaan Kata Kunci & Pilihan' };
}

function cariPertindihanTertinggi(calonSoalan, senaraiRujukan, abaikanId = null) {
  let maks = { peratus: 0, indeks: -1, soalan: null, sebab: '' };
  senaraiRujukan.forEach((ruj, idx) => {
    if (abaikanId && (ruj.id === abaikanId || ruj.bank_soalan_id === abaikanId)) return;
    const { peratus, sebab } = kiraPeratusPersamaanSoalan(calonSoalan, ruj);
    if (peratus > maks.peratus) {
      maks = { peratus, indeks: idx + 1, soalan: ruj, sebab };
    }
  });
  return maks;
}

// ============================================================================
// 6. KOLAM BANK SOALAN INDUK & BAKUL SET PENILAIAN (JSU + AUDIT AI)
// ============================================================================
async function muatKolamBankInduk() {
  if (!agihanAktif) return;
  const { data } = await db
    .from('bank_soalan')
    .select('*')
    .eq('kod_subjek', agihanAktif.kod_subjek)
    .order('created_at', { ascending: false });

  kolamBankSemasa = data || [];
  lukisKolamBank();
}

function setTapisBank(nilai) {
  tapisBankSemasa = nilai;
  document.querySelectorAll('.pil-bank').forEach(b => {
    const aktif = b.dataset.tapis === nilai;
    b.className = aktif ? 'pil-bank bg-blue-800 text-white px-3 py-1 rounded-full' : 'pil-bank bg-slate-100 text-slate-700 px-3 py-1 rounded-full';
  });
  lukisKolamBank();
}

function lukisKolamBank() {
  const carian = (document.getElementById('cari-bank-soalan')?.value || '').trim().toLowerCase();
  let senarai = kolamBankSemasa.filter(s => {
    if (['MUDAH', 'SEDERHANA', 'SUKAR'].includes(tapisBankSemasa) && s.aras_jsu !== tapisBankSemasa) return false;
    if (['MCQ', 'STRUKTUR_TEKS', 'LUKISAN_KANVAS', 'TULISAN_GAMBAR'].includes(tapisBankSemasa) && s.jenis_soalan !== tapisBankSemasa) return false;
    if (carian && !`${s.teks_soalan} ${s.topik}`.toLowerCase().includes(carian)) return false;
    return true;
  });

  document.getElementById('kiraan-bank-tersedia').innerText = `${senarai.length} / ${kolamBankSemasa.length} Soalan`;
  const bekas = document.getElementById('senarai-kolam-bank');

  if (!senarai.length) {
    bekas.innerHTML = `<div class="p-8 border-2 border-dashed rounded-2xl text-center text-xs text-slate-400">Tiada soalan dalam kolam bagi tapisan ini. Gunakan butang di atas untuk menjana atau menambah soalan.</div>`;
    return;
  }

  const setIdSudahDalamBakul = new Set(soalanBakulSemasa.map(x => x.bank_soalan_id).filter(Boolean));

  bekas.innerHTML = senarai.map(s => {
    const sudahMasuk = setIdSudahDalamBakul.has(s.id);
    const tindih = !sudahMasuk ? cariPertindihanTertinggi(s, soalanBakulSemasa) : { peratus: 0 };
    const disekatTindih = tindih.peratus >= 68;

    const kelasKad = disekatTindih
      ? 'border-2 border-red-300 bg-red-50/50'
      : (sudahMasuk ? 'border border-emerald-300 bg-emerald-50/30' : 'border border-slate-200 bg-white');

    let butangAksi = `<button type="button" onclick="masukkanKeBakulSet('${s.id}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg">+ Masuk Set</button>`;
    if (sudahMasuk) {
      butangAksi = `<span class="bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-3 py-1.5 rounded-lg">✓ Dalam Set</span>`;
    } else if (disekatTindih) {
      butangAksi = `<button type="button" disabled class="bg-red-600 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg opacity-90 cursor-not-allowed">🔒 Disekat (${tindih.peratus}% Sama)</button>`;
    }

    return `
      <div class="rounded-xl p-3.5 space-y-2 text-xs ${kelasKad}">
        ${disekatTindih ? `
          <div class="text-[11px] font-extrabold text-red-700 bg-red-100 border border-red-200 rounded-lg px-2.5 py-1.5">
            ⚠️ AMARAN: ${tindih.peratus}% Hampir Sama dengan Soalan #${tindih.indeks} dalam Set (${tindih.sebab})
          </div>` : ''}
        <div class="flex flex-wrap justify-between items-center gap-1.5 text-[10px] font-bold text-slate-500">
          <span>${s.topik} • Aras: <strong>${s.aras_jsu}</strong> • ${s.jenis_soalan} (${s.markah_soalan}m)</span>
          <button type="button" onclick="padamDariBank('${s.id}')" class="text-red-500 hover:underline">Padam</button>
        </div>
        <p class="font-bold text-slate-900 leading-relaxed">${s.teks_soalan}</p>
        ${s.jenis_soalan === 'MCQ' ? `
          <div class="grid sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
            <span class="${s.jawapan_betul==='A'?'font-extrabold text-emerald-700':''}">A. ${s.pilihan_a}</span>
            <span class="${s.jawapan_betul==='B'?'font-extrabold text-emerald-700':''}">B. ${s.pilihan_b}</span>
            <span class="${s.jawapan_betul==='C'?'font-extrabold text-emerald-700':''}">C. ${s.pilihan_c}</span>
            <span class="${s.jawapan_betul==='D'?'font-extrabold text-emerald-700':''}">D. ${s.pilihan_d}</span>
          </div>` : `<p class="text-[11px] text-purple-800 bg-purple-50 rounded px-2 py-1"><strong>Skema/Rubrik:</strong> ${s.skema_rubrik || '-'}</p>`}
        <div class="flex flex-wrap items-center gap-2 pt-1">
          ${butangAksi}
          <button type="button" onclick="janaVariasiUlanganAI('${s.id}')" class="bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg">
            ✨ Jana Variasi Ulangan
          </button>
          <button type="button" onclick="bukaModalSoalanManual('${s.id}')" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg">
            ✏️ Sunting
          </button>
        </div>
      </div>`;
  }).join('');
}

async function pastikanKertasElemenWujud(kodElemen) {
  if (kertasMengikutElemen[kodElemen]) return kertasMengikutElemen[kodElemen];
  const def = DEFINISI_ELEMEN.find(e => e.kod === kodElemen) || DEFINISI_ELEMEN[0];
  const pinAuto = String(Math.floor(1000 + Math.random() * 9000));
  const tarikh = agihanAktif.tarikh_cadangan_json?.[kodElemen] || null;

  const { data, error } = await db.from('kertas_penilaian').insert([{
    kod_pusat: 'K03010',
    nama_pusat: 'INSTITUT KEMAHIRAN TINGGI BELIA NEGARA CHEMBONG',
    kod_unit: agihanAktif.kod_subjek,
    nama_unit: `${def.label.replace(/^\d+\.\s*/, '')} (${agihanAktif.kod_kursus})`,
    semester: agihanAktif.semester,
    tahap: `SEMESTER ${agihanAktif.semester}`,
    masa_minit: def.masaLalai,
    markah_lulus_peratus: 50,
    aktif: false,
    pin_sesi: pinAuto,
    kategori_kertas: 'UMUM_KBS',
    kod_subjek: agihanAktif.kod_subjek,
    jenis_elemen: def.jenisDb,
    no_set: def.noSet,
    agihan_id: agihanAktif.id,
    kod_kursus_sasaran: agihanAktif.kod_kursus,
    kod_elemen: kodElemen,
    tarikh_penilaian: tarikh,
    dicipta_oleh: profilPegawai.id
  }]).select().single();

  if (error) throw new Error(error.message);
  kertasMengikutElemen[kodElemen] = data;
  return data;
}

async function tukarBakulElemen() {
  if (!agihanAktif) return;
  const kodEl = document.getElementById('pilih-bakul-elemen').value;
  document.getElementById('kotak-hasil-audit-ai').classList.add('hidden');
  const k = kertasMengikutElemen[kodEl] || null;

  if (!k) {
    soalanBakulSemasa = [];
    const def = DEFINISI_ELEMEN.find(e => e.kod === kodEl);
    document.getElementById('set-masa-minit').value = def?.masaLalai || 45;
    document.getElementById('set-pin-sesi').value = Math.floor(1000 + Math.random() * 9000);
    document.getElementById('set-status-aktif').checked = false;
    lukisBakulSet();
    lukisKolamBank();
    return;
  }

  document.getElementById('set-masa-minit').value = k.masa_minit || 45;
  document.getElementById('set-pin-sesi').value = k.pin_sesi || '';
  document.getElementById('set-status-aktif').checked = Boolean(k.aktif);

  const { data } = await db.from('soalan').select('*').eq('kertas_id', k.id).order('no_soalan');
  soalanBakulSemasa = data || [];
  lukisBakulSet();
  lukisKolamBank();
}

function lukisBakulSet() {
  const jumMarkah = soalanBakulSemasa.reduce((acc, s) => acc + (parseFloat(s.markah_soalan) || 1), 0);
  document.getElementById('teks-jumlah-markah-set').innerText = `Jumlah: ${jumMarkah} Markah (${soalanBakulSemasa.length} Soalan)`;

  const mMudah = soalanBakulSemasa.filter(s => s.aras_jsu === 'MUDAH').reduce((a, s) => a + (parseFloat(s.markah_soalan) || 1), 0);
  const mSed = soalanBakulSemasa.filter(s => (s.aras_jsu || 'SEDERHANA') === 'SEDERHANA').reduce((a, s) => a + (parseFloat(s.markah_soalan) || 1), 0);
  const mSukar = soalanBakulSemasa.filter(s => s.aras_jsu === 'SUKAR').reduce((a, s) => a + (parseFloat(s.markah_soalan) || 1), 0);
  const per = (v) => jumMarkah > 0 ? Math.round((v / jumMarkah) * 100) : 0;

  document.getElementById('pecahan-jsu-set').innerHTML = `
    <span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">Mudah: ${mMudah}m (${per(mMudah)}%)</span>
    <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800">Sederhana: ${mSed}m (${per(mSed)}%)</span>
    <span class="px-2 py-0.5 rounded bg-red-100 text-red-800">Sukar: ${mSukar}m (${per(mSukar)}%)</span>
  `;

  const bekas = document.getElementById('senarai-bakul-set');
  if (!soalanBakulSemasa.length) {
    bekas.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-6 border border-dashed rounded-xl">Bakul set masih kosong. Klik "+ Masuk Set" pada soalan di sebelah kiri.</p>`;
    return;
  }

  bekas.innerHTML = soalanBakulSemasa.map((s, idx) => `
    <div class="border rounded-xl p-2.5 bg-slate-50 flex justify-between items-start gap-2 text-xs">
      <div>
        <span class="font-extrabold text-slate-900">${idx + 1}.</span>
        <span class="font-medium text-slate-800">${s.teks_soalan}</span>
        <span class="text-[10px] font-bold text-indigo-700 ml-1">(${s.jenis_soalan || 'MCQ'} • ${s.markah_soalan || 1}m)</span>
      </div>
      <button type="button" onclick="keluarkanDariBakul('${s.id}')" class="text-red-500 hover:bg-red-50 font-bold px-1.5 rounded">✕</button>
    </div>
  `).join('');
}

async function masukkanKeBakulSet(bankId) {
  const sBank = kolamBankSemasa.find(x => x.id === bankId);
  if (!sBank) return;

  const semak = cariPertindihanTertinggi(sBank, soalanBakulSemasa);
  if (semak.peratus >= 68) {
    return alert(`Disekat: Soalan ini ${semak.peratus}% hampir sama dengan Soalan #${semak.indeks} dalam bakul (${semak.sebab}).`);
  }

  try {
    const kodEl = document.getElementById('pilih-bakul-elemen').value;
    const kertas = await pastikanKertasElemenWujud(kodEl);
    const { error } = await db.from('soalan').insert([{
      kertas_id: kertas.id,
      no_soalan: soalanBakulSemasa.length + 1,
      jenis_soalan: sBank.jenis_soalan,
      teks_soalan: sBank.teks_soalan,
      imej_soalan_url: sBank.imej_soalan_url,
      pilihan_a: sBank.pilihan_a,
      pilihan_b: sBank.pilihan_b,
      pilihan_c: sBank.pilihan_c,
      pilihan_d: sBank.pilihan_d,
      jawapan_betul: sBank.jawapan_betul,
      markah_soalan: sBank.markah_soalan,
      skema_rubrik: sBank.skema_rubrik,
      bank_soalan_id: sBank.id,
      kumpulan_variasi_id: sBank.kumpulan_variasi_id,
      aras_jsu: sBank.aras_jsu,
      topik: sBank.topik
    }]);
    if (error) throw new Error(error.message);
    await tukarBakulElemen();
    lukisKadEnamElemen();
  } catch (e) {
    alert('Gagal memasukkan soalan ke dalam set: ' + e.message);
  }
}

async function keluarkanDariBakul(soalanSetId) {
  await db.from('soalan').delete().eq('id', soalanSetId);
  await tukarBakulElemen();
}

async function autoPilihIkutJsu() {
  const bilSasaran = parseInt(prompt('Masukkan bilangan soalan yang ingin dipilih secara automatik (Nisbah JSU 50% Mudah, 30% Sederhana, 20% Sukar) tanpa sebarang pertindihan:', '10'));
  if (!bilSasaran || bilSasaran < 1) return;

  const sasaran = {
    MUDAH: Math.round(bilSasaran * 0.5),
    SEDERHANA: Math.round(bilSasaran * 0.3),
    SUKAR: Math.max(1, bilSasaran - Math.round(bilSasaran * 0.5) - Math.round(bilSasaran * 0.3))
  };

  const senaraiSementara = [...soalanBakulSemasa];
  const untukDimasuk = [];

  ['MUDAH', 'SEDERHANA', 'SUKAR'].forEach(aras => {
    const calonAras = kolamBankSemasa.filter(b => b.aras_jsu === aras && !senaraiSementara.some(s => s.bank_soalan_id === b.id));
    let kira = 0;
    for (const c of calonAras) {
      if (kira >= sasaran[aras]) break;
      if (cariPertindihanTertinggi(c, senaraiSementara).peratus < 68) {
        senaraiSementara.push(c);
        untukDimasuk.push(c);
        kira++;
      }
    }
  });

  if (!untukDimasuk.length) return alert('Tiada soalan tambahan yang bebas pertindihan ditemui dalam Bank Soalan.');
  for (const item of untukDimasuk) {
    await masukkanKeBakulSet(item.id);
  }
}

async function simpanTetapanBakulSet() {
  const kodEl = document.getElementById('pilih-bakul-elemen').value;
  try {
    const kertas = await pastikanKertasElemenWujud(kodEl);
    const masa = parseInt(document.getElementById('set-masa-minit').value) || 45;
    const pin = document.getElementById('set-pin-sesi').value.trim().toUpperCase() || null;
    const aktif = document.getElementById('set-status-aktif').checked;

    if (aktif && soalanBakulSemasa.length === 0) {
      return alert('Tidak boleh membuka sesi kertas yang masih kosong tanpa soalan.');
    }

    const { error } = await db.from('kertas_penilaian').update({ masa_minit: masa, pin_sesi: pin, aktif }).eq('id', kertas.id);
    if (error) throw new Error(error.message);
    kertasMengikutElemen[kodEl] = { ...kertas, masa_minit: masa, pin_sesi: pin, aktif };
    lukisKadEnamElemen();
    alert(`✓ Set ${kodEl} dikemas kini! Status: ${aktif ? 'DIBUKA (PIN: ' + (pin || '-') + ')' : 'DITUTUP'}`);
  } catch (e) {
    alert('Ralat menyimpan set: ' + e.message);
  }
}

// Lapisan 3: Audit Semantik AI & Pengesan Bocor Petunjuk (Clueing)
async function auditKualitiSetAI() {
  if (soalanBakulSemasa.length < 2) return alert('Masukkan sekurang-kurangnya 2 soalan ke dalam bakul untuk menjalankan Audit AI.');
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum disimpan oleh CPKK.');

  const btn = document.getElementById('btn-audit-ai');
  btn.disabled = true;
  btn.innerText = '⏳ Mengaudit...';

  try {
    const ringkasanSet = soalanBakulSemasa.map((s, i) =>
      `#${i + 1} [ID:${s.id}]: ${s.teks_soalan} | Pilihan: A:${s.pilihan_a || '-'}, B:${s.pilihan_b || '-'}, C:${s.pilihan_c || '-'}, D:${s.pilihan_d || '-'} | Skema: ${s.jawapan_betul || s.skema_rubrik || '-'}`
    ).join('\n');

    const prompt = `Anda ialah Ketua Pemeriksa Kualiti Peperiksaan IKTBN Chembong. Semak senarai soalan dalam satu set ujian ini:
${ringkasanSet}

Kesan sebarang isu:
1. "MAKSUD_BERTINDIH": Dua soalan menyoal konsep/fakta yang hampir sama walaupun ayat berbeza.
2. "BOCOR_PETUNJUK": Teks satu soalan secara tidak sengaja membocorkan jawapan kepada soalan lain dalam set yang sama (clueing).

Pulangkan JSON sahaja: {"isu": [{"jenis": "BOCOR_PETUNJUK", "nombor_terlibat": [2, 8], "soalan_id_diganti": "uuid", "penerangan": "penjelasan ringkas Bahasa Melayu"}]}`;

    const resTeks = await panggilGemini(apiKey, [{ text: prompt }], true);
    const data = JSON.parse(resTeks);
    const isuList = data.isu || [];
    const kotak = document.getElementById('kotak-hasil-audit-ai');
    kotak.classList.remove('hidden');

    if (!isuList.length) {
      kotak.innerHTML = `<p class="text-emerald-800 font-extrabold">✅ Audit AI Lulus Bersih: Tiada soalan bertindih maksud dan tiada kebocoran petunjuk jawapan (clueing) dikesan!</p>`;
    } else {
      kotak.innerHTML = isuList.map(isu => `
        <div class="bg-white border border-purple-200 rounded-lg p-2.5 space-y-1.5">
          <p class="font-extrabold text-purple-900">⚠️ ${isu.jenis}: Soalan #${(isu.nombor_terlibat || []).join(' & #')}</p>
          <p class="text-slate-700">${isu.penerangan}</p>
          ${isu.soalan_id_diganti ? `
            <button type="button" onclick="gantiSoalanSetara('${isu.soalan_id_diganti}')"
              class="bg-purple-700 text-white text-[11px] font-bold px-3 py-1 rounded-lg">
              🔄 Ganti Soalan Setara dari Bank
            </button>` : ''}
        </div>
      `).join('');
    }
  } catch (e) {
    alert('Ralat Audit AI: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '🛡️ Audit Petunjuk AI';
  }
}

async function gantiSoalanSetara(soalanSetId) {
  const asal = soalanBakulSemasa.find(s => s.id === soalanSetId);
  if (!asal) return;
  const bakiSet = soalanBakulSemasa.filter(s => s.id !== soalanSetId);
  const pengganti = kolamBankSemasa.find(b =>
    b.id !== asal.bank_soalan_id &&
    b.jenis_soalan === asal.jenis_soalan &&
    cariPertindihanTertinggi(b, bakiSet).peratus < 65
  );
  if (!pengganti) return alert('Tiada soalan pengganti setara yang bebas pertindihan ditemui dalam Bank Soalan. Sila jana soalan baharu dahulu.');
  await db.from('soalan').delete().eq('id', soalanSetId);
  await tukarBakulElemen();
  await masukkanKeBakulSet(pengganti.id);
}

// ============================================================================
// 7. TAMBAH MANUAL, JANA VARIASI ULANGAN & AI GENERATOR DARI NOTA WIM / PDF
// ============================================================================
function bukaModalSoalanManual(bankId = null) {
  idSuntingBank = bankId;
  const s = bankId ? kolamBankSemasa.find(x => x.id === bankId) : null;
  document.getElementById('tajuk-modal-soalan').innerText = s ? '✏️ Sunting Soalan Bank' : '➕ Tambah Soalan ke Bank Soalan Induk';
  document.getElementById('inp-bank-topik').value = s?.topik || 'Topik 1';
  document.getElementById('inp-bank-aras').value = s?.aras_jsu || 'SEDERHANA';
  document.getElementById('inp-bank-markah').value = s?.markah_soalan || 1;
  document.getElementById('inp-bank-jenis').value = s?.jenis_soalan || 'MCQ';
  document.getElementById('inp-bank-teks').value = s?.teks_soalan || '';
  document.getElementById('inp-bank-a').value = s?.pilihan_a || '';
  document.getElementById('inp-bank-b').value = s?.pilihan_b || '';
  document.getElementById('inp-bank-c').value = s?.pilihan_c || '';
  document.getElementById('inp-bank-d').value = s?.pilihan_d || '';
  document.getElementById('inp-bank-betul').value = s?.jawapan_betul || 'A';
  document.getElementById('inp-bank-rubrik').value = s?.skema_rubrik || '';
  document.getElementById('inp-bank-imej').value = '';
  document.getElementById('amaran-taip-bertindih').classList.add('hidden');
  tukarBentukJawapanModal();
  document.getElementById('modal-soalan-bank').classList.remove('hidden');
}

function tutupModal(id) { document.getElementById(id)?.classList.add('hidden'); }

function tukarBentukJawapanModal() {
  const j = document.getElementById('inp-bank-jenis').value;
  document.getElementById('ruang-modal-mcq').classList.toggle('hidden', j !== 'MCQ');
  document.getElementById('ruang-modal-rubrik').classList.toggle('hidden', j === 'MCQ');
}

function semakPertindihanSemasaMenaip() {
  const calon = {
    teks_soalan: document.getElementById('inp-bank-teks').value,
    pilihan_a: document.getElementById('inp-bank-a').value,
    pilihan_b: document.getElementById('inp-bank-b').value,
    pilihan_c: document.getElementById('inp-bank-c').value,
    pilihan_d: document.getElementById('inp-bank-d').value
  };
  const amaran = document.getElementById('amaran-taip-bertindih');
  if (calon.teks_soalan.trim().length < 12) { amaran.classList.add('hidden'); return; }

  const maks = cariPertindihanTertinggi(calon, kolamBankSemasa, idSuntingBank);
  if (maks.peratus >= 68) {
    amaran.classList.remove('hidden');
    amaran.innerText = `⚠️ ${maks.peratus}% hampir sama dengan soalan sedia ada dalam Bank: "${maks.soalan.teks_soalan.slice(0, 90)}..."`;
  } else {
    amaran.classList.add('hidden');
  }
}

async function simpanSoalanKeBank() {
  const jenis = document.getElementById('inp-bank-jenis').value;
  const teks = document.getElementById('inp-bank-teks').value.trim();
  if (!teks) return alert('Sila isi teks soalan.');

  const btn = document.getElementById('btn-simpan-bank-manual');
  btn.disabled = true; btn.innerText = 'Menyimpan...';
  let urlRajah = idSuntingBank ? (kolamBankSemasa.find(x => x.id === idSuntingBank)?.imej_soalan_url || null) : null;
  const failImej = document.getElementById('inp-bank-imej')?.files?.[0];
  if (failImej) {
    try { urlRajah = await muatNaikRajahBank(failImej); }
    catch (e) { btn.disabled = false; btn.innerText = '💾 Simpan ke Bank Soalan'; return alert('Gagal muat naik rajah: ' + e.message); }
  }

  const dataSimpan = {
    imej_soalan_url: urlRajah,
    kod_subjek: agihanAktif.kod_subjek,
    topik: document.getElementById('inp-bank-topik').value.trim() || 'Topik 1',
    aras_jsu: document.getElementById('inp-bank-aras').value,
    jenis_soalan: jenis,
    teks_soalan: teks,
    pilihan_a: jenis === 'MCQ' ? document.getElementById('inp-bank-a').value.trim() : null,
    pilihan_b: jenis === 'MCQ' ? document.getElementById('inp-bank-b').value.trim() : null,
    pilihan_c: jenis === 'MCQ' ? document.getElementById('inp-bank-c').value.trim() : null,
    pilihan_d: jenis === 'MCQ' ? document.getElementById('inp-bank-d').value.trim() : null,
    jawapan_betul: jenis === 'MCQ' ? document.getElementById('inp-bank-betul').value : null,
    markah_soalan: parseFloat(document.getElementById('inp-bank-markah').value) || 1,
    skema_rubrik: jenis !== 'MCQ' ? document.getElementById('inp-bank-rubrik').value.trim() : null,
    dicipta_oleh: profilPegawai.id
  };

  const { error } = idSuntingBank
    ? await db.from('bank_soalan').update(dataSimpan).eq('id', idSuntingBank)
    : await db.from('bank_soalan').insert([dataSimpan]);

  btn.disabled = false; btn.innerText = '💾 Simpan ke Bank Soalan';
  if (error) return alert('Gagal menyimpan ke Bank Soalan: ' + error.message);
  tutupModal('modal-soalan-bank');
  await muatKolamBankInduk();
}

async function padamDariBank(id) {
  if (!confirm('Padam soalan ini daripada Kolam Bank Soalan Induk?')) return;
  await db.from('bank_soalan').delete().eq('id', id);
  muatKolamBankInduk();
}

async function janaVariasiUlanganAI(bankId) {
  const asal = kolamBankSemasa.find(x => x.id === bankId);
  if (!asal) return;
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum ditetapkan oleh CPKK.');

  try {
    const prompt = `Bina SATU (1) variasi soalan kembar setara (untuk stok kertas Ulangan) bagi subjek ${agihanAktif.kod_subjek}. Ubah situasi/ayat/susunan pilihan supaya tidak serupa bulat-bulat tetapi menguji kemahiran dan aras kesukaran yang sama.
Soalan Asal: ${JSON.stringify(asal)}
Pulangkan JSON tunggal dengan medan: teks_soalan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, jawapan_betul, skema_rubrik.`;

    const teksRes = await panggilGemini(apiKey, [{ text: prompt }], true);
    const v = JSON.parse(teksRes);
    const { error } = await db.from('bank_soalan').insert([{
      kod_subjek: asal.kod_subjek,
      topik: `${asal.topik} (Variasi Ulangan)`,
      aras_jsu: asal.aras_jsu,
      jenis_soalan: asal.jenis_soalan,
      teks_soalan: v.teks_soalan || asal.teks_soalan,
      pilihan_a: asal.jenis_soalan === 'MCQ' ? v.pilihan_a : null,
      pilihan_b: asal.jenis_soalan === 'MCQ' ? v.pilihan_b : null,
      pilihan_c: asal.jenis_soalan === 'MCQ' ? v.pilihan_c : null,
      pilihan_d: asal.jenis_soalan === 'MCQ' ? v.pilihan_d : null,
      jawapan_betul: asal.jenis_soalan === 'MCQ' ? (v.jawapan_betul || asal.jawapan_betul) : null,
      markah_soalan: asal.markah_soalan,
      skema_rubrik: asal.jenis_soalan !== 'MCQ' ? (v.skema_rubrik || asal.skema_rubrik) : null,
      kumpulan_variasi_id: asal.kumpulan_variasi_id, // Dikunci pada keluarga variasi yang sama!
      dicipta_oleh: profilPegawai.id
    }]);
    if (error) throw new Error(error.message);
    await muatKolamBankInduk();
    alert('✨ Variasi soalan Ulangan berjaya dijana & dikunci di bawah keluarga variasi yang sama!');
  } catch (e) {
    alert('Gagal menjana variasi: ' + e.message);
  }
}

function bukaModalAiNota() {
  modModalAiSemasa = 'NOTA';
  document.getElementById('tajuk-modal-ai-bank').innerText = '✨ Jana Soalan Baharu daripada Nota Kuliah / Kertas Penerangan (WIM)';
  document.getElementById('inp-ai-arahan').value = 'Bina 5 soalan MCQ (pelbagai aras JSU) dan 1 soalan tulisan pendek berserta skema jawapan';
  document.getElementById('ruang-tampal-word-bank').classList.add('hidden');
  document.getElementById('pratonton-draf-ai-bank').classList.add('hidden');
  document.getElementById('modal-ai-bank').classList.remove('hidden');
}

function bukaModalImportLama() {
  modModalAiSemasa = 'IMPORT';
  document.getElementById('tajuk-modal-ai-bank').innerText = '📤 Import Kertas Soalan Lama (PDF / Gambar / MS Word)';
  document.getElementById('inp-ai-arahan').value = 'Ekstrak semua soalan sedia ada daripada dokumen ini berserta pilihan jawapan dan skema';
  document.getElementById('ruang-tampal-word-bank').classList.remove('hidden');
  document.getElementById('pratonton-draf-ai-bank').classList.add('hidden');
  document.getElementById('modal-ai-bank').classList.remove('hidden');
}

async function prosesAiKeBankSoalan() {
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum ditetapkan oleh CPKK.');

  const files = Array.from(document.getElementById('inp-ai-fail-bank').files || []);
  const teksWord = document.getElementById('inp-word-mentah').value.trim();
  if (!files.length && !teksWord) return alert('Sila pilih fail PDF/Gambar atau tampal teks soalan.');

  const btn = document.getElementById('btn-proses-ai-bank');
  btn.disabled = true;
  btn.innerText = '⏳ Gemini AI sedang memproses...';

  try {
    const mula = parseInt(document.getElementById('inp-ai-mula').value) || 1;
    const akhir = parseInt(document.getElementById('inp-ai-akhir').value) || 3;
    const parts = files.length ? await failKePartsImej(files, mula, akhir) : [];
    const topik = document.getElementById('inp-ai-topik').value.trim() || 'Topik 1';
    const arahan = document.getElementById('inp-ai-arahan').value.trim();

    parts.push({
      text: `Subjek: ${agihanAktif.kod_subjek} (${agihanAktif.nama_subjek}). Topik: ${topik}.
Tugas: ${arahan}.
${teksWord ? 'Teks Sumber:\n' + teksWord : ''}
Pulangkan JSON Array sahaja. Setiap item MESTI ada:
- "topik": "${topik}"
- "aras_jsu": "MUDAH" | "SEDERHANA" | "SUKAR"
- "jenis_soalan": "MCQ" | "STRUKTUR_TEKS" | "LUKISAN_KANVAS" | "TULISAN_GAMBAR"
- "teks_soalan": teks soalan tanpa nombor
- "pilihan_a", "pilihan_b", "pilihan_c", "pilihan_d" (isi untuk MCQ, null jika bukan)
- "jawapan_betul": "A"|"B"|"C"|"D" (untuk MCQ)
- "markah_soalan": nombor
- "skema_rubrik": kriteria jawapan jika bukan MCQ`
    });

    const teksJson = await panggilGemini(apiKey, parts, true);
    const parsed = JSON.parse(teksJson);
    drafAiBank = Array.isArray(parsed) ? parsed : (parsed.soalan || []);
    if (!drafAiBank.length) throw new Error('Tiada soalan berjaya dihasilkan.');

    const bekas = document.getElementById('pratonton-draf-ai-bank');
    bekas.classList.remove('hidden');
    bekas.innerHTML = `
      <div class="flex justify-between items-center">
        <p class="text-xs font-extrabold text-purple-950">${drafAiBank.length} Draf Soalan Sedia Disimpan ke Bank:</p>
        <button type="button" onclick="simpanSemuaDrafAiKeBank()" class="bg-emerald-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow">
          💾 Simpan Semua ke Bank Soalan
        </button>
      </div>
      <div class="space-y-2 max-h-64 overflow-y-auto pr-1">
        ${drafAiBank.map((d, i) => {
          const tindih = cariPertindihanTertinggi(d, kolamBankSemasa);
          return `
            <div class="border rounded-xl p-2.5 text-xs ${tindih.peratus >= 68 ? 'bg-red-50 border-red-300' : 'bg-slate-50'}">
              <div class="flex justify-between font-bold">
                <span>#${i + 1} [${d.aras_jsu || 'SEDERHANA'} • ${d.jenis_soalan || 'MCQ'}]</span>
                ${tindih.peratus >= 68 ? `<span class="text-red-700">⚠️ ${tindih.peratus}% Sama dalam Bank</span>` : `<span class="text-emerald-700">✓ Unik</span>`}
              </div>
              <p class="mt-1">${d.teks_soalan}</p>
            </div>`;
        }).join('')}
      </div>`;
  } catch (e) {
    alert('Ralat AI: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '🤖 Proses dengan Gemini AI Sekarang';
  }
}

async function simpanSemuaDrafAiKeBank() {
  if (!drafAiBank.length) return;
  const baris = drafAiBank.map(d => ({
    kod_subjek: agihanAktif.kod_subjek,
    topik: d.topik || 'Topik 1',
    aras_jsu: d.aras_jsu || 'SEDERHANA',
    jenis_soalan: d.jenis_soalan || 'MCQ',
    teks_soalan: d.teks_soalan || '-',
    pilihan_a: (d.jenis_soalan || 'MCQ') === 'MCQ' ? (d.pilihan_a || '-') : null,
    pilihan_b: (d.jenis_soalan || 'MCQ') === 'MCQ' ? (d.pilihan_b || '-') : null,
    pilihan_c: (d.jenis_soalan || 'MCQ') === 'MCQ' ? (d.pilihan_c || '-') : null,
    pilihan_d: (d.jenis_soalan || 'MCQ') === 'MCQ' ? (d.pilihan_d || '-') : null,
    jawapan_betul: (d.jenis_soalan || 'MCQ') === 'MCQ' ? (d.jawapan_betul || 'A') : null,
    markah_soalan: parseFloat(d.markah_soalan) || 1,
    skema_rubrik: (d.jenis_soalan || 'MCQ') !== 'MCQ' ? (d.skema_rubrik || '') : null,
    dicipta_oleh: profilPegawai.id
  }));
  const { error } = await db.from('bank_soalan').insert(baris);
  if (error) return alert('Ralat menyimpan draf: ' + error.message);
  drafAiBank = [];
  tutupModal('modal-ai-bank');
  await muatKolamBankInduk();
}

// ============================================================================
// 8. MEJA SEMAKAN AI (TULISAN PENDEK, LAKARAN & LAPORAN OA) + VERIFIKASI PVS
// ============================================================================
function muatSenaraiUntukSemakan() {
  const tapisEl = document.getElementById('tapis-semak-elemen').value;
  let senarai = rekodKelasSemasa;
  if (tapisEl !== 'SEMUA') {
    const k = kertasMengikutElemen[tapisEl];
    senarai = k ? senarai.filter(r => r.kertas_id === k.id) : [];
  }

  const bekas = document.getElementById('senarai-rekod-semakan');
  if (!senarai.length) {
    bekas.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-8 border border-dashed rounded-xl">Tiada penghantaran calon ditemui bagi pilihan ini.</p>`;
    return;
  }

  bekas.innerHTML = senarai.map(r => {
    const st = r.status === 'SELESAI'
      ? `<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">Menunggu Semakan PS</span>`
      : (r.status === 'DISAHKAN_PP'
          ? `<span class="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">Menunggu Verifikasi PVS</span>`
          : `<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">✓ Lengkap PS &amp; PVS</span>`);

    return `
      <div class="border rounded-xl p-3.5 bg-slate-50 flex flex-wrap justify-between items-center gap-3 text-xs">
        <div>
          <p class="font-extrabold text-slate-900">${r.nama_calon} <span class="font-mono text-slate-500">(${r.no_kp})</span></p>
          <p class="text-[11px] text-slate-600">${r.kertas_penilaian?.nama_unit || ''} • Markah: <strong>${r.markah_betul}/${r.jumlah_markah} (${r.peratus}%)</strong> • ${st}</p>
        </div>
        <button type="button" onclick="bukaSkripCalon('${r.id}')" class="bg-blue-800 hover:bg-blue-900 text-white font-bold px-3.5 py-2 rounded-xl">
          🔍 Buka Skrip &amp; Semak AI
        </button>
      </div>`;
  }).join('');
}

async function bukaSkripCalon(rekodId) {
  if (!profilPegawai.url_tandatangan) {
    alert('Sila simpan Tandatangan Digital anda terlebih dahulu sebelum membuat pengesahan.');
    bukaModalTandatangan();
    return;
  }

  rekodSkripAktif = rekodKelasSemasa.find(r => r.id === rekodId);
  if (!rekodSkripAktif) return;

  const { data } = await db.from('jawapan_calon').select('*, soalan(*)').eq('rekod_id', rekodId);
  jawapanSkripAktif = data || [];

  const bolehEditPs = agihanAktif.peranan_tugas !== 'PVS' && rekodSkripAktif.status === 'SELESAI';
  const bolehSahPvs = (agihanAktif.peranan_tugas === 'PVS' || profilPegawai.jawatan === 'CPKK') && rekodSkripAktif.status === 'DISAHKAN_PP';

  const kotak = document.getElementById('kotak-skrip-individu');
  kotak.classList.remove('hidden');
  kotak.innerHTML = `
    <div class="flex flex-wrap justify-between items-center gap-2 border-b pb-3">
      <div>
        <h4 class="font-extrabold text-sm text-slate-900">${rekodSkripAktif.nama_calon} (${rekodSkripAktif.no_kp})</h4>
        <p class="text-xs text-slate-500">${rekodSkripAktif.kertas_penilaian?.nama_unit || ''}</p>
      </div>
      <button type="button" onclick="document.getElementById('kotak-skrip-individu').classList.add('hidden')" class="text-xs font-bold text-slate-500">✕ Tutup Skrip</button>
    </div>

    <div class="space-y-3">
      ${jawapanSkripAktif.map((j, i) => {
        const s = j.soalan || {};
        const jenis = s.jenis_soalan || 'MCQ';
        const mPenuh = parseFloat(s.markah_soalan) || 1;
        if (jenis === 'MCQ') {
          return `<div class="border rounded-xl p-3 text-xs ${j.adalah_betul ? 'bg-emerald-50/40' : 'bg-red-50/40'}">
            <p class="font-bold">${i + 1}. ${s.teks_soalan}</p>
            <p class="mt-1">Jawapan Pelajar: <strong>${j.jawapan_dipilih || '-'}</strong> • ${j.adalah_betul ? `✓ Betul (${mPenuh}m)` : `✗ Salah (Skema: ${s.jawapan_betul})`}</p>
          </div>`;
        }
        return `
          <div class="border-2 border-purple-200 rounded-xl p-4 space-y-2.5 text-xs bg-white">
            <div class="flex justify-between font-bold">
              <span>${i + 1}. ${s.teks_soalan}</span>
              <span class="text-purple-800">Maks: ${mPenuh}m</span>
            </div>
            <p class="bg-slate-50 border rounded p-2 text-slate-600"><strong>Skema / Rubrik Pengajar:</strong> ${s.skema_rubrik || '-'}</p>
            ${j.jawapan_imej_url ? (
              j.jawapan_imej_url.endsWith('.pdf')
                ? `<a href="${j.jawapan_imej_url}" target="_blank" class="inline-block bg-blue-50 text-blue-800 border border-blue-200 font-bold px-3 py-1.5 rounded-lg">📄 Buka Laporan PDF Pelajar ↗</a>`
                : `<img src="${j.jawapan_imej_url}" class="max-h-72 rounded-lg border p-1 bg-white object-contain">`
            ) : ''}
            ${j.jawapan_teks ? `<div class="p-3 bg-slate-50 border rounded-lg whitespace-pre-line">${j.jawapan_teks}</div>` : ''}
            <div id="hasil_ai_jaw_${j.id}" class="${j.ai_ulasan ? '' : 'hidden'} p-2.5 bg-purple-50 border border-purple-200 rounded-lg text-purple-950">
              <strong>🤖 Cadangan AI:</strong> ${j.ai_ulasan || ''} (${j.ai_cadangan_markah ?? '-'} / ${mPenuh}m)
            </div>
            <div class="grid sm:grid-cols-4 gap-2 items-end pt-2 border-t">
              <div>
                <label class="block text-[10px] font-bold text-slate-500">Markah (/${mPenuh})</label>
                <input type="number" id="m_jaw_${j.id}" value="${j.markah_diperoleh ?? 0}" min="0" max="${mPenuh}" step="0.5" ${bolehEditPs ? '' : 'disabled'} class="w-full border-2 border-emerald-400 rounded-lg px-2.5 py-1.5 font-extrabold">
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold text-slate-500">Ulasan Pemeriksa</label>
                <input type="text" id="u_jaw_${j.id}" value="${(j.ulasan_ps || '').replace(/"/g, '&quot;')}" ${bolehEditPs ? '' : 'disabled'} class="w-full border rounded-lg px-2.5 py-1.5">
              </div>
              <div>
                ${bolehEditPs ? `<button type="button" id="btn_ai_jaw_${j.id}" onclick="jalankanSemakanAiJawapan('${j.id}')" class="w-full bg-purple-700 text-white font-bold py-1.5 rounded-lg">🤖 Semak AI</button>` : ''}
              </div>
            </div>
          </div>`;
      }).join('')}
    </div>

    <div class="flex flex-wrap justify-end gap-2 pt-3 border-t">
      ${bolehEditPs ? `<button type="button" onclick="simpanPengesahanPs()" class="bg-blue-800 hover:bg-blue-900 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow">✍️ Simpan Markah &amp; Sahkan PS</button>` : ''}
      ${bolehSahPvs ? `<button type="button" onclick="simpanVerifikasiPvs()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-5 py-2.5 rounded-xl shadow">✅ Sahkan Verifikasi PVS (Lepaskan ke Portfolio Pelajar)</button>` : ''}
    </div>`;
  kotak.scrollIntoView({ behavior: 'smooth' });
}

async function jalankanSemakanAiJawapan(jawapanId) {
  const j = jawapanSkripAktif.find(x => String(x.id) === String(jawapanId));
  if (!j) return;
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum disimpan oleh CPKK.');

  const btn = document.getElementById(`btn_ai_jaw_${j.id}`);
  btn.disabled = true; btn.innerText = '⏳ AI...';

  try {
    const s = j.soalan || {};
    const mPenuh = parseFloat(s.markah_soalan) || 1;
    const parts = [];

    if (j.jawapan_imej_url) {
      const res = await fetch(j.jawapan_imej_url);
      const blob = await res.blob();
      const failObj = new File([blob], j.jawapan_imej_url.endsWith('.pdf') ? 'laporan.pdf' : 'jawapan.jpg', { type: blob.type });
      const imejParts = await failKePartsImej([failObj], 1, 4);
      parts.push(...imejParts);
    }

    parts.push({
      text: `Semak jawapan tulisan pendek / lakaran / laporan OA pelajar ini berpandukan skema pengajar.
Soalan/Tugasan: ${s.teks_soalan}
Markah Penuh: ${mPenuh}
Skema/Rubrik Pengajar: ${s.skema_rubrik || 'Nilai ketepatan isi dan kekemasan.'}
Teks Jawapan Pelajar: ${j.jawapan_teks || '-'}
Pulangkan JSON sahaja: {"transkripsi": "ringkasan isi/lakaran pelajar", "cadangan_markah": nombor, "ulasan": "ulasan ringkas Bahasa Melayu"}`
    });

    const resTeks = await panggilGemini(apiKey, parts, true);
    const h = JSON.parse(resTeks);
    const markahCadang = Math.min(mPenuh, Math.max(0, parseFloat(h.cadangan_markah) || 0));

    j.ai_transkripsi = h.transkripsi || '';
    j.ai_cadangan_markah = markahCadang;
    j.ai_ulasan = h.ulasan || '';

    document.getElementById(`m_jaw_${j.id}`).value = markahCadang;
    document.getElementById(`u_jaw_${j.id}`).value = j.ai_ulasan;
    const elH = document.getElementById(`hasil_ai_jaw_${j.id}`);
    elH.classList.remove('hidden');
    elH.innerHTML = `<strong>🤖 Analisis AI:</strong> ${j.ai_transkripsi ? j.ai_transkripsi + ' — ' : ''}${j.ai_ulasan} (<strong>${markahCadang}/${mPenuh}m</strong>)`;
  } catch (e) {
    alert('Ralat Semakan AI: ' + e.message);
  } finally {
    btn.disabled = false; btn.innerText = '🤖 Semak AI';
  }
}

async function simpanPengesahanPs() {
  let dapat = 0, penuh = 0;
  for (const j of jawapanSkripAktif) {
    const s = j.soalan || {};
    const mP = parseFloat(s.markah_soalan) || 1;
    penuh += mP;
    if ((s.jenis_soalan || 'MCQ') === 'MCQ') {
      dapat += j.adalah_betul ? mP : 0;
    } else {
      const m = Math.min(mP, Math.max(0, parseFloat(document.getElementById(`m_jaw_${j.id}`).value) || 0));
      const u = document.getElementById(`u_jaw_${j.id}`).value.trim() || null;
      dapat += m;
      await db.from('jawapan_calon').update({
        markah_diperoleh: m, adalah_betul: m >= mP * 0.5, ulasan_ps: u,
        ai_transkripsi: j.ai_transkripsi || null, ai_cadangan_markah: j.ai_cadangan_markah ?? null, ai_ulasan: j.ai_ulasan || null, telah_disemak_ps: true
      }).eq('id', j.id);
    }
  }
  const peratus = penuh > 0 ? ((dapat / penuh) * 100).toFixed(2) : '0.00';
  const lulus = parseFloat(peratus) >= (rekodSkripAktif.kertas_penilaian?.markah_lulus_peratus || 50);

  const { error } = await db.from('rekod_calon').update({
    markah_betul: Math.round(dapat), jumlah_markah: Math.round(penuh), peratus,
    keputusan: lulus ? 'LULUS' : 'GAGAL', perlu_semakan_manual: false,
    pp_id: profilPegawai.id, ulasan_pp: lulus ? 'DISEMAK & LULUS' : 'ULANG NILAI',
    tarikh_sahkan_pp: new Date().toISOString(), status: 'DISAHKAN_PP'
  }).eq('id', rekodSkripAktif.id);

  if (error) return alert('Ralat pengesahan PS: ' + error.message);
  document.getElementById('kotak-skrip-individu').classList.add('hidden');
  await muatDataPenuhRuangSubjek();
  muatSenaraiUntukSemakan();
}

async function simpanVerifikasiPvs() {
  const { error } = await db.from('rekod_calon').update({
    ppd_id: profilPegawai.id, tarikh_sahkan_ppd: new Date().toISOString(), status: 'DISAHKAN_PPD'
  }).eq('id', rekodSkripAktif.id);

  if (error) return alert('Ralat verifikasi PVS: ' + error.message);
  document.getElementById('kotak-skrip-individu').classList.add('hidden');
  await muatDataPenuhRuangSubjek();
  muatSenaraiUntukSemakan();
  alert('✓ Verifikasi PVS selesai! Kertas telah dilepaskan ke Peti Kertas Disahkan dalam akaun pelajar.');
}

// ============================================================================
// 9. PANEL PENTADBIR CPKK: TAKWIM 20 MINGGU, CUTI & AGIHAN JADUAL AI
// ============================================================================
async function muatPanelCpkk() {
  const [{ data: peg }, { data: agih }] = await Promise.all([
    db.from('pegawai').select('*').eq('aktif', true).order('nama_penuh'),
    db.from('agihan_pengajar').select('*, pegawai(nama_penuh, emel)').order('semester').order('kod_kursus')
  ]);
  semuaPegawai = peg || [];

  document.getElementById('cpkk-label-sesi').value = takwimSemasa?.label_sesi || 'SESI SEMASA (20 MINGGU)';
  document.getElementById('cpkk-tarikh-mula').value = takwimSemasa?.tarikh_mula || new Date().toISOString().slice(0, 10);
  lukisPilCuti();

  document.getElementById('agih-pegawai').innerHTML = semuaPegawai.map(p => `<option value="${p.id}">${p.nama_penuh} (${p.jawatan})</option>`).join('');
  document.getElementById('agih-subjek-dropdown').innerHTML = semuaSubjekUmum.map(s => `<option value="${s.kod_subjek}">${s.kod_subjek} — ${s.nama_subjek}</option>`).join('');

  const kelasUnik = [...new Set(semuaPelajarAkaun.map(p => p.kod_kursus).filter(Boolean))].sort();
  document.getElementById('datalist-kelas-aktif').innerHTML = kelasUnik.map(k => `<option value="${k}">`).join('');

  const sediaKunci = await ambilKunciGemini();
  if (sediaKunci) {
    document.getElementById('cpkk-input-gemini').value = sediaKunci;
    document.getElementById('status-kunci-cpkk').innerText = `✓ Kunci AI aktif tersimpan (...${sediaKunci.slice(-4)})`;
  } else {
    document.getElementById('status-kunci-cpkk').innerText = '⚠️ Belum ada kunci AI disimpan.';
  }
  kemaskiniKunciHariSemester();
  lukisJadualAgihanCpkk(agih || []);
}

function lukisPilCuti() {
  const cuti = takwimSemasa?.senarai_cuti || [];
  const bekas = document.getElementById('senarai-pil-cuti');
  bekas.innerHTML = cuti.length
    ? cuti.map((c, idx) => `
        <span class="inline-flex items-center gap-1.5 bg-white border border-amber-300 text-amber-900 text-[11px] font-bold px-2.5 py-1 rounded-full">
          🏖️ ${c.tarikh}: ${c.nama}
          <button type="button" onclick="buangCuti(${idx})" class="text-red-600 font-extrabold">&times;</button>
        </span>`).join('')
    : `<span class="text-xs text-slate-400 italic">Tiada tarikh cuti umum dimasukkan lagi.</span>`;
}

async function tambahCutiManual() {
  const t = document.getElementById('input-tarikh-cuti').value;
  const n = document.getElementById('input-nama-cuti').value.trim() || 'Cuti Umum';
  if (!t) return alert('Pilih tarikh cuti terlebih dahulu.');
  takwimSemasa.senarai_cuti = [...(takwimSemasa.senarai_cuti || []), { tarikh: t, nama: n }];
  document.getElementById('input-nama-cuti').value = '';
  lukisPilCuti();
  await simpanTakwimSemester(false);
}

async function buangCuti(idx) {
  takwimSemasa.senarai_cuti.splice(idx, 1);
  lukisPilCuti();
  await simpanTakwimSemester(false);
}

async function simpanTakwimSemester(paparNotis = true) {
  const label = document.getElementById('cpkk-label-sesi').value.trim().toUpperCase() || 'SESI SEMASA (20 MINGGU)';
  const mula = document.getElementById('cpkk-tarikh-mula').value;
  if (!mula) return alert('Sila tetapkan Tarikh Isnin Minggu 1.');

  const { error } = await db.from('takwim_semester').upsert([{
    nama_sesi: 'SESI SEMASA', label_sesi: label, tarikh_mula: mula, jumlah_minggu: 20,
    senarai_cuti: takwimSemasa?.senarai_cuti || [], aktif: true, updated_at: new Date().toISOString()
  }], { onConflict: 'nama_sesi' });

  if (error) return alert('Gagal menyimpan takwim: ' + error.message);
  takwimSemasa.label_sesi = label;
  takwimSemasa.tarikh_mula = mula;
  kemaskiniHeaderMingguTakwim();
  if (paparNotis) alert('✓ Takwim 20 Minggu & Kalendar Cuti berjaya dikemas kini!');
}

async function ekstrakCutiKalendarAI(ev) {
  const fail = ev.target.files?.[0];
  if (!fail) return;
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Sila simpan Kunci Gemini AI dahulu.');

  try {
    const parts = await failKePartsImej([fail], 1, 3);
    parts.push({ text: 'Ekstrak semua tarikh cuti umum / cuti semester daripada kalendar ini kepada JSON Array: [{"tarikh": "YYYY-MM-DD", "nama": "Nama Cuti"}]' });
    const res = await panggilGemini(apiKey, parts, true);
    const senarai = JSON.parse(res);
    if (Array.isArray(senarai) && senarai.length) {
      takwimSemasa.senarai_cuti = [...(takwimSemasa.senarai_cuti || []), ...senarai];
      lukisPilCuti();
      await simpanTakwimSemester(false);
      alert(`✓ ${senarai.length} tarikh cuti berjaya diekstrak oleh AI!`);
    }
  } catch (e) {
    alert('Ralat ekstrak kalendar AI: ' + e.message);
  }
}

function kemaskiniKunciHariSemester() {
  const sem = parseInt(document.getElementById('agih-semester').value) || 1;
  const selHari = document.getElementById('agih-hari');
  const petaTetap = { 1: 'ISNIN', 2: 'SELASA', 3: 'RABU', 4: 'KHAMIS' };
  if (petaTetap[sem]) {
    selHari.value = petaTetap[sem];
    selHari.disabled = true;
    selHari.classList.add('bg-slate-100');
  } else {
    selHari.disabled = false;
    selHari.classList.remove('bg-slate-100');
  }
}

function kemaskiniPilihanSubjekAgihan() {
  const kat = document.getElementById('agih-kategori').value;
  document.getElementById('bekas-agih-subjek-umum').classList.toggle('hidden', kat !== 'UMUM_KBS');
  document.getElementById('bekas-agih-subjek-teknikal').classList.toggle('hidden', kat === 'UMUM_KBS');
  document.getElementById('agih-peranan').value = kat === 'UMUM_KBS' ? 'PS' : 'PP';
}

async function tambahAgihanPengajar() {
  const pegId = document.getElementById('agih-pegawai').value;
  const sem = parseInt(document.getElementById('agih-semester').value) || 1;
  const kursus = document.getElementById('agih-kursus').value.trim().toUpperCase();
  const kat = document.getElementById('agih-kategori').value;
  const peranan = document.getElementById('agih-peranan').value;
  const hari = document.getElementById('agih-hari').value;
  const masa = document.getElementById('agih-masa').value.trim();

  if (!pegId || !kursus) return alert('Sila pilih Nama Pengajar dan masukkan Kelas/Kod Kursus (cth: SAJ03).');

  let kodSub = '', namaSub = '';
  if (kat === 'UMUM_KBS') {
    kodSub = document.getElementById('agih-subjek-dropdown').value;
    namaSub = semuaSubjekUmum.find(s => s.kod_subjek === kodSub)?.nama_subjek || kodSub;
  } else {
    const mentah = document.getElementById('agih-subjek-manual').value.trim().toUpperCase();
    if (!mentah) return alert('Masukkan Kod & Nama CU Teknikal.');
    kodSub = mentah.split(' ')[0];
    namaSub = mentah;
  }

  const cadangan = kat === 'UMUM_KBS' ? janaCadanganTarikh6Elemen(hari, kodSub) : {};

  const { error } = await db.from('agihan_pengajar').upsert([{
    pegawai_id: pegId, nama_sesi: 'SESI SEMASA', semester: sem, kod_kursus: kursus,
    kategori: kat, kod_subjek: kodSub, nama_subjek: namaSub, peranan_tugas: peranan,
    hari_kuliah: hari, masa_kuliah: masa, tarikh_cadangan_json: cadangan, aktif: true
  }], { onConflict: 'pegawai_id,nama_sesi,semester,kod_kursus,kod_subjek,peranan_tugas' });

  if (error) return alert('Gagal menyimpan agihan: ' + error.message);
  await muatPanelCpkk();
}

function lukisJadualAgihanCpkk(senarai) {
  const tbody = document.getElementById('tbody-senarai-agihan');
  if (!senarai.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada agihan tugas pengajar direkodkan.</td></tr>`;
    return;
  }
  tbody.innerHTML = senarai.map(a => {
    const warna = a.peranan_tugas === 'PS' ? 'bg-blue-100 text-blue-800' : (a.peranan_tugas === 'PVS' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700');
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-2.5 px-3 font-bold">${a.pegawai?.nama_penuh || '-'}</td>
        <td class="py-2.5 px-3"><strong>${a.kod_subjek}</strong> — ${a.nama_subjek}</td>
        <td class="py-2.5 px-3 font-bold">${a.kod_kursus} (Sem ${a.semester})</td>
        <td class="py-2.5 px-3">${a.hari_kuliah} • ${a.masa_kuliah || '-'}</td>
        <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded font-extrabold text-[10px] ${warna}">${a.peranan_tugas}</span></td>
        <td class="py-2.5 px-3 text-right">
          <button type="button" onclick="padamAgihan('${a.id}')" class="text-red-600 hover:underline font-bold">Padam</button>
        </td>
      </tr>`;
  }).join('');
}

async function padamAgihan(id) {
  if (!confirm('Padam rekod agihan tugas ini?')) return;
  await db.from('agihan_pengajar').delete().eq('id', id);
  muatPanelCpkk();
}

async function autoPadanJadualSemesterAI(ev) {
  const fail = ev.target.files?.[0];
  if (!fail) return;
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum disimpan.');

  const lbl = document.getElementById('lbl-ai-jadual');
  lbl.classList.add('opacity-60');
  try {
    const parts = await failKePartsImej([fail], 1, 4);
    const rujukanPeg = semuaPegawai.map(p => `${p.id}:${p.nama_penuh}`).join(', ');
    const rujukanSub = semuaSubjekUmum.map(s => `${s.kod_subjek}:${s.nama_subjek}`).join(', ');

    parts.push({
      text: `Padankan jadual waktu semester ini kepada agihan tugas pengajar IKTBN Chembong.
Senarai Pegawai: ${rujukanPeg}
Senarai Subjek Umum: ${rujukanSub}
Peraturan Hari Subjek Umum: Sem 1=ISNIN, Sem 2=SELASA, Sem 3=RABU, Sem 4=KHAMIS, Sem 5/6=ikut jadual (ISNIN-JUMAAT).
Pulangkan JSON Array: [{"pegawai_id": "uuid_paling_hampir", "nama_dikesan": "nama", "semester": 1, "kod_kursus": "SAJ03", "kod_subjek": "UIT 1111", "nama_subjek": "TEKNOLOGI MAKLUMAT 1", "peranan_tugas": "PS", "hari_kuliah": "ISNIN", "masa_kuliah": "08:00 - 10:00"}]`
    });

    const teks = await panggilGemini(apiKey, parts, true);
    drafAgihanAi = JSON.parse(teks);
    const kotak = document.getElementById('kotak-draf-agihan-ai');
    kotak.classList.remove('hidden');
    kotak.innerHTML = `
      <div class="flex justify-between items-center">
        <p class="text-xs font-extrabold text-purple-950">✨ ${drafAgihanAi.length} Padanan Agihan Dikesan oleh AI:</p>
        <button type="button" onclick="sahkanSemuaDrafAgihanAi()" class="bg-emerald-600 text-white text-xs font-extrabold px-4 py-1.5 rounded-lg">✓ Sahkan &amp; Simpan Semua</button>
      </div>
      <div class="text-xs space-y-1">
        ${drafAgihanAi.map(d => `<div class="bg-white border rounded p-2">${d.nama_dikesan} → <strong>${d.kod_subjek}</strong> • Kelas <strong>${d.kod_kursus}</strong> (Sem ${d.semester} • ${d.hari_kuliah})</div>`).join('')}
      </div>`;
  } catch (e) {
    alert('Ralat membaca jadual dengan AI: ' + e.message);
  } finally {
    lbl.classList.remove('opacity-60');
  }
}

async function sahkanSemuaDrafAgihanAi() {
  for (const d of drafAgihanAi) {
    if (!d.pegawai_id || !semuaPegawai.some(p => p.id === d.pegawai_id)) continue;
    await db.from('agihan_pengajar').upsert([{
      pegawai_id: d.pegawai_id, nama_sesi: 'SESI SEMASA', semester: parseInt(d.semester) || 1,
      kod_kursus: (d.kod_kursus || 'KELAS').toUpperCase(), kategori: 'UMUM_KBS',
      kod_subjek: d.kod_subjek, nama_subjek: d.nama_subjek || d.kod_subjek,
      peranan_tugas: d.peranan_tugas || 'PS', hari_kuliah: d.hari_kuliah || 'ISNIN',
      masa_kuliah: d.masa_kuliah || '08:00 - 10:00',
      tarikh_cadangan_json: janaCadanganTarikh6Elemen(d.hari_kuliah || 'ISNIN', d.kod_subjek), aktif: true
    }], { onConflict: 'pegawai_id,nama_sesi,semester,kod_kursus,kod_subjek,peranan_tugas' });
  }
  document.getElementById('kotak-draf-agihan-ai').classList.add('hidden');
  await muatPanelCpkk();
}

// ============================================================================
// 10. PEMBANTU GEMINI API, PEMBACA PDF.JS & TANDATANGAN DIGITAL
// ============================================================================
async function ambilKunciGemini() {
  const { data } = await db.from('tetapan_ai').select('nilai').eq('kunci', 'gemini_api_key').maybeSingle();
  return data?.nilai?.trim() || '';
}

async function panggilGemini(apiKey, parts, jsonMode = false) {
  const modelList = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  let ralat = '';
  for (const m of modelList) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: jsonMode ? { responseMimeType: 'application/json', temperature: 0.15 } : { temperature: 0.2 }
      })
    });
    const d = await res.json();
    if (res.ok && d.candidates?.[0]?.content?.parts?.[0]?.text) return d.candidates[0].content.parts[0].text;
    ralat = d.error?.message || `HTTP ${res.status}`;
  }
  throw new Error(ralat);
}

async function failKePartsImej(files, halMula = 1, halAkhir = 3) {
  const parts = [];
  for (const f of files) {
    if (f.type === 'application/pdf' || f.name?.toLowerCase().endsWith('.pdf')) {
      if (!window.pdfjsLib) {
        await new Promise((res, rej) => {
          const s = document.createElement('script');
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
          s.onload = res; s.onerror = rej; document.head.appendChild(s);
        });
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      const m = Math.max(1, halMula);
      const a = Math.min(pdf.numPages, Math.min(halAkhir, m + 4));
      for (let p = m; p <= a; p++) {
        const pg = await pdf.getPage(p);
        const vp = pg.getViewport({ scale: 1.5 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] } });
      }
    } else {
      const bmp = await createImageBitmap(f);
      const sk = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sk); c.height = Math.round(bmp.height * sk);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] } });
    }
  }
  return parts;
}

function bukaModalTandatangan() {
  if (profilPegawai?.url_tandatangan) {
    document.getElementById('imej-tt-sedia').src = profilPegawai.url_tandatangan;
    document.getElementById('pratonton-tt-sedia').classList.remove('hidden');
  }
  document.getElementById('modal-tandatangan-pengajar').classList.remove('hidden');
}

function sediaKanvasTandatangan() {
  const c = document.getElementById('kanvas-tt-pengajar');
  if (!c) return;
  const ctx = c.getContext('2d');
  let lukis = false;
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    const y = (e.touches ? e.touches[0].clientY : e.clientY) - r.top;
    return { x: x * (c.width / r.width), y: y * (c.height / r.height) };
  };
  const mula = (e) => { e.preventDefault(); lukis = true; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a'; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const gerak = (e) => { if (!lukis) return; e.preventDefault(); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const tamat = () => { lukis = false; };
  c.addEventListener('mousedown', mula); c.addEventListener('mousemove', gerak); window.addEventListener('mouseup', tamat);
  c.addEventListener('touchstart', mula, { passive: false }); c.addEventListener('touchmove', gerak, { passive: false }); window.addEventListener('touchend', tamat);
}

function bersihKanvasTt() {
  const c = document.getElementById('kanvas-tt-pengajar');
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
}

async function simpanTandatanganPengajar() {
  const c = document.getElementById('kanvas-tt-pengajar');
  const dataUrl = c.toDataURL('image/png');
  const { error } = await db.from('pegawai').update({ url_tandatangan: dataUrl }).eq('id', profilPegawai.id);
  if (error) return alert('Gagal menyimpan tandatangan: ' + error.message);
  profilPegawai.url_tandatangan = dataUrl;
  tutupModal('modal-tandatangan-pengajar');
  alert('✓ Tandatangan digital anda berjaya disimpan!');
}

async function muatNaikRajahBank(fail) {
  const bmp = await createImageBitmap(fail);
  const sk = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * sk);
  c.height = Math.round(bmp.height * sk);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.78));
  const laluan = `rajah_soalan/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await db.storage.from('evidens-sas').upload(laluan, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error(error.message);
  return db.storage.from('evidens-sas').getPublicUrl(laluan).data.publicUrl;
}

async function simpanKunciGeminiCpkk() {
  const k = document.getElementById('cpkk-input-gemini').value.trim();
  if (!k) return alert('Sila tampal kunci Gemini API.');
  const { error } = await db.from('tetapan_ai').upsert([{ kunci: 'gemini_api_key', nilai: k, updated_at: new Date().toISOString() }], { onConflict: 'kunci' });
  if (error) return alert('Gagal menyimpan kunci AI: ' + error.message);
  document.getElementById('status-kunci-cpkk').innerText = `✓ Kunci AI aktif tersimpan (...${k.slice(-4)})`;
  alert('✓ Kunci Gemini AI berjaya disimpan!');
}

mulakanStudioPengajar();
