// ============================================================================
// ENJIN PORTAL PENGAJAR V2 (ALIRAN 6-LANGKAH PENDAFTARAN KENDIRI & CPKK)
// 1. Google Sign-In -> 2. Kemaskini Profil -> 3. Pilih Sem/Subjek/Kumpulan
// 4. CPKK Sahkan -> 5. Masukkan Soalan/Set -> 6. Mulakan Sesi Penilaian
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

const PETA_INDEKS_HARI = { 'ISNIN': 0, 'SELASA': 1, 'RABU': 2, 'KHAMIS': 3, 'JUMAAT': 4 };

let emelPengguna = '';
let profilPegawai = null;
let adaGoresanTtBaru = false;
let takwimSemasa = null;
let semuaSubjekMaster = [];
let semuaKumpulanMaster = [];
let semuaPelajarAkaun = [];
let senaraiTugasanSaya = [];
let semuaAgihanGlobal = [];
let agihanAktif = null;
let kertasMengikutElemen = {};
let kiraanSoalanKertas = {};
let kodElemenModalSesi = null;
let kolamBankSemasa = [];
let soalanBakulSemasa = [];
let tapisBankSemasa = 'SEMUA';
let idSuntingBank = null;
let drafAiBank = [];
let rekodKelasSemasa = [];
let itemPortfolioKelas = [];
let jawapanSkripAktif = [];
let rekodSkripAktif = null;

function bersihkanKp(kp) { return String(kp || '').replace(/[^0-9]/g, ''); }
function tutupModal(id) { document.getElementById(id)?.classList.add('hidden'); }

// ============================================================================
// LANGKAH 1: GOOGLE SIGN-IN & PENYEMAKAN STATUS PENGAJAR
// ============================================================================
async function logMasukGoogle() {
  await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.href } });
}

async function logKeluar() {
  await db.auth.signOut();
  window.location.reload();
}

async function mulakanPortalPengajar() {
  sediaKanvasTandatangan();
  const { data: { session } } = await db.auth.getSession();
  if (!session?.user?.email) return;

  emelPengguna = session.user.email.toLowerCase();

  // Panggil RPC selamat untuk semak sama ada pelajar, pengajar baharu, atau pengajar sedia ada
  const { data: statusData, error: rpcErr } = await db.rpc('dapatkan_status_pengajar');
  if (rpcErr) {
    document.getElementById('mesej-auth').innerHTML = `<span class="text-red-600 font-bold">Sila jalankan Skrip SQL Fasa 3 (V2) di Supabase terlebih dahulu:</span><br>${rpcErr.message}`;
    return;
  }

  if (statusData?.adalah_pelajar) {
    document.getElementById('mesej-auth').innerHTML = `<span class="text-red-600 font-bold">Akses Disekat:</span> Akaun <strong>${emelPengguna}</strong> berdaftar sebagai Pelajar. Sila gunakan <a href="index.html" class="underline text-blue-700 font-bold">Portal Pelajar</a>.`;
    document.getElementById('btn-login-google').classList.add('hidden');
    return;
  }

  profilPegawai = statusData?.profil || null;

  document.getElementById('skrin-auth').classList.add('hidden');
  document.getElementById('nav-utama').classList.remove('hidden');
  document.getElementById('kotak-profil-kanan').classList.remove('hidden');
  document.getElementById('bar-aliran-6langkah').classList.remove('hidden');

  kemaskiniHeaderProfil();
  await muatDataAsasGlobal();
  await muatTugasanSaya();

  if (profilPegawai?.jawatan === 'CPKK' && profilPegawai?.aktif) {
    document.getElementById('tab-utama-cpkk').classList.remove('hidden');
    await segarkanKiraanMenungguCpkk();
  }

  // Jika pengajar baharu atau profil/tandatangan belum lengkap -> buka Langkah 2 terus
  const profilLengkap = Boolean(profilPegawai?.nama_penuh && profilPegawai?.no_kp && profilPegawai?.jabatan && profilPegawai?.url_tandatangan);
  if (!profilLengkap) {
    tukarTabUtama('profil');
  } else {
    tukarTabUtama('tugasan');
  }
}

function kemaskiniHeaderProfil() {
  document.getElementById('nama-pegawai-header').innerText = profilPegawai?.nama_penuh || emelPengguna;
  const st = profilPegawai?.aktif ? `${profilPegawai.jawatan} • DISAHKAN` : 'MENUNGGU PENGESAHAN CPKK';
  document.getElementById('peranan-pegawai-header').innerText = st;
}

function kemaskiniBarAliran6Langkah() {
  const l2 = Boolean(profilPegawai?.nama_penuh && profilPegawai?.no_kp && profilPegawai?.url_tandatangan);
  const l3 = senaraiTugasanSaya.length > 0;
  const l4 = senaraiTugasanSaya.some(a => a.status_pengesahan === 'DISAHKAN' && a.aktif);
  const l5 = Object.values(kiraanSoalanKertas).some(n => n > 0) || kolamBankSemasa.length > 0;
  const l6 = Object.values(kertasMengikutElemen).some(k => k?.aktif);

  const langkah = [
    { no: 1, teks: 'Google Sign-In', siap: true },
    { no: 2, teks: 'Kemaskini Profil', siap: l2 },
    { no: 3, teks: 'Pilih Subjek & Kelas', siap: l3 },
    { no: 4, teks: 'Pengesahan CPKK', siap: l4 },
    { no: 5, teks: 'Masukkan Soalan/Set', siap: l5 },
    { no: 6, teks: 'Mulakan Sesi', siap: l6 }
  ];

  document.getElementById('isi-aliran-6langkah').innerHTML = langkah.map(l => `
    <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border ${l.siap ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-slate-50 border-slate-200 text-slate-500'}">
      <span class="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold ${l.siap ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}">
        ${l.siap ? '✓' : l.no}
      </span>
      <span class="truncate">${l.teks}</span>
    </div>
  `).join('');
}

async function muatDataAsasGlobal() {
  const [{ data: takwim }, { data: sub }, { data: kump }, { data: pel }] = await Promise.all([
    db.from('takwim_semester').select('*').eq('nama_sesi', 'SESI SEMASA').maybeSingle(),
    db.from('subjek_umum').select('*').eq('aktif', true).order('semester').order('kod_subjek'),
    db.from('kumpulan_kelas').select('*').eq('aktif', true).order('semester').order('kod_kursus'),
    db.from('akaun_pelajar').select('*').order('nama_penuh')
  ]);

  takwimSemasa = takwim || { nama_sesi: 'SESI SEMASA', label_sesi: 'SESI LATIHAN SEMASA (20 MINGGU)', tarikh_mula: new Date().toISOString().slice(0, 10), jumlah_minggu: 20, senarai_cuti: [] };
  semuaSubjekMaster = sub || [];
  semuaKumpulanMaster = kump || [];
  semuaPelajarAkaun = pel || [];

  // Cuba gabung jadual pelajar_aktif jika berada dalam projek yang sama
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
            sesi_batch: (pa.sesi_batch || pa.batch || '').toUpperCase(),
            semester: String(pa.semester || 1),
            elektif_agama: 'ISLAM'
          });
        }
      });
    }
  } catch (e) {}

  kemaskiniHeaderMingguTakwim();
  kemaskiniBorangMohonSubjek();
}

function kiraMingguSemasa() {
  if (!takwimSemasa?.tarikh_mula) return 1;
  const mula = new Date(takwimSemasa.tarikh_mula + 'T00:00:00');
  const m = Math.floor((Date.now() - mula.getTime()) / (7 * 86400000)) + 1;
  return Math.min(Math.max(m, 1), takwimSemasa.jumlah_minggu || 20);
}

function kemaskiniHeaderMingguTakwim() {
  const el = document.getElementById('info-sesi-semasa');
  if (el) el.innerText = `📅 ${takwimSemasa?.label_sesi || 'SESI SEMASA'} • MINGGU ${kiraMingguSemasa()} / ${takwimSemasa?.jumlah_minggu || 20}`;
}

function tukarTabUtama(tab) {
  document.getElementById('panel-utama-tugasan').classList.toggle('hidden', tab !== 'tugasan');
  document.getElementById('panel-utama-profil').classList.toggle('hidden', tab !== 'profil');
  document.getElementById('panel-utama-cpkk').classList.toggle('hidden', tab !== 'cpkk');
  document.getElementById('panel-ruang-subjek').classList.add('hidden');

  ['tugasan', 'profil', 'cpkk'].forEach(t => {
    const b = document.getElementById(`tab-utama-${t}`);
    if (!b || b.classList.contains('hidden')) return;
    b.className = t === tab
      ? 'bg-blue-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5'
      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5';
  });

  if (tab === 'profil') isiBorangProfil();
  if (tab === 'tugasan') { kemaskiniBorangMohonSubjek(); muatTugasanSaya(); }
  if (tab === 'cpkk') muatPanelCpkk();
  kemaskiniBarAliran6Langkah();
}

// ============================================================================
// LANGKAH 2: KEMASKINI PROFIL & TANDATANGAN DIGITAL PENGAJAR
// ============================================================================
function isiBorangProfil() {
  document.getElementById('prof-emel').value = emelPengguna;
  document.getElementById('prof-nama').value = profilPegawai?.nama_penuh || '';
  document.getElementById('prof-nokp').value = profilPegawai?.no_kp || '';
  document.getElementById('prof-notel').value = profilPegawai?.no_tel || '';
  document.getElementById('prof-jabatan').value = profilPegawai?.jabatan || '';

  const selJaw = document.getElementById('prof-jawatan-asas');
  if (profilPegawai?.jawatan === 'CPKK') {
    selJaw.innerHTML = `<option value="CPKK">CPKK — Pentadbir Akademik &amp; Penilaian</option>`;
    selJaw.disabled = true;
  } else if (profilPegawai?.jawatan) {
    selJaw.value = profilPegawai.jawatan;
  }

  const lencana = document.getElementById('lencana-status-akaun');
  if (profilPegawai?.aktif) {
    lencana.innerText = '✓ Akaun Disahkan CPKK';
    lencana.className = 'text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800';
  } else {
    lencana.innerText = '⏳ Menunggu Pengesahan CPKK';
    lencana.className = 'text-xs font-extrabold px-3 py-1 rounded-full bg-amber-100 text-amber-800';
  }

  if (profilPegawai?.url_tandatangan) {
    document.getElementById('imej-tt-sedia').src = profilPegawai.url_tandatangan;
    document.getElementById('pratonton-tt-sedia').classList.remove('hidden');
  } else {
    document.getElementById('pratonton-tt-sedia').classList.add('hidden');
  }
  bersihKanvasTt();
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
  const mula = (e) => { e.preventDefault(); lukis = true; adaGoresanTtBaru = true; ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f172a'; const p = pos(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); };
  const gerak = (e) => { if (!lukis) return; e.preventDefault(); const p = pos(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const tamat = () => { lukis = false; };
  c.addEventListener('mousedown', mula); c.addEventListener('mousemove', gerak); window.addEventListener('mouseup', tamat);
  c.addEventListener('touchstart', mula, { passive: false }); c.addEventListener('touchmove', gerak, { passive: false }); window.addEventListener('touchend', tamat);
}

function bersihKanvasTt() {
  const c = document.getElementById('kanvas-tt-pengajar');
  if (!c) return;
  c.getContext('2d').clearRect(0, 0, c.width, c.height);
  adaGoresanTtBaru = false;
}

async function simpanProfilPengajar() {
  const nama = document.getElementById('prof-nama').value.trim().toUpperCase();
  const nokp = bersihkanKp(document.getElementById('prof-nokp').value);
  const notel = document.getElementById('prof-notel').value.trim();
  const jabatan = document.getElementById('prof-jabatan').value.trim().toUpperCase();
  const jawatan = document.getElementById('prof-jawatan-asas').value;

  if (!nama || nokp.length < 6 || !notel || !jabatan) {
    return alert('Sila lengkapkan Nama Penuh, No. Kad Pengenalan, No. Telefon dan Jabatan/Unit.');
  }

  let urlTt = profilPegawai?.url_tandatangan || null;
  if (adaGoresanTtBaru) {
    urlTt = document.getElementById('kanvas-tt-pengajar').toDataURL('image/png');
  }
  if (!urlTt) {
    return alert('Sila lukiskan Tandatangan Digital anda di dalam kotak yang disediakan.');
  }

  const btn = document.getElementById('btn-simpan-profil');
  btn.disabled = true; btn.innerText = 'Menyimpan profil...';

  const { data, error } = await db.rpc('simpan_profil_pengajar_sendiri', {
    p_nama: nama, p_no_kp: nokp, p_no_tel: notel, p_jabatan: jabatan, p_jawatan_asas: jawatan, p_url_tt: urlTt
  });

  btn.disabled = false; btn.innerText = '💾 Simpan Profil & Teruskan ke Pilihan Subjek →';

  if (error) return alert('Gagal menyimpan profil: ' + error.message);
  profilPegawai = data;
  kemaskiniHeaderProfil();
  alert('✓ Profil & Tandatangan berjaya disimpan! Sila pilih Semester, Subjek dan Kumpulan Pelajar anda (Langkah 3).');
  tukarTabUtama('tugasan');
}

// ============================================================================
// LANGKAH 3: PILIH SEM, SUBJEK DARI SENARAI & PILIH KUMPULAN PELAJAR
// ============================================================================
function janaCadanganTarikh6Elemen(hariKuliah = 'ISNIN', kodSubjek = '') {
  const tarikhMulaStr = takwimSemasa?.tarikh_mula || new Date().toISOString().slice(0, 10);
  const mula = new Date(tarikhMulaStr + 'T00:00:00');
  const hariAsal = mula.getDay();
  const anjakKeIsnin = hariAsal === 0 ? 1 : (hariAsal === 6 ? 2 : 1 - hariAsal);
  mula.setDate(mula.getDate() + anjakKeIsnin);

  const indeksHari = PETA_INDEKS_HARI[hariKuliah.toUpperCase()] ?? 0;
  const setCuti = new Set((takwimSemasa?.senarai_cuti || []).map(c => c.tarikh));
  const giliranSubjek = (kodSubjek.charCodeAt(2) || 0) % 2;

  const hasil = {};
  DEFINISI_ELEMEN.forEach(el => {
    let mingguSasaran = el.mingguAsas;
    if ((el.kod === 'UJIAN_1' || el.kod === 'KUIZ_1') && giliranSubjek === 1) mingguSasaran = Math.max(3, mingguSasaran - 1);
    const t = new Date(mula);
    t.setDate(mula.getDate() + ((mingguSasaran - 1) * 7) + indeksHari);
    for (let c = 0; c < 5; c++) {
      const iso = t.toISOString().slice(0, 10);
      const hr = t.getDay();
      if (hr !== 0 && hr !== 6 && !setCuti.has(iso)) { hasil[el.kod] = iso; break; }
      t.setDate(t.getDate() + 7);
    }
    if (!hasil[el.kod]) hasil[el.kod] = t.toISOString().slice(0, 10);
  });
  return hasil;
}

function kemaskiniBorangMohonSubjek() {
  const sem = parseInt(document.getElementById('mohon-semester')?.value) || 1;
  const peranan = document.getElementById('mohon-peranan')?.value || 'PS';
  const selHari = document.getElementById('mohon-hari');
  const selSub = document.getElementById('mohon-subjek');
  const selKump = document.getElementById('mohon-kumpulan');
  if (!selSub || !selKump) return;

  // 1. Kunci hari kuliah automatik bagi Sem 1-4 (Subjek Umum)
  const petaTetap = { 1: 'ISNIN', 2: 'SELASA', 3: 'RABU', 4: 'KHAMIS' };
  if (['PS', 'PVS'].includes(peranan) && petaTetap[sem]) {
    selHari.value = petaTetap[sem];
    selHari.disabled = true;
    selHari.classList.add('bg-slate-100');
  } else {
    selHari.disabled = false;
    selHari.classList.remove('bg-slate-100');
  }

  // 2. Senarai Subjek daripada jadual subjek_umum
  const katSasaran = ['PP', 'PPD'].includes(peranan) ? 'TEKNIKAL_JPK' : 'UMUM_KBS';
  const ikutKat = semuaSubjekMaster.filter(s => (s.kategori || 'UMUM_KBS') === katSasaran);
  const senaraiGuna = ikutKat.length ? ikutKat : semuaSubjekMaster;

  const subSemIni = senaraiGuna.filter(s => parseInt(s.semester || 1) === sem);
  const subSemLain = senaraiGuna.filter(s => parseInt(s.semester || 1) !== sem);

  let htmlSub = '';
  if (subSemIni.length) {
    htmlSub += `<optgroup label="Subjek Semester ${sem}">` +
      subSemIni.map(s => `<option value="${s.kod_subjek}">${s.kod_subjek} — ${s.nama_subjek}</option>`).join('') +
      `</optgroup>`;
  }
  if (subSemLain.length) {
    htmlSub += `<optgroup label="Subjek Semester Lain">` +
      subSemLain.map(s => `<option value="${s.kod_subjek}">${s.kod_subjek} — ${s.nama_subjek} (Sem ${s.semester})</option>`).join('') +
      `</optgroup>`;
  }
  if (['PP', 'PPD'].includes(peranan)) {
    htmlSub += `<option value="__SUBJEK_TEKNIKAL_LAIN__">➕ Taip Kod CU / Subjek Teknikal Lain...</option>`;
  }
  selSub.innerHTML = htmlSub || `<option value="">Tiada subjek disenaraikan</option>`;

  // 3. Gabungkan Kumpulan Pelajar daripada kumpulan_kelas + akaun_pelajar/pelajar_aktif
  const petaKump = new Map();
  semuaKumpulanMaster.forEach(k => {
    const kunci = `${k.kod_kursus.toUpperCase()}|${(k.sesi_batch || '').toUpperCase()}|${k.semester}`;
    petaKump.set(kunci, { kod_kursus: k.kod_kursus.toUpperCase(), sesi_batch: (k.sesi_batch || '').toUpperCase(), semester: parseInt(k.semester) || 1, kira: 0 });
  });
  semuaPelajarAkaun.forEach(p => {
    if (!p.kod_kursus) return;
    const semP = parseInt(p.semester) || 1;
    const batchP = (p.sesi_batch || '').toUpperCase();
    const kunci = `${p.kod_kursus.toUpperCase()}|${batchP}|${semP}`;
    if (!petaKump.has(kunci)) {
      petaKump.set(kunci, { kod_kursus: p.kod_kursus.toUpperCase(), sesi_batch: batchP, semester: semP, kira: 1 });
    } else {
      petaKump.get(kunci).kira++;
    }
  });

  const semuaKump = Array.from(petaKump.values()).sort((a, b) => a.kod_kursus.localeCompare(b.kod_kursus));
  const kumpSemIni = semuaKump.filter(k => k.semester === sem);
  const kumpLain = semuaKump.filter(k => k.semester !== sem);

  let htmlKump = '';
  if (kumpSemIni.length) {
    htmlKump += `<optgroup label="Kumpulan Pelajar Semester ${sem}">` +
      kumpSemIni.map(k => `<option value="${k.kod_kursus}|${k.sesi_batch}">${k.kod_kursus} ${k.sesi_batch ? '('+k.sesi_batch+')' : ''} • ${k.kira} Pelajar</option>`).join('') +
      `</optgroup>`;
  }
  if (kumpLain.length) {
    htmlKump += `<optgroup label="Kumpulan Semester Lain">` +
      kumpLain.map(k => `<option value="${k.kod_kursus}|${k.sesi_batch}">${k.kod_kursus} ${k.sesi_batch ? '('+k.sesi_batch+')' : ''} (Sem ${k.semester})</option>`).join('') +
      `</optgroup>`;
  }
  htmlKump += `<option value="__BARU__">➕ Masukkan Kod Kumpulan / Kelas Baharu...</option>`;
  selKump.innerHTML = htmlKump;

  semakPilihanKumpulanBaru();
}

function semakPilihanKumpulanBaru() {
  const val = document.getElementById('mohon-kumpulan')?.value;
  document.getElementById('kotak-kumpulan-baru')?.classList.toggle('hidden', val !== '__BARU__');
}

async function hantarPermohonanSubjek() {
  if (!profilPegawai?.id || !profilPegawai?.nama_penuh || !profilPegawai?.url_tandatangan) {
    alert('Sila lengkapkan Profil & Tandatangan anda terlebih dahulu (Langkah 2).');
    tukarTabUtama('profil');
    return;
  }

  const sem = parseInt(document.getElementById('mohon-semester').value) || 1;
  const peranan = document.getElementById('mohon-peranan').value;
  const hari = document.getElementById('mohon-hari').value;
  const masa = document.getElementById('mohon-masa').value;

  let kodSub = document.getElementById('mohon-subjek').value;
  let namaSub = '';
  const kat = ['PP', 'PPD'].includes(peranan) ? 'TEKNIKAL_JPK' : 'UMUM_KBS';

  if (kodSub === '__SUBJEK_TEKNIKAL_LAIN__') {
    const inputManual = prompt('Masukkan Kod & Nama Subjek/CU Teknikal (Contoh: SAJ03-CU02 SISTEM BREK):');
    if (!inputManual || !inputManual.trim()) return;
    kodSub = inputManual.trim().toUpperCase().split(' ')[0];
    namaSub = inputManual.trim().toUpperCase();
  } else {
    const objSub = semuaSubjekMaster.find(s => s.kod_subjek === kodSub);
    if (!objSub) return alert('Sila pilih subjek daripada senarai.');
    namaSub = objSub.nama_subjek;
  }

  let kodKursus = '', sesiBatch = '';
  const pilKump = document.getElementById('mohon-kumpulan').value;
  if (pilKump === '__BARU__') {
    kodKursus = document.getElementById('mohon-kursus-baru').value.trim().toUpperCase();
    sesiBatch = document.getElementById('mohon-batch-baru').value.trim().toUpperCase();
    if (!kodKursus) return alert('Sila masukkan Kod Kursus / Kumpulan Pelajar (Contoh: SAJ03).');
  } else {
    const [k, b] = pilKump.split('|');
    kodKursus = k; sesiBatch = b || '';
  }

  const btn = document.getElementById('btn-hantar-mohon');
  btn.disabled = true; btn.innerText = 'Menghantar butiran...';

  const cadangan = kat === 'UMUM_KBS' ? janaCadanganTarikh6Elemen(hari, kodSub) : {};

  const { error } = await db.rpc('mohon_subjek_pengajar', {
    p_semester: sem, p_kod_kursus: kodKursus, p_sesi_batch: sesiBatch, p_kategori: kat,
    p_kod_subjek: kodSub, p_nama_subjek: namaSub, p_peranan: peranan,
    p_hari: hari, p_masa: masa, p_tarikh_json: cadangan
  });

  btn.disabled = false; btn.innerText = '📤 Hantar Butiran Subjek untuk Pengesahan CPKK';

  if (error) return alert('Tidak dapat mendaftarkan subjek: ' + error.message);

  await muatDataAsasGlobal();
  await muatTugasanSaya();
  if (profilPegawai?.jawatan === 'CPKK') await segarkanKiraanMenungguCpkk();
  alert('✓ Butiran subjek & kumpulan pelajar telah dihantar! Menunggu pengesahan CPKK (Langkah 4).');
}

async function batalPermohonanSendiri(agihanId) {
  if (!confirm('Batalkan permohonan subjek ini?')) return;
  const { error } = await db.rpc('batal_permohonan_subjek_sendiri', { p_agihan_id: agihanId });
  if (error) return alert('Gagal membatalkan permohonan: ' + error.message);
  await muatTugasanSaya();
  if (profilPegawai?.jawatan === 'CPKK') await segarkanKiraanMenungguCpkk();
}

async function muatTugasanSaya() {
  if (!profilPegawai?.id) {
    senaraiTugasanSaya = [];
    document.getElementById('grid-kad-tugasan').innerHTML = `<div class="md:col-span-2 bg-white border-2 border-dashed rounded-2xl p-8 text-center text-xs text-slate-500">Sila simpan Profil Pengajar anda (Langkah 2) terlebih dahulu.</div>`;
    return;
  }

  const { data } = await db
    .from('agihan_pengajar')
    .select('*')
    .eq('pegawai_id', profilPegawai.id)
    .order('created_at', { ascending: false });

  senaraiTugasanSaya = data || [];

  const bilSah = senaraiTugasanSaya.filter(a => a.status_pengesahan === 'DISAHKAN').length;
  const bilTunggu = senaraiTugasanSaya.filter(a => a.status_pengesahan === 'MENUNGGU').length;

  document.getElementById('ringkasan-beban-tugas').innerHTML = `
    <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">✅ ${bilSah} Subjek Disahkan</span>
    ${bilTunggu ? `<span class="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">⏳ ${bilTunggu} Menunggu CPKK</span>` : ''}
  `;

  const grid = document.getElementById('grid-kad-tugasan');
  if (!senaraiTugasanSaya.length) {
    grid.innerHTML = `
      <div class="md:col-span-2 bg-white rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center space-y-1">
        <p class="text-sm font-extrabold text-slate-700">Tiada Subjek Dipilih Lagi</p>
        <p class="text-xs text-slate-500">Gunakan borang <strong>Langkah 3</strong> di atas untuk memilih Semester, Subjek dan Kumpulan Pelajar anda.</p>
      </div>`;
    kemaskiniBarAliran6Langkah();
    return;
  }

  grid.innerHTML = senaraiTugasanSaya.map(a => {
    const bilPel = tapisPelajarIkutKelasDanSubjek(a.kod_kursus, a.semester, a.kod_subjek).length;
    const ialahTeknikal = a.kategori !== 'UMUM_KBS' || ['PP', 'PPD'].includes(a.peranan_tugas);

    // Status 1: MENUNGGU PENGESAHAN CPKK (Langkah 4 belum selesai)
    if (a.status_pengesahan === 'MENUNGGU') {
      return `
        <div class="bg-amber-50/60 rounded-2xl border-2 border-amber-300 p-5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex justify-between items-center gap-2">
              <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-amber-200 text-amber-950">⏳ Langkah 4 • Menunggu Pengesahan CPKK</span>
              <button type="button" onclick="batalPermohonanSendiri('${a.id}')" class="text-[11px] font-bold text-red-600 hover:underline">Batal</button>
            </div>
            <h4 class="text-base font-extrabold text-slate-900">${a.kod_subjek} — ${a.nama_subjek}</h4>
            <p class="text-xs text-slate-700">Peranan: <strong>${a.peranan_tugas}</strong> • Kumpulan: <strong>${a.kod_kursus} ${a.sesi_batch ? '('+a.sesi_batch+')' : ''}</strong> • Sem ${a.semester}</p>
            <p class="text-[11px] text-slate-500">Kuliah: ${a.hari_kuliah} (${a.masa_kuliah || '-'}) • ${bilPel} Pelajar Berdaftar</p>
          </div>
          <button type="button" disabled class="mt-4 w-full bg-amber-200/80 text-amber-900 text-xs font-extrabold py-2.5 rounded-xl cursor-not-allowed">
            🔒 Menunggu Pengesahan CPKK Sebelum Masukkan Soalan
          </button>
        </div>`;
    }

    // Status 2: DITOLAK / MINTA KEMASKINI
    if (a.status_pengesahan === 'DITOLAK') {
      return `
        <div class="bg-red-50/60 rounded-2xl border-2 border-red-300 p-5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-red-200 text-red-900">❌ Perlu Semakan Semula</span>
              <button type="button" onclick="batalPermohonanSendiri('${a.id}')" class="text-[11px] font-bold text-red-700 hover:underline">Padam</button>
            </div>
            <h4 class="text-base font-extrabold text-slate-900">${a.kod_subjek} — ${a.nama_subjek} (${a.kod_kursus})</h4>
            <p class="text-xs text-red-800 bg-white border border-red-200 rounded-lg p-2"><strong>Catatan CPKK:</strong> ${a.catatan_cpkk || 'Sila semak semula kumpulan/subjek.'}</p>
          </div>
        </div>`;
    }

    // Status 3: DISAHKAN TETAPI SUBJEK TEKNIKAL (DITANGGUHKAN SEMENTARA)
    if (ialahTeknikal) {
      return `
        <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex justify-between items-center">
              <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">✅ Disahkan CPKK • ${a.peranan_tugas} Teknikal</span>
              <span class="text-[10px] font-bold text-slate-500">Mod Fizikal</span>
            </div>
            <h4 class="text-base font-extrabold text-slate-800">${a.kod_subjek} — ${a.nama_subjek}</h4>
            <p class="text-xs text-slate-600">Kumpulan: <strong>${a.kod_kursus}</strong> (Sem ${a.semester}) • ${bilPel} Pelajar</p>
            <p class="text-[11px] bg-slate-50 border rounded-xl p-2 text-slate-500">Modul penilaian digital Subjek Teknikal ditangguhkan sementara waktu.</p>
          </div>
        </div>`;
    }

    // Status 4: DISAHKAN & AKTIF PENUH (PS / PVS SUBJEK UMUM -> LANGKAH 5 & 6 DIBUKA!)
    const ialahPvs = a.peranan_tugas === 'PVS';
    return `
      <div class="bg-white rounded-2xl shadow-sm hover:shadow-md border-2 border-emerald-200 p-5 flex flex-col justify-between transition">
        <div class="space-y-2">
          <div class="flex justify-between items-center">
            <span class="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full ${ialahPvs ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}">
              ✅ Disahkan CPKK • ${a.peranan_tugas}
            </span>
            <span class="text-[11px] font-bold text-slate-500">${a.hari_kuliah} (${a.masa_kuliah || '-'})</span>
          </div>
          <h4 class="text-base font-extrabold text-slate-900">${a.kod_subjek} — ${a.nama_subjek}</h4>
          <p class="text-xs text-slate-600">Kumpulan Pelajar: <strong>${a.kod_kursus} ${a.sesi_batch ? '('+a.sesi_batch+')' : ''}</strong> • Sem ${a.semester} • <strong>${bilPel} Pelajar</strong></p>
        </div>
        <div class="grid ${ialahPvs ? 'grid-cols-1' : 'grid-cols-2'} gap-2 mt-4">
          ${ialahPvs ? `
            <button type="button" onclick="bukaRuangKerjaSubjek('${a.id}', 'semak')"
              class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold py-2.5 rounded-xl shadow transition">
              🔍 Meja Verifikasi PVS →
            </button>
          ` : `
            <button type="button" onclick="bukaRuangKerjaSubjek('${a.id}', 'studio')"
              class="bg-blue-800 hover:bg-blue-900 text-white text-xs font-extrabold py-2.5 px-3 rounded-xl shadow transition">
              📝 5. Masukkan Soalan/Set
            </button>
            <button type="button" onclick="bukaRuangKerjaSubjek('${a.id}', 'takwim')"
              class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold py-2.5 px-3 rounded-xl shadow transition">
              ▶️ 6. Mulakan Sesi
            </button>
          `}
        </div>
      </div>`;
  }).join('');

  kemaskiniBarAliran6Langkah();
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
// LANGKAH 4: PANEL PENGESAHAN CPKK (SAHKAN BUTIRAN PS/PP)
// ============================================================================
async function segarkanKiraanMenungguCpkk() {
  const { count } = await db.from('agihan_pengajar').select('*', { count: 'exact', head: true }).eq('status_pengesahan', 'MENUNGGU');
  const lencana = document.getElementById('lencana-menunggu-cpkk');
  if (!lencana) return;
  if ((count || 0) > 0) {
    lencana.innerText = count;
    lencana.classList.remove('hidden');
  } else {
    lencana.classList.add('hidden');
  }
}

async function muatPanelCpkk() {
  const { data: agih } = await db
    .from('agihan_pengajar')
    .select('*, pegawai(*)')
    .order('created_at', { ascending: false });

  semuaAgihanGlobal = agih || [];
  await segarkanKiraanMenungguCpkk();

  const menunggu = semuaAgihanGlobal.filter(a => a.status_pengesahan === 'MENUNGGU');
  const disahkan = semuaAgihanGlobal.filter(a => a.status_pengesahan !== 'MENUNGGU');

  document.getElementById('btn-sahkan-semua-cpkk').classList.toggle('hidden', menunggu.length < 2);

  const bekasMenunggu = document.getElementById('senarai-menunggu-cpkk');
  if (!menunggu.length) {
    bekasMenunggu.innerHTML = `<div class="p-6 border border-dashed rounded-xl text-center text-xs text-slate-400">Tiada permohonan baharu PS/PP yang sedang menunggu pengesahan.</div>`;
  } else {
    bekasMenunggu.innerHTML = menunggu.map(a => {
      const p = a.pegawai || {};
      return `
        <div class="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 flex flex-wrap justify-between items-center gap-4 text-xs">
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-extrabold text-sm text-slate-900">${p.nama_penuh || '-'}</span>
              <span class="px-2 py-0.5 rounded bg-blue-100 text-blue-900 font-extrabold">${a.peranan_tugas}</span>
              <span class="text-slate-500 font-mono">${p.emel || ''}</span>
            </div>
            <p class="text-slate-700">
              No. KP: <strong>${p.no_kp || '-'}</strong> • Tel: <strong>${p.no_tel || '-'}</strong> • Jabatan: <strong>${p.jabatan || '-'}</strong>
              • Tandatangan: ${p.url_tandatangan ? '<strong class="text-emerald-700">✓ Lengkap</strong>' : '<strong class="text-red-600">Tiada</strong>'}
            </p>
            <p class="text-indigo-950 font-bold bg-white border border-amber-200 rounded-lg px-3 py-1.5 inline-block mt-1">
              📘 Sem ${a.semester} • ${a.kod_subjek} (${a.nama_subjek}) • Kumpulan Pelajar: ${a.kod_kursus} ${a.sesi_batch ? '('+a.sesi_batch+')' : ''} • ${a.hari_kuliah} (${a.masa_kuliah || '-'})
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button type="button" onclick="sahkanSatuPermohonanCpkk('${a.id}', '${a.pegawai_id}')"
              class="bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold px-4 py-2.5 rounded-xl shadow transition">
              ✅ Sahkan PS/PP
            </button>
            <button type="button" onclick="tolakSatuPermohonanCpkk('${a.id}')"
              class="bg-white hover:bg-red-50 text-red-600 border border-red-200 font-bold px-3 py-2.5 rounded-xl">
              ✕ Tolak
            </button>
          </div>
        </div>`;
    }).join('');
  }

  // Jadual Agihan Aktif
  const tbody = document.getElementById('tbody-senarai-agihan');
  tbody.innerHTML = disahkan.length ? disahkan.map(a => `
    <tr class="hover:bg-slate-50">
      <td class="py-2.5 px-3">
        <div class="font-bold text-slate-900">${a.pegawai?.nama_penuh || '-'}</div>
        <div class="text-[10px] text-slate-500">${a.pegawai?.jabatan || ''} • ${a.pegawai?.no_tel || ''}</div>
      </td>
      <td class="py-2.5 px-3"><strong>${a.kod_subjek}</strong> — ${a.nama_subjek} <span class="ml-1 px-1.5 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px]">${a.peranan_tugas}</span></td>
      <td class="py-2.5 px-3 font-bold">${a.kod_kursus} ${a.sesi_batch ? '('+a.sesi_batch+')' : ''} • Sem ${a.semester}</td>
      <td class="py-2.5 px-3">${a.hari_kuliah} (${a.masa_kuliah || '-'})</td>
      <td class="py-2.5 px-3">
        ${a.status_pengesahan === 'DISAHKAN'
          ? '<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">✓ Disahkan</span>'
          : '<span class="px-2 py-0.5 rounded bg-red-100 text-red-700 font-bold text-[10px]">Ditolak</span>'}
      </td>
      <td class="py-2.5 px-3 text-right space-x-2">
        ${a.status_pengesahan === 'DISAHKAN' && a.kategori === 'UMUM_KBS'
          ? `<button type="button" onclick="bukaRuangKerjaSubjek('${a.id}', 'takwim')" class="text-blue-700 hover:underline font-bold">Buka</button>` : ''}
        <button type="button" onclick="padamAgihanCpkk('${a.id}')" class="text-red-600 hover:underline font-bold">Padam</button>
      </td>
    </tr>`).join('') : `<tr><td colspan="6" class="py-6 text-center text-slate-400">Belum ada agihan disahkan.</td></tr>`;

  // Senarai Master Subjek & Kumpulan
  document.getElementById('senarai-master-subjek').innerHTML = semuaSubjekMaster.map(s => `
    <div class="py-1.5 flex justify-between items-center">
      <span><strong>${s.kod_subjek}</strong> — ${s.nama_subjek} (Sem ${s.semester})</span>
      <button type="button" onclick="padamSubjekMasterCpkk('${s.id}')" class="text-red-500 font-bold px-2">&times;</button>
    </div>`).join('');

  document.getElementById('senarai-master-kumpulan').innerHTML = semuaKumpulanMaster.map(k => `
    <div class="py-1.5 flex justify-between items-center">
      <span><strong>${k.kod_kursus}</strong> ${k.sesi_batch ? '('+k.sesi_batch+')' : ''} — Semester ${k.semester}</span>
      <button type="button" onclick="padamKumpulanMasterCpkk('${k.id}')" class="text-red-500 font-bold px-2">&times;</button>
    </div>`).join('');

  // Kunci AI & Takwim
  document.getElementById('cpkk-label-sesi').value = takwimSemasa?.label_sesi || 'SESI SEMASA (20 MINGGU)';
  document.getElementById('cpkk-tarikh-mula').value = takwimSemasa?.tarikh_mula || new Date().toISOString().slice(0, 10);
  lukisPilCuti();

  const sediaKunci = await ambilKunciGemini();
  if (sediaKunci) {
    document.getElementById('cpkk-input-gemini').value = sediaKunci;
    document.getElementById('status-kunci-cpkk').innerText = `✓ Kunci AI aktif tersimpan (...${sediaKunci.slice(-4)})`;
  } else {
    document.getElementById('status-kunci-cpkk').innerText = '⚠️ Belum ada kunci AI disimpan.';
  }
}

async function sahkanSatuPermohonanCpkk(agihanId, pegawaiId) {
  const sasaran = semuaAgihanGlobal.find(x => x.id === agihanId);
  const cadangan = (sasaran?.tarikh_cadangan_json && Object.keys(sasaran.tarikh_cadangan_json).length >= 6)
    ? sasaran.tarikh_cadangan_json
    : janaCadanganTarikh6Elemen(sasaran?.hari_kuliah || 'ISNIN', sasaran?.kod_subjek || '');

  // 1. Aktifkan profil pegawai dalam jadual pegawai
  const { error: e1 } = await db.from('pegawai').update({ aktif: true, status_profil: 'DISAHKAN' }).eq('id', pegawaiId);
  if (e1) return alert('Ralat mengaktifkan akaun pengajar: ' + e1.message);

  // 2. Sahkan agihan subjek & kumpulan pelajar
  const { error: e2 } = await db.from('agihan_pengajar').update({
    status_pengesahan: 'DISAHKAN',
    aktif: true,
    tarikh_cadangan_json: cadangan,
    disahkan_oleh: profilPegawai.id,
    tarikh_disahkan: new Date().toISOString()
  }).eq('id', agihanId);

  if (e2) return alert('Ralat mengesahkan subjek: ' + e2.message);
  await muatPanelCpkk();
  await muatTugasanSaya();
}

async function sahkanSemuaPermohonanCpkk() {
  const menunggu = semuaAgihanGlobal.filter(a => a.status_pengesahan === 'MENUNGGU');
  for (const a of menunggu) {
    await sahkanSatuPermohonanCpkk(a.id, a.pegawai_id);
  }
  alert(`✓ Semua ${menunggu.length} permohonan pengajar telah disahkan!`);
}

async function tolakSatuPermohonanCpkk(agihanId) {
  const sebab = prompt('Masukkan catatan ringkas sebab penolakan / pembetulan untuk pengajar:', 'Sila semak semula kod kumpulan pelajar.');
  if (sebab === null) return;
  await db.from('agihan_pengajar').update({ status_pengesahan: 'DITOLAK', aktif: false, catatan_cpkk: sebab }).eq('id', agihanId);
  await muatPanelCpkk();
  await muatTugasanSaya();
}

async function padamAgihanCpkk(id) {
  if (!confirm('Padam rekod agihan pengajar ini?')) return;
  await db.from('agihan_pengajar').delete().eq('id', id);
  await muatPanelCpkk();
  await muatTugasanSaya();
}

async function tambahSubjekMasterCpkk() {
  const kod = document.getElementById('sub-baru-kod').value.trim().toUpperCase();
  const nama = document.getElementById('sub-baru-nama').value.trim().toUpperCase();
  const sem = parseInt(document.getElementById('sub-baru-sem').value) || 1;
  const kat = document.getElementById('sub-baru-kat').value;
  if (!kod || !nama) return alert('Isi Kod dan Nama Subjek.');
  const { error } = await db.from('subjek_umum').upsert([{ kod_subjek: kod, nama_subjek: nama, semester: sem, kategori: kat, aktif: true }], { onConflict: 'kod_subjek' });
  if (error) return alert(error.message);
  document.getElementById('sub-baru-kod').value = '';
  document.getElementById('sub-baru-nama').value = '';
  await muatDataAsasGlobal();
  await muatPanelCpkk();
}

async function padamSubjekMasterCpkk(id) {
  if (!confirm('Keluarkan subjek ini daripada senarai pilihan?')) return;
  await db.from('subjek_umum').delete().eq('id', id);
  await muatDataAsasGlobal();
  await muatPanelCpkk();
}

async function tambahKumpulanMasterCpkk() {
  const kod = document.getElementById('kump-baru-kod').value.trim().toUpperCase();
  const batch = document.getElementById('kump-baru-batch').value.trim().toUpperCase();
  const sem = parseInt(document.getElementById('kump-baru-sem').value) || 1;
  if (!kod) return alert('Masukkan Kod Kursus / Kelas (cth: SAJ03).');
  const { error } = await db.from('kumpulan_kelas').upsert([{ kod_kursus: kod, sesi_batch: batch, semester: sem, aktif: true }], { onConflict: 'kod_kursus,sesi_batch,semester' });
  if (error) return alert(error.message);
  document.getElementById('kump-baru-kod').value = '';
  document.getElementById('kump-baru-batch').value = '';
  await muatDataAsasGlobal();
  await muatPanelCpkk();
}

async function padamKumpulanMasterCpkk(id) {
  await db.from('kumpulan_kelas').delete().eq('id', id);
  await muatDataAsasGlobal();
  await muatPanelCpkk();
}

// ============================================================================
// LANGKAH 5 & 6: RUANG KERJA SUBJEK, BINA SET & MULAKAN SESI PENILAIAN
// ============================================================================
async function bukaRuangKerjaSubjek(agihanId, tabMula = 'studio') {
  agihanAktif = senaraiTugasanSaya.find(a => a.id === agihanId) || semuaAgihanGlobal.find(a => a.id === agihanId);
  if (!agihanAktif) return;

  if (agihanAktif.status_pengesahan !== 'DISAHKAN' && profilPegawai.jawatan !== 'CPKK') {
    return alert('Subjek ini masih menunggu pengesahan CPKK (Langkah 4).');
  }

  document.getElementById('panel-utama-tugasan').classList.add('hidden');
  document.getElementById('panel-utama-cpkk').classList.add('hidden');
  document.getElementById('panel-ruang-subjek').classList.remove('hidden');

  const lencana = document.getElementById('lencana-peranan-aktif');
  lencana.innerText = agihanAktif.peranan_tugas;
  lencana.className = agihanAktif.peranan_tugas === 'PVS'
    ? 'text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800'
    : 'text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded bg-blue-100 text-blue-800';

  document.getElementById('tajuk-subjek-aktif').innerText = `${agihanAktif.kod_subjek} — ${agihanAktif.nama_subjek}`;
  document.getElementById('subtajuk-subjek-aktif').innerText = `Kumpulan ${agihanAktif.kod_kursus} ${agihanAktif.sesi_batch ? '('+agihanAktif.sesi_batch+')' : ''} • Semester ${agihanAktif.semester} • ${agihanAktif.hari_kuliah} (${agihanAktif.masa_kuliah || '-'})`;
  document.getElementById('label-kod-bank').innerText = agihanAktif.kod_subjek;

  document.getElementById('subtab-btn-studio').classList.toggle('hidden', agihanAktif.peranan_tugas === 'PVS');

  await muatDataPenuhRuangSubjek();
  tukarSubTab(agihanAktif.peranan_tugas === 'PVS' ? 'semak' : tabMula);
}

function kembaliKeTugasanSaya() {
  agihanAktif = null;
  document.getElementById('panel-ruang-subjek').classList.add('hidden');
  document.getElementById('panel-utama-tugasan').classList.remove('hidden');
  muatTugasanSaya();
}

function tukarSubTab(sub) {
  ['studio', 'takwim', 'semak'].forEach(s => {
    document.getElementById(`subpanel-${s}`).classList.toggle('hidden', s !== sub);
    const b = document.getElementById(`subtab-btn-${s}`);
    b.className = s === sub
      ? 'bg-blue-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition'
      : 'bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-xl transition';
    if (s === 'studio' && agihanAktif?.peranan_tugas === 'PVS') b.classList.add('hidden');
  });

  if (sub === 'studio') { muatKolamBankInduk(); tukarBakulElemen(); }
  if (sub === 'takwim') { muatDataPenuhRuangSubjek(); }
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

  kiraanSoalanKertas = {};
  const idsKertas = Object.values(kertasMengikutElemen).map(k => k.id);
  if (idsKertas.length) {
    const [{ data: semuaSoalanSet }, { data: rekod }, { data: itemFail }] = await Promise.all([
      db.from('soalan').select('id, kertas_id').in('kertas_id', idsKertas),
      db.from('rekod_calon').select('*, kertas_penilaian(kod_elemen, jenis_elemen, no_set, markah_lulus_peratus, nama_unit)').in('kertas_id', idsKertas).order('tarikh_ujian', { ascending: false }),
      db.from('item_portfolio_pelajar').select('*').eq('kod_subjek', agihanAktif.kod_subjek).eq('semester', agihanAktif.semester)
    ]);
    (semuaSoalanSet || []).forEach(s => { kiraanSoalanKertas[s.kertas_id] = (kiraanSoalanKertas[s.kertas_id] || 0) + 1; });
    rekodKelasSemasa = (rekod || []).filter(r => !r.kod_kursus || r.kod_kursus.toUpperCase() === agihanAktif.kod_kursus.toUpperCase());
    itemPortfolioKelas = itemFail || [];
  } else {
    rekodKelasSemasa = [];
    itemPortfolioKelas = [];
  }

  lukisKadEnamElemen();
  lukisMatriksPelajar();
  kemaskiniBarAliran6Langkah();
}

function lukisKadEnamElemen() {
  const bekas = document.getElementById('grid-enam-elemen');
  const ialahPs = agihanAktif.peranan_tugas !== 'PVS';

  bekas.innerHTML = DEFINISI_ELEMEN.map(el => {
    const k = kertasMengikutElemen[el.kod] || null;
    const bilSoalan = k ? (kiraanSoalanKertas[k.id] || 0) : 0;
    const tarikhCadang = k?.tarikh_penilaian || agihanAktif.tarikh_cadangan_json?.[el.kod] || '';
    const rekodEl = rekodKelasSemasa.filter(r => k && r.kertas_id === k.id);

    let statusBadge = `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-600">Tiada Soalan</span>`;
    if (k && bilSoalan > 0) {
      statusBadge = k.aktif
        ? `<span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white animate-pulse">🟢 SESI AKTIF (PIN: ${k.pin_sesi || '-'})</span>`
        : `<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">${bilSoalan} Soalan Sedia</span>`;
    }

    return `
      <div class="border-2 ${k?.aktif ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200 bg-slate-50/70'} rounded-2xl p-4 flex flex-col justify-between space-y-3">
        <div class="space-y-1.5">
          <div class="flex justify-between items-center gap-1">
            <span class="text-xs font-extrabold text-slate-900">${el.label}</span>
            ${statusBadge}
          </div>
          <div class="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span>📅 Sasaran (M${el.mingguAsas}):</span>
            <input type="date" value="${tarikhCadang}" ${ialahPs ? '' : 'disabled'}
              onchange="simpanTarikhElemen('${el.kod}', this.value)"
              class="border rounded px-1.5 py-0.5 text-[11px] font-bold bg-white">
          </div>
          <p class="text-[11px] text-slate-600">Soalan dalam set: <strong>${bilSoalan}</strong> • Jawapan dihantar: <strong>${rekodEl.length}</strong></p>
        </div>

        <div class="grid grid-cols-2 gap-2 pt-1">
          ${ialahPs ? `
            <button type="button" onclick="lompatBinaSet('${el.kod}')" class="bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-[11px] font-extrabold py-2 rounded-xl transition">
              📝 ${bilSoalan > 0 ? 'Urus Soalan' : 'Masukkan Soalan'}
            </button>
            <button type="button" onclick="bukaModalMulakanSesi('${el.kod}')"
              class="${k?.aktif ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'} text-white text-[11px] font-extrabold py-2 rounded-xl shadow transition">
              ${k?.aktif ? '🖥️ Papar/Tutup PIN' : '▶️ Mulakan Sesi'}
            </button>
          ` : `
            <button type="button" onclick="lompatSemakElemen('${el.kod}')" class="col-span-2 bg-emerald-600 text-white text-[11px] font-extrabold py-2 rounded-xl">
              🔍 Semak Skrip (${rekodEl.length})
            </button>
          `}
        </div>
      </div>`;
  }).join('');
}

// LANGKAH 6: MODAL KAWALAN & TAYANGAN SESI PENILAIAN (PIN KELAS)
async function bukaModalMulakanSesiSemasa() {
  const kodEl = document.getElementById('pilih-bakul-elemen').value;
  await bukaModalMulakanSesi(kodEl);
}

async function bukaModalMulakanSesi(kodElemen) {
  await muatDataPenuhRuangSubjek();
  const def = DEFINISI_ELEMEN.find(e => e.kod === kodElemen) || DEFINISI_ELEMEN[0];
  const k = kertasMengikutElemen[kodElemen];
  const bilSoalan = k ? (kiraanSoalanKertas[k.id] || 0) : 0;

  if (!k || bilSoalan === 0) {
    alert(`Set "${def.label}" belum mempunyai sebarang soalan. Sila masukkan soalan terlebih dahulu (Langkah 5).`);
    lompatBinaSet(kodElemen);
    return;
  }

  kodElemenModalSesi = kodElemen;
  document.getElementById('sesi-subjek-kumpulan').innerText = `${agihanAktif.kod_subjek} • KUMPULAN ${agihanAktif.kod_kursus} (SEM ${agihanAktif.semester})`;
  document.getElementById('sesi-nama-elemen').innerText = k.nama_unit;
  document.getElementById('sesi-info-soalan').innerText = `${bilSoalan} Soalan Disediakan • Lulus Minimum: ${k.markah_lulus_peratus || 50}%`;
  document.getElementById('modal-pin-aktif').value = k.pin_sesi || Math.floor(1000 + Math.random() * 9000);
  document.getElementById('modal-masa-aktif').value = k.masa_minit || def.masaLalai;

  const boxSt = document.getElementById('status-sesi-semasa-box');
  const btnHenti = document.getElementById('btn-hentikan-sesi');
  const btnAktif = document.getElementById('btn-aktifkan-sesi');

  if (k.aktif) {
    boxSt.innerText = '🟢 SESI SEDANG AKTIF — Pelajar kumpulan ini boleh masuk menjawab menggunakan PIN di atas.';
    boxSt.className = 'text-xs font-extrabold py-2.5 px-3 rounded-xl bg-emerald-100 text-emerald-900 border border-emerald-300';
    btnHenti.classList.remove('hidden');
    btnAktif.innerText = '🔄 Kemas Kini PIN / Masa';
  } else {
    boxSt.innerText = '⚪ SESI BELUM DIBUKA — Klik butang hijau di bawah untuk memulakan sesi penilaian.';
    boxSt.className = 'text-xs font-bold py-2.5 px-3 rounded-xl bg-slate-100 text-slate-700';
    btnHenti.classList.add('hidden');
    btnAktif.innerText = '🚀 Aktifkan & Mulakan Sesi Sekarang';
  }

  document.getElementById('modal-mulakan-sesi').classList.remove('hidden');
}

async function tukarStatusSesiPenilaian(aktifkan) {
  if (!kodElemenModalSesi) return;
  const k = kertasMengikutElemen[kodElemenModalSesi];
  if (!k) return;

  const pin = document.getElementById('modal-pin-aktif').value.trim().toUpperCase() || String(Math.floor(1000 + Math.random() * 9000));
  const masa = parseInt(document.getElementById('modal-masa-aktif').value) || 45;

  const { error } = await db.from('kertas_penilaian').update({ aktif: aktifkan, pin_sesi: pin, masa_minit: masa }).eq('id', k.id);
  if (error) return alert('Gagal mengemas kini status sesi: ' + error.message);

  kertasMengikutElemen[kodElemenModalSesi] = { ...k, aktif: aktifkan, pin_sesi: pin, masa_minit: masa };
  document.getElementById('set-pin-sesi').value = pin;
  document.getElementById('set-masa-minit').value = masa;

  await muatDataPenuhRuangSubjek();
  if (aktifkan) {
    await bukaModalMulakanSesi(kodElemenModalSesi);
  } else {
    tutupModal('modal-mulakan-sesi');
    alert('⏹️ Sesi penilaian telah ditamatkan dan ditutup.');
  }
}

async function simpanTarikhElemen(kodElemen, tarikhBaru) {
  if (!tarikhBaru || !agihanAktif) return;
  const hari = new Date(tarikhBaru + 'T00:00:00').getDay();
  if (hari === 0 || hari === 6) {
    alert('Sabtu & Ahad tiada aktiviti pembelajaran. Sila pilih hari Isnin hingga Jumaat.');
    lukisKadEnamElemen();
    return;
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

  document.getElementById('info-bil-pelajar').innerText = `${senarai.length} Pelajar Kumpulan ${agihanAktif.kod_kursus} (Sem ${agihanAktif.semester})`;
  const tbody = document.getElementById('tbody-matriks-pelajar');

  if (!senarai.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">Belum ada pelajar berdaftar di bawah kumpulan ${agihanAktif.kod_kursus} Sem ${agihanAktif.semester}.</td></tr>`;
    return;
  }

  const setRekodDifail = new Set(itemPortfolioKelas.map(i => i.rekod_id));

  tbody.innerHTML = senarai.map(pel => {
    let kiraDisahkanPvs = 0, kiraDifail = 0;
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
        <td class="py-2.5 px-3"><div class="font-bold text-slate-900">${pel.nama}</div><div class="text-[10px] font-mono text-slate-500">${pel.no_kp}</div></td>
        ${selElemen}
        <td class="py-2.5 px-3 text-center">${badgeFail}</td>
      </tr>`;
  }).join('');
}

// ============================================================================
// PERISAI ANTI-PERTINDIHAN & PENGURUSAN BANK SOALAN / SET (LANGKAH 5)
// ============================================================================
function tokenisasiBersih(teks) {
  return String(teks || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !KATA_HENTI.has(w));
}

function bigramSet(teks) {
  const b = String(teks || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const s = new Set();
  for (let i = 0; i < b.length - 1; i++) s.add(b.slice(i, i + 2));
  return s;
}

function kiraPeratusPersamaanSoalan(s1, s2) {
  if (s1.kumpulan_variasi_id && s2.kumpulan_variasi_id && s1.kumpulan_variasi_id === s2.kumpulan_variasi_id) {
    return { peratus: 100, sebab: 'Keluarga Variasi Ulangan Sama' };
  }
  const g1 = `${s1.teks_soalan || ''} ${s1.pilihan_a || ''} ${s1.pilihan_b || ''} ${s1.pilihan_c || ''} ${s1.pilihan_d || ''}`;
  const g2 = `${s2.teks_soalan || ''} ${s2.pilihan_a || ''} ${s2.pilihan_b || ''} ${s2.pilihan_c || ''} ${s2.pilihan_d || ''}`;
  const t1 = new Set(tokenisasiBersih(g1)), t2 = new Set(tokenisasiBersih(g2));
  let jaccard = 0;
  if (t1.size && t2.size) {
    let sama = 0; t1.forEach(w => { if (t2.has(w)) sama++; });
    jaccard = sama / (t1.size + t2.size - sama);
  }
  const bg1 = bigramSet(s1.teks_soalan || ''), bg2 = bigramSet(s2.teks_soalan || '');
  let dice = 0;
  if (bg1.size && bg2.size) {
    let samaBg = 0; bg1.forEach(g => { if (bg2.has(g)) samaBg++; });
    dice = (2 * samaBg) / (bg1.size + bg2.size);
  }
  return { peratus: Math.round(Math.max(jaccard, (jaccard * 0.55) + (dice * 0.45)) * 100), sebab: 'Persamaan Kata Kunci & Pilihan' };
}

function cariPertindihanTertinggi(calonSoalan, senaraiRujukan, abaikanId = null) {
  let maks = { peratus: 0, indeks: -1, soalan: null, sebab: '' };
  senaraiRujukan.forEach((ruj, idx) => {
    if (abaikanId && (ruj.id === abaikanId || ruj.bank_soalan_id === abaikanId)) return;
    const { peratus, sebab } = kiraPeratusPersamaanSoalan(calonSoalan, ruj);
    if (peratus > maks.peratus) maks = { peratus, indeks: idx + 1, soalan: ruj, sebab };
  });
  return maks;
}

async function muatKolamBankInduk() {
  if (!agihanAktif) return;
  const { data } = await db.from('bank_soalan').select('*').eq('kod_subjek', agihanAktif.kod_subjek).order('created_at', { ascending: false });
  kolamBankSemasa = data || [];
  lukisKolamBank();
  kemaskiniBarAliran6Langkah();
}

function setTapisBank(nilai) {
  tapisBankSemasa = nilai;
  document.querySelectorAll('.pil-bank').forEach(b => {
    b.className = b.dataset.tapis === nilai ? 'pil-bank bg-blue-800 text-white px-3 py-1 rounded-full' : 'pil-bank bg-slate-100 text-slate-700 px-3 py-1 rounded-full';
  });
  lukisKolamBank();
}

function lukisKolamBank() {
  const carian = (document.getElementById('cari-bank-soalan')?.value || '').trim().toLowerCase();
  const senarai = kolamBankSemasa.filter(s => {
    if (['MUDAH', 'SEDERHANA', 'SUKAR'].includes(tapisBankSemasa) && s.aras_jsu !== tapisBankSemasa) return false;
    if (['MCQ', 'STRUKTUR_TEKS', 'LUKISAN_KANVAS', 'TULISAN_GAMBAR'].includes(tapisBankSemasa) && s.jenis_soalan !== tapisBankSemasa) return false;
    if (carian && !`${s.teks_soalan} ${s.topik}`.toLowerCase().includes(carian)) return false;
    return true;
  });

  document.getElementById('kiraan-bank-tersedia').innerText = `${senarai.length} / ${kolamBankSemasa.length} Soalan`;
  const bekas = document.getElementById('senarai-kolam-bank');
  if (!senarai.length) {
    bekas.innerHTML = `<div class="p-8 border-2 border-dashed rounded-2xl text-center text-xs text-slate-400">Belum ada soalan dalam Bank Soalan subjek ini. Klik <strong>➕ Tambah Soalan Baharu</strong> atau guna Pembantu AI di atas.</div>`;
    return;
  }

  const setIdSudahDalamBakul = new Set(soalanBakulSemasa.map(x => x.bank_soalan_id).filter(Boolean));
  bekas.innerHTML = senarai.map(s => {
    const sudahMasuk = setIdSudahDalamBakul.has(s.id);
    const tindih = !sudahMasuk ? cariPertindihanTertinggi(s, soalanBakulSemasa) : { peratus: 0 };
    const disekatTindih = tindih.peratus >= 68;
    const kelasKad = disekatTindih ? 'border-2 border-red-300 bg-red-50/50' : (sudahMasuk ? 'border border-emerald-300 bg-emerald-50/30' : 'border border-slate-200 bg-white');

    let butangAksi = `<button type="button" onclick="masukkanKeBakulSet('${s.id}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg">+ Masuk Set</button>`;
    if (sudahMasuk) butangAksi = `<span class="bg-emerald-100 text-emerald-800 text-[11px] font-extrabold px-3 py-1.5 rounded-lg">✓ Dalam Set</span>`;
    else if (disekatTindih) butangAksi = `<button type="button" disabled class="bg-red-600 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg cursor-not-allowed">🔒 Disekat (${tindih.peratus}% Sama)</button>`;

    return `
      <div class="rounded-xl p-3.5 space-y-2 text-xs ${kelasKad}">
        ${disekatTindih ? `<div class="text-[11px] font-extrabold text-red-700 bg-red-100 border border-red-200 rounded-lg px-2.5 py-1.5">⚠️ AMARAN: ${tindih.peratus}% Hampir Sama dengan Soalan #${tindih.indeks} dalam Set (${tindih.sebab})</div>` : ''}
        <div class="flex justify-between items-center text-[10px] font-bold text-slate-500">
          <span>${s.topik} • Aras: <strong>${s.aras_jsu}</strong> • ${s.jenis_soalan} (${s.markah_soalan}m)</span>
          <button type="button" onclick="padamDariBank('${s.id}')" class="text-red-500 hover:underline">Padam</button>
        </div>
        <p class="font-bold text-slate-900 leading-relaxed">${s.teks_soalan}</p>
        ${s.imej_soalan_url ? `<img src="${s.imej_soalan_url}" class="h-24 object-contain border rounded bg-white p-1">` : ''}
        ${s.jenis_soalan === 'MCQ' ? `
          <div class="grid sm:grid-cols-2 gap-1 text-[11px] text-slate-600">
            <span class="${s.jawapan_betul==='A'?'font-extrabold text-emerald-700':''}">A. ${s.pilihan_a}</span>
            <span class="${s.jawapan_betul==='B'?'font-extrabold text-emerald-700':''}">B. ${s.pilihan_b}</span>
            <span class="${s.jawapan_betul==='C'?'font-extrabold text-emerald-700':''}">C. ${s.pilihan_c}</span>
            <span class="${s.jawapan_betul==='D'?'font-extrabold text-emerald-700':''}">D. ${s.pilihan_d}</span>
          </div>` : `<p class="text-[11px] text-purple-800 bg-purple-50 rounded px-2 py-1"><strong>Skema/Rubrik:</strong> ${s.skema_rubrik || '-'}</p>`}
        <div class="flex flex-wrap items-center gap-2 pt-1">
          ${butangAksi}
          <button type="button" onclick="janaVariasiUlanganAI('${s.id}')" class="bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-[11px] font-bold px-2.5 py-1.5 rounded-lg">✨ Jana Variasi Ulangan</button>
          <button type="button" onclick="bukaModalSoalanManual('${s.id}')" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold px-2.5 py-1.5 rounded-lg">✏️ Sunting</button>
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
  const btnSesi = document.getElementById('btn-mulakan-sesi-studio');

  if (!k) {
    soalanBakulSemasa = [];
    const def = DEFINISI_ELEMEN.find(e => e.kod === kodEl);
    document.getElementById('set-masa-minit').value = def?.masaLalai || 45;
    document.getElementById('set-pin-sesi').value = Math.floor(1000 + Math.random() * 9000);
    if (btnSesi) btnSesi.innerText = '▶️ Mulakan Sesi Penilaian';
    lukisBakulSet();
    lukisKolamBank();
    return;
  }

  document.getElementById('set-masa-minit').value = k.masa_minit || 45;
  document.getElementById('set-pin-sesi').value = k.pin_sesi || '';
  if (btnSesi) btnSesi.innerText = k.aktif ? `🟢 Sesi Aktif (PIN: ${k.pin_sesi})` : '▶️ Mulakan Sesi Penilaian';

  const { data } = await db.from('soalan').select('*').eq('kertas_id', k.id).order('no_soalan');
  soalanBakulSemasa = data || [];
  kiraanSoalanKertas[k.id] = soalanBakulSemasa.length;
  lukisBakulSet();
  lukisKolamBank();
  kemaskiniBarAliran6Langkah();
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
    bekas.innerHTML = `<p class="text-xs text-slate-400 italic text-center py-6 border border-dashed rounded-xl">Set penilaian ini masih kosong. Tambah soalan atau klik "+ Masuk Set" dari sebelah kiri.</p>`;
    return;
  }
  bekas.innerHTML = soalanBakulSemasa.map((s, idx) => `
    <div class="border rounded-xl p-2.5 bg-slate-50 flex justify-between items-start gap-2 text-xs">
      <div><span class="font-extrabold">${idx + 1}.</span> ${s.teks_soalan} <span class="text-[10px] font-bold text-indigo-700">(${s.jenis_soalan || 'MCQ'} • ${s.markah_soalan || 1}m)</span></div>
      <button type="button" onclick="keluarkanDariBakul('${s.id}')" class="text-red-500 font-bold px-1.5">✕</button>
    </div>`).join('');
}

async function masukkanKeBakulSet(bankId) {
  const sBank = kolamBankSemasa.find(x => x.id === bankId);
  if (!sBank) return;
  const semak = cariPertindihanTertinggi(sBank, soalanBakulSemasa);
  if (semak.peratus >= 68) return alert(`Disekat: Soalan ini ${semak.peratus}% hampir sama dengan Soalan #${semak.indeks} dalam set.`);

  try {
    const kodEl = document.getElementById('pilih-bakul-elemen').value;
    const kertas = await pastikanKertasElemenWujud(kodEl);
    const { error } = await db.from('soalan').insert([{
      kertas_id: kertas.id, no_soalan: soalanBakulSemasa.length + 1, jenis_soalan: sBank.jenis_soalan,
      teks_soalan: sBank.teks_soalan, imej_soalan_url: sBank.imej_soalan_url,
      pilihan_a: sBank.pilihan_a, pilihan_b: sBank.pilihan_b, pilihan_c: sBank.pilihan_c, pilihan_d: sBank.pilihan_d,
      jawapan_betul: sBank.jawapan_betul, markah_soalan: sBank.markah_soalan, skema_rubrik: sBank.skema_rubrik,
      bank_soalan_id: sBank.id, kumpulan_variasi_id: sBank.kumpulan_variasi_id, aras_jsu: sBank.aras_jsu, topik: sBank.topik
    }]);
    if (error) throw new Error(error.message);
    await tukarBakulElemen();
  } catch (e) {
    alert('Gagal memasukkan soalan ke dalam set: ' + e.message);
  }
}

async function keluarkanDariBakul(soalanSetId) {
  await db.from('soalan').delete().eq('id', soalanSetId);
  await tukarBakulElemen();
}

async function autoPilihIkutJsu() {
  const bilSasaran = parseInt(prompt('Bilangan soalan untuk dipilih automatik mengikut JSU (50% Mudah, 30% Sederhana, 20% Sukar):', '10'));
  if (!bilSasaran || bilSasaran < 1) return;
  const sasaran = { MUDAH: Math.round(bilSasaran * 0.5), SEDERHANA: Math.round(bilSasaran * 0.3), SUKAR: Math.max(1, bilSasaran - Math.round(bilSasaran * 0.8)) };
  const senaraiSementara = [...soalanBakulSemasa], untukDimasuk = [];
  ['MUDAH', 'SEDERHANA', 'SUKAR'].forEach(aras => {
    let kira = 0;
    for (const c of kolamBankSemasa.filter(b => b.aras_jsu === aras && !senaraiSementara.some(s => s.bank_soalan_id === b.id))) {
      if (kira >= sasaran[aras]) break;
      if (cariPertindihanTertinggi(c, senaraiSementara).peratus < 68) { senaraiSementara.push(c); untukDimasuk.push(c); kira++; }
    }
  });
  if (!untukDimasuk.length) return alert('Tiada soalan tambahan bebas pertindihan ditemui dalam Bank Soalan.');
  for (const item of untukDimasuk) await masukkanKeBakulSet(item.id);
}

async function simpanTetapanBakulSet() {
  const kodEl = document.getElementById('pilih-bakul-elemen').value;
  try {
    const kertas = await pastikanKertasElemenWujud(kodEl);
    const masa = parseInt(document.getElementById('set-masa-minit').value) || 45;
    const pin = document.getElementById('set-pin-sesi').value.trim().toUpperCase() || null;
    const { error } = await db.from('kertas_penilaian').update({ masa_minit: masa, pin_sesi: pin }).eq('id', kertas.id);
    if (error) throw new Error(error.message);
    kertasMengikutElemen[kodEl] = { ...kertas, masa_minit: masa, pin_sesi: pin };
    alert('✓ Tetapan draf set penilaian disimpan!');
  } catch (e) {
    alert('Ralat menyimpan set: ' + e.message);
  }
}

async function auditKualitiSetAI() {
  if (soalanBakulSemasa.length < 2) return alert('Masukkan sekurang-kurangnya 2 soalan ke dalam set dahulu.');
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Kunci Gemini AI belum disimpan oleh CPKK.');
  const btn = document.getElementById('btn-audit-ai');
  btn.disabled = true; btn.innerText = '⏳ Mengaudit...';
  try {
    const ringkasan = soalanBakulSemasa.map((s, i) => `#${i + 1} [ID:${s.id}]: ${s.teks_soalan} | A:${s.pilihan_a || '-'} B:${s.pilihan_b || '-'} C:${s.pilihan_c || '-'} D:${s.pilihan_d || '-'}`).join('\n');
    const prompt = `Semak senarai soalan ujian ini untuk mengesan MAKSUD_BERTINDIH atau BOCOR_PETUNJUK (clueing):\n${ringkasan}\nPulangkan JSON sahaja: {"isu": [{"jenis": "BOCOR_PETUNJUK", "nombor_terlibat": [1, 2], "soalan_id_diganti": "uuid", "penerangan": "penjelasan Bahasa Melayu"}]}`;
    const data = JSON.parse(await panggilGemini(apiKey, [{ text: prompt }], true));
    const isuList = data.isu || [];
    const kotak = document.getElementById('kotak-hasil-audit-ai');
    kotak.classList.remove('hidden');
    kotak.innerHTML = !isuList.length
      ? `<p class="text-emerald-800 font-extrabold">✅ Audit AI Lulus Bersih: Tiada soalan bertindih maksud atau bocor petunjuk jawapan!</p>`
      : isuList.map(isu => `<div class="bg-white border border-purple-200 rounded-lg p-2.5 space-y-1"><p class="font-extrabold text-purple-900">⚠️ ${isu.jenis}: Soalan #${(isu.nombor_terlibat || []).join(' & #')}</p><p>${isu.penerangan}</p>${isu.soalan_id_diganti ? `<button type="button" onclick="gantiSoalanSetara('${isu.soalan_id_diganti}')" class="bg-purple-700 text-white text-[11px] font-bold px-3 py-1 rounded-lg">🔄 Ganti Soalan Setara</button>` : ''}</div>`).join('');
  } catch (e) {
    alert('Ralat Audit AI: ' + e.message);
  } finally {
    btn.disabled = false; btn.innerText = '🛡️ Audit Petunjuk AI';
  }
}

async function gantiSoalanSetara(soalanSetId) {
  const asal = soalanBakulSemasa.find(s => s.id === soalanSetId);
  if (!asal) return;
  const bakiSet = soalanBakulSemasa.filter(s => s.id !== soalanSetId);
  const pengganti = kolamBankSemasa.find(b => b.id !== asal.bank_soalan_id && b.jenis_soalan === asal.jenis_soalan && cariPertindihanTertinggi(b, bakiSet).peratus < 65);
  if (!pengganti) return alert('Tiada soalan pengganti setara ditemui dalam Bank Soalan.');
  await db.from('soalan').delete().eq('id', soalanSetId);
  await tukarBakulElemen();
  await masukkanKeBakulSet(pengganti.id);
}

// TAMBAH MANUAL & AI GENERATOR SOALAN
function bukaModalSoalanManual(bankId = null) {
  idSuntingBank = bankId;
  const s = bankId ? kolamBankSemasa.find(x => x.id === bankId) : null;
  document.getElementById('tajuk-modal-soalan').innerText = s ? '✏️ Sunting Soalan Bank' : '➕ Tambah Soalan Baharu';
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
  document.getElementById('chk-terus-masuk-set').checked = !s;
  document.getElementById('amaran-taip-bertindih').classList.add('hidden');
  tukarBentukJawapanModal();
  document.getElementById('modal-soalan-bank').classList.remove('hidden');
}

function tukarBentukJawapanModal() {
  const j = document.getElementById('inp-bank-jenis').value;
  document.getElementById('ruang-modal-mcq').classList.toggle('hidden', j !== 'MCQ');
  document.getElementById('ruang-modal-rubrik').classList.toggle('hidden', j === 'MCQ');
}

function semakPertindihanSemasaMenaip() {
  const calon = {
    teks_soalan: document.getElementById('inp-bank-teks').value,
    pilihan_a: document.getElementById('inp-bank-a').value, pilihan_b: document.getElementById('inp-bank-b').value,
    pilihan_c: document.getElementById('inp-bank-c').value, pilihan_d: document.getElementById('inp-bank-d').value
  };
  const amaran = document.getElementById('amaran-taip-bertindih');
  if (calon.teks_soalan.trim().length < 12) { amaran.classList.add('hidden'); return; }
  const maks = cariPertindihanTertinggi(calon, kolamBankSemasa, idSuntingBank);
  if (maks.peratus >= 68) {
    amaran.classList.remove('hidden');
    amaran.innerText = `⚠️ ${maks.peratus}% hampir sama dengan soalan sedia ada: "${maks.soalan.teks_soalan.slice(0, 90)}..."`;
  } else amaran.classList.add('hidden');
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
    catch (e) { btn.disabled = false; btn.innerText = '💾 Simpan Soalan'; return alert('Gagal muat naik rajah: ' + e.message); }
  }

  const dataSimpan = {
    imej_soalan_url: urlRajah, kod_subjek: agihanAktif.kod_subjek,
    topik: document.getElementById('inp-bank-topik').value.trim() || 'Topik 1',
    aras_jsu: document.getElementById('inp-bank-aras').value, jenis_soalan: jenis, teks_soalan: teks,
    pilihan_a: jenis === 'MCQ' ? document.getElementById('inp-bank-a').value.trim() : null,
    pilihan_b: jenis === 'MCQ' ? document.getElementById('inp-bank-b').value.trim() : null,
    pilihan_c: jenis === 'MCQ' ? document.getElementById('inp-bank-c').value.trim() : null,
    pilihan_d: jenis === 'MCQ' ? document.getElementById('inp-bank-d').value.trim() : null,
    jawapan_betul: jenis === 'MCQ' ? document.getElementById('inp-bank-betul').value : null,
    markah_soalan: parseFloat(document.getElementById('inp-bank-markah').value) || 1,
    skema_rubrik: jenis !== 'MCQ' ? document.getElementById('inp-bank-rubrik').value.trim() : null,
    dicipta_oleh: profilPegawai.id
  };

  let bankBaruId = idSuntingBank;
  if (idSuntingBank) {
    const { error } = await db.from('bank_soalan').update(dataSimpan).eq('id', idSuntingBank);
    if (error) { btn.disabled = false; btn.innerText = '💾 Simpan Soalan'; return alert(error.message); }
  } else {
    const { data, error } = await db.from('bank_soalan').insert([dataSimpan]).select().single();
    if (error) { btn.disabled = false; btn.innerText = '💾 Simpan Soalan'; return alert(error.message); }
    bankBaruId = data.id;
  }

  btn.disabled = false; btn.innerText = '💾 Simpan Soalan';
  const masukTerus = document.getElementById('chk-terus-masuk-set').checked && !idSuntingBank;
  tutupModal('modal-soalan-bank');
  await muatKolamBankInduk();
  if (masukTerus && bankBaruId) await masukkanKeBakulSet(bankBaruId);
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
    const prompt = `Bina SATU (1) variasi soalan kembar setara untuk stok Ulangan bagi subjek ${agihanAktif.kod_subjek}. Ubah ayat/situasi tetapi kekalkan konsep dan aras.\nSoalan Asal: ${JSON.stringify(asal)}\nPulangkan JSON: teks_soalan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, jawapan_betul, skema_rubrik.`;
    const v = JSON.parse(await panggilGemini(apiKey, [{ text: prompt }], true));
    const { error } = await db.from('bank_soalan').insert([{
      kod_subjek: asal.kod_subjek, topik: `${asal.topik} (Variasi Ulangan)`, aras_jsu: asal.aras_jsu, jenis_soalan: asal.jenis_soalan,
      teks_soalan: v.teks_soalan || asal.teks_soalan,
      pilihan_a: asal.jenis_soalan === 'MCQ' ? v.pilihan_a : null, pilihan_b: asal.jenis_soalan === 'MCQ' ? v.pilihan_b : null,
      pilihan_c: asal.jenis_soalan === 'MCQ' ? v.pilihan_c : null, pilihan_d: asal.jenis_soalan === 'MCQ' ? v.pilihan_d : null,
      jawapan_betul: asal.jenis_soalan === 'MCQ' ? (v.jawapan_betul || asal.jawapan_betul) : null,
      markah_soalan: asal.markah_soalan, skema_rubrik: asal.jenis_soalan !== 'MCQ' ? (v.skema_rubrik || asal.skema_rubrik) : null,
      kumpulan_variasi_id: asal.kumpulan_variasi_id, dicipta_oleh: profilPegawai.id
    }]);
    if (error) throw new Error(error.message);
    await muatKolamBankInduk();
    alert('✨ Variasi soalan Ulangan berjaya dijana & dikunci di bawah keluarga variasi yang sama!');
  } catch (e) {
    alert('Gagal menjana variasi: ' + e.message);
  }
}

function bukaModalAiNota() {
  document.getElementById('tajuk-modal-ai-bank').innerText = '✨ Jana Soalan daripada Nota Kuliah / Kertas Penerangan (WIM)';
  document.getElementById('inp-ai-arahan').value = 'Bina 5 soalan MCQ dan 1 soalan tulisan pendek berserta skema jawapan';
  document.getElementById('ruang-tampal-word-bank').classList.add('hidden');
  document.getElementById('pratonton-draf-ai-bank').classList.add('hidden');
  document.getElementById('modal-ai-bank').classList.remove('hidden');
}

function bukaModalImportLama() {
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
  if (!files.length && !teksWord) return alert('Pilih fail PDF/Gambar atau tampal teks soalan.');

  const btn = document.getElementById('btn-proses-ai-bank');
  btn.disabled = true; btn.innerText = '⏳ Gemini AI sedang memproses...';
  try {
    const mula = parseInt(document.getElementById('inp-ai-mula').value) || 1;
    const akhir = parseInt(document.getElementById('inp-ai-akhir').value) || 3;
    const parts = files.length ? await failKePartsImej(files, mula, akhir) : [];
    const topik = document.getElementById('inp-ai-topik').value.trim() || 'Topik 1';
    const arahan = document.getElementById('inp-ai-arahan').value.trim();

    parts.push({
      text: `Subjek: ${agihanAktif.kod_subjek} (${agihanAktif.nama_subjek}). Topik: ${topik}. Tugas: ${arahan}.\n${teksWord ? 'Teks:\n' + teksWord : ''}\nPulangkan JSON Array sahaja dengan medan: topik, aras_jsu ("MUDAH"|"SEDERHANA"|"SUKAR"), jenis_soalan ("MCQ"|"STRUKTUR_TEKS"|"LUKISAN_KANVAS"|"TULISAN_GAMBAR"), teks_soalan, pilihan_a, pilihan_b, pilihan_c, pilihan_d, jawapan_betul, markah_soalan, skema_rubrik.`
    });

    const parsed = JSON.parse(await panggilGemini(apiKey, parts, true));
    drafAiBank = Array.isArray(parsed) ? parsed : (parsed.soalan || []);
    if (!drafAiBank.length) throw new Error('Tiada soalan berjaya dihasilkan.');

    const bekas = document.getElementById('pratonton-draf-ai-bank');
    bekas.classList.remove('hidden');
    bekas.innerHTML = `
      <div class="flex justify-between items-center">
        <p class="text-xs font-extrabold text-purple-950">${drafAiBank.length} Draf Soalan Sedia Disimpan:</p>
        <button type="button" onclick="simpanSemuaDrafAiKeBank()" class="bg-emerald-600 text-white text-xs font-extrabold px-4 py-2 rounded-xl shadow">💾 Simpan Semua ke Bank Soalan</button>
      </div>
      <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
        ${drafAiBank.map((d, i) => {
          const tindih = cariPertindihanTertinggi(d, kolamBankSemasa);
          return `<div class="border rounded-xl p-2.5 text-xs ${tindih.peratus >= 68 ? 'bg-red-50 border-red-300' : 'bg-slate-50'}"><div class="flex justify-between font-bold"><span>#${i + 1} [${d.aras_jsu || 'SEDERHANA'} • ${d.jenis_soalan || 'MCQ'}]</span>${tindih.peratus >= 68 ? `<span class="text-red-700">⚠️ ${tindih.peratus}% Sama</span>` : `<span class="text-emerald-700">✓ Unik</span>`}</div><p class="mt-1">${d.teks_soalan}</p></div>`;
        }).join('')}
      </div>`;
  } catch (e) {
    alert('Ralat AI: ' + e.message);
  } finally {
    btn.disabled = false; btn.innerText = '🤖 Proses dengan Gemini AI Sekarang';
  }
}

async function simpanSemuaDrafAiKeBank() {
  if (!drafAiBank.length) return;
  const baris = drafAiBank.map(d => ({
    kod_subjek: agihanAktif.kod_subjek, topik: d.topik || 'Topik 1', aras_jsu: d.aras_jsu || 'SEDERHANA',
    jenis_soalan: d.jenis_soalan || 'MCQ', teks_soalan: d.teks_soalan || '-',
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
// MEJA SEMAKAN AI (PS) & VERIFIKASI KEDUA (PVS)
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
        <button type="button" onclick="bukaSkripCalon('${r.id}')" class="bg-blue-800 hover:bg-blue-900 text-white font-bold px-3.5 py-2 rounded-xl">🔍 Buka Skrip &amp; Semak AI</button>
      </div>`;
  }).join('');
}

async function bukaSkripCalon(rekodId) {
  if (!profilPegawai?.url_tandatangan) {
    alert('Sila simpan Tandatangan Digital anda pada tab Profil terlebih dahulu.');
    tukarTabUtama('profil');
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
    <div class="flex justify-between items-center border-b pb-3">
      <div><h4 class="font-extrabold text-sm text-slate-900">${rekodSkripAktif.nama_calon} (${rekodSkripAktif.no_kp})</h4><p class="text-xs text-slate-500">${rekodSkripAktif.kertas_penilaian?.nama_unit || ''}</p></div>
      <button type="button" onclick="document.getElementById('kotak-skrip-individu').classList.add('hidden')" class="text-xs font-bold text-slate-500">✕ Tutup</button>
    </div>
    <div class="space-y-3">
      ${jawapanSkripAktif.map((j, i) => {
        const s = j.soalan || {}, jenis = s.jenis_soalan || 'MCQ', mPenuh = parseFloat(s.markah_soalan) || 1;
        if (jenis === 'MCQ') {
          return `<div class="border rounded-xl p-3 text-xs ${j.adalah_betul ? 'bg-emerald-50/40' : 'bg-red-50/40'}"><p class="font-bold">${i + 1}. ${s.teks_soalan}</p><p class="mt-1">Jawapan Pelajar: <strong>${j.jawapan_dipilih || '-'}</strong> • ${j.adalah_betul ? `✓ Betul (${mPenuh}m)` : `✗ Salah (Skema: ${s.jawapan_betul})`}</p></div>`;
        }
        return `
          <div class="border-2 border-purple-200 rounded-xl p-4 space-y-2.5 text-xs bg-white">
            <div class="flex justify-between font-bold"><span>${i + 1}. ${s.teks_soalan}</span><span class="text-purple-800">Maks: ${mPenuh}m</span></div>
            <p class="bg-slate-50 border rounded p-2 text-slate-600"><strong>Skema / Rubrik:</strong> ${s.skema_rubrik || '-'}</p>
            ${j.jawapan_imej_url ? (j.jawapan_imej_url.endsWith('.pdf') ? `<a href="${j.jawapan_imej_url}" target="_blank" class="inline-block bg-blue-50 text-blue-800 border border-blue-200 font-bold px-3 py-1.5 rounded-lg">📄 Buka Laporan PDF Pelajar ↗</a>` : `<img src="${j.jawapan_imej_url}" class="max-h-72 rounded-lg border p-1 bg-white object-contain">`) : ''}
            ${j.jawapan_teks ? `<div class="p-3 bg-slate-50 border rounded-lg whitespace-pre-line">${j.jawapan_teks}</div>` : ''}
            <div id="hasil_ai_jaw_${j.id}" class="${j.ai_ulasan ? '' : 'hidden'} p-2.5 bg-purple-50 border border-purple-200 rounded-lg text-purple-950"><strong>🤖 Cadangan AI:</strong> ${j.ai_ulasan || ''} (${j.ai_cadangan_markah ?? '-'} / ${mPenuh}m)</div>
            <div class="grid sm:grid-cols-4 gap-2 items-end pt-2 border-t">
              <div><label class="block text-[10px] font-bold text-slate-500">Markah (/${mPenuh})</label><input type="number" id="m_jaw_${j.id}" value="${j.markah_diperoleh ?? 0}" min="0" max="${mPenuh}" step="0.5" ${bolehEditPs ? '' : 'disabled'} class="w-full border-2 border-emerald-400 rounded-lg px-2.5 py-1.5 font-extrabold"></div>
              <div class="sm:col-span-2"><label class="block text-[10px] font-bold text-slate-500">Ulasan Pemeriksa</label><input type="text" id="u_jaw_${j.id}" value="${(j.ulasan_ps || '').replace(/"/g, '&quot;')}" ${bolehEditPs ? '' : 'disabled'} class="w-full border rounded-lg px-2.5 py-1.5"></div>
              <div>${bolehEditPs ? `<button type="button" id="btn_ai_jaw_${j.id}" onclick="jalankanSemakanAiJawapan('${j.id}')" class="w-full bg-purple-700 text-white font-bold py-1.5 rounded-lg">🤖 Semak AI</button>` : ''}</div>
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
    const s = j.soalan || {}, mPenuh = parseFloat(s.markah_soalan) || 1, parts = [];
    if (j.jawapan_imej_url) {
      const res = await fetch(j.jawapan_imej_url);
      const blob = await res.blob();
      const failObj = new File([blob], j.jawapan_imej_url.endsWith('.pdf') ? 'laporan.pdf' : 'jawapan.jpg', { type: blob.type });
      parts.push(...(await failKePartsImej([failObj], 1, 4)));
    }
    parts.push({ text: `Semak jawapan pelajar berpandukan skema pengajar.\nSoalan: ${s.teks_soalan}\nMarkah Penuh: ${mPenuh}\nSkema: ${s.skema_rubrik || '-'}\nJawapan Teks: ${j.jawapan_teks || '-'}\nPulangkan JSON sahaja: {"transkripsi": "ringkasan isi/lakaran", "cadangan_markah": nombor, "ulasan": "ulasan ringkas Bahasa Melayu"}` });
    const h = JSON.parse(await panggilGemini(apiKey, parts, true));
    const markahCadang = Math.min(mPenuh, Math.max(0, parseFloat(h.cadangan_markah) || 0));
    j.ai_transkripsi = h.transkripsi || ''; j.ai_cadangan_markah = markahCadang; j.ai_ulasan = h.ulasan || '';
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
    const s = j.soalan || {}, mP = parseFloat(s.markah_soalan) || 1;
    penuh += mP;
    if ((s.jenis_soalan || 'MCQ') === 'MCQ') dapat += j.adalah_betul ? mP : 0;
    else {
      const m = Math.min(mP, Math.max(0, parseFloat(document.getElementById(`m_jaw_${j.id}`).value) || 0));
      const u = document.getElementById(`u_jaw_${j.id}`).value.trim() || null;
      dapat += m;
      await db.from('jawapan_calon').update({ markah_diperoleh: m, adalah_betul: m >= mP * 0.5, ulasan_ps: u, ai_transkripsi: j.ai_transkripsi || null, ai_cadangan_markah: j.ai_cadangan_markah ?? null, ai_ulasan: j.ai_ulasan || null, telah_disemak_ps: true }).eq('id', j.id);
    }
  }
  const peratus = penuh > 0 ? ((dapat / penuh) * 100).toFixed(2) : '0.00';
  const lulus = parseFloat(peratus) >= (rekodSkripAktif.kertas_penilaian?.markah_lulus_peratus || 50);
  const { error } = await db.from('rekod_calon').update({ markah_betul: Math.round(dapat), jumlah_markah: Math.round(penuh), peratus, keputusan: lulus ? 'LULUS' : 'GAGAL', perlu_semakan_manual: false, pp_id: profilPegawai.id, ulasan_pp: lulus ? 'DISEMAK & LULUS' : 'ULANG NILAI', tarikh_sahkan_pp: new Date().toISOString(), status: 'DISAHKAN_PP' }).eq('id', rekodSkripAktif.id);
  if (error) return alert('Ralat pengesahan PS: ' + error.message);
  document.getElementById('kotak-skrip-individu').classList.add('hidden');
  await muatDataPenuhRuangSubjek();
  muatSenaraiUntukSemakan();
}

async function simpanVerifikasiPvs() {
  const { error } = await db.from('rekod_calon').update({ ppd_id: profilPegawai.id, tarikh_sahkan_ppd: new Date().toISOString(), status: 'DISAHKAN_PPD' }).eq('id', rekodSkripAktif.id);
  if (error) return alert('Ralat verifikasi PVS: ' + error.message);
  document.getElementById('kotak-skrip-individu').classList.add('hidden');
  await muatDataPenuhRuangSubjek();
  muatSenaraiUntukSemakan();
  alert('✓ Verifikasi PVS selesai! Kertas telah dilepaskan ke Peti Kertas Disahkan pelajar.');
}

// ============================================================================
// TAKWIM, CUTI & PEMBANTU GEMINI AI
// ============================================================================
function lukisPilCuti() {
  const cuti = takwimSemasa?.senarai_cuti || [];
  const bekas = document.getElementById('senarai-pil-cuti');
  if (!bekas) return;
  bekas.innerHTML = cuti.length
    ? cuti.map((c, idx) => `<span class="inline-flex items-center gap-1.5 bg-white border border-amber-300 text-amber-900 text-[11px] font-bold px-2.5 py-1 rounded-full">🏖️ ${c.tarikh}: ${c.nama} <button type="button" onclick="buangCuti(${idx})" class="text-red-600 font-extrabold">&times;</button></span>`).join('')
    : `<span class="text-xs text-slate-400 italic">Tiada cuti umum direkodkan.</span>`;
}

async function tambahCutiManual() {
  const t = document.getElementById('input-tarikh-cuti').value;
  const n = document.getElementById('input-nama-cuti').value.trim() || 'Cuti Umum';
  if (!t) return alert('Pilih tarikh cuti dahulu.');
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
  if (!mula) return alert('Tetapkan Tarikh Isnin Minggu 1.');
  const { error } = await db.from('takwim_semester').upsert([{ nama_sesi: 'SESI SEMASA', label_sesi: label, tarikh_mula: mula, jumlah_minggu: 20, senarai_cuti: takwimSemasa?.senarai_cuti || [], aktif: true, updated_at: new Date().toISOString() }], { onConflict: 'nama_sesi' });
  if (error) return alert(error.message);
  takwimSemasa.label_sesi = label; takwimSemasa.tarikh_mula = mula;
  kemaskiniHeaderMingguTakwim();
  if (paparNotis) alert('✓ Takwim 20 Minggu dikemas kini!');
}

async function ekstrakCutiKalendarAI(ev) {
  const fail = ev.target.files?.[0];
  if (!fail) return;
  const apiKey = await ambilKunciGemini();
  if (!apiKey) return alert('Simpan Kunci Gemini AI dahulu.');
  try {
    const parts = await failKePartsImej([fail], 1, 3);
    parts.push({ text: 'Ekstrak tarikh cuti umum / cuti semester kepada JSON Array: [{"tarikh": "YYYY-MM-DD", "nama": "Nama Cuti"}]' });
    const senarai = JSON.parse(await panggilGemini(apiKey, parts, true));
    if (Array.isArray(senarai) && senarai.length) {
      takwimSemasa.senarai_cuti = [...(takwimSemasa.senarai_cuti || []), ...senarai];
      lukisPilCuti();
      await simpanTakwimSemester(false);
      alert(`✓ ${senarai.length} tarikh cuti diekstrak!`);
    }
  } catch (e) { alert('Ralat AI: ' + e.message); }
}

async function ambilKunciGemini() {
  const { data } = await db.from('tetapan_ai').select('nilai').eq('kunci', 'gemini_api_key').maybeSingle();
  return data?.nilai?.trim() || '';
}

async function simpanKunciGeminiCpkk() {
  const k = document.getElementById('cpkk-input-gemini').value.trim();
  if (!k) return alert('Sila tampal kunci Gemini API.');
  const { error } = await db.from('tetapan_ai').upsert([{ kunci: 'gemini_api_key', nilai: k, updated_at: new Date().toISOString() }], { onConflict: 'kunci' });
  if (error) return alert('Gagal menyimpan kunci AI: ' + error.message);
  document.getElementById('status-kunci-cpkk').innerText = `✓ Kunci AI aktif tersimpan (...${k.slice(-4)})`;
  alert('✓ Kunci Gemini AI disimpan!');
}

async function panggilGemini(apiKey, parts, jsonMode = false) {
  const modelList = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  let ralat = '';
  for (const m of modelList) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: jsonMode ? { responseMimeType: 'application/json', temperature: 0.15 } : { temperature: 0.2 } })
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
        await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      const pdf = await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      const m = Math.max(1, halMula), a = Math.min(pdf.numPages, Math.min(halAkhir, m + 4));
      for (let p = m; p <= a; p++) {
        const pg = await pdf.getPage(p), vp = pg.getViewport({ scale: 1.5 });
        const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
        parts.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.8).split(',')[1] } });
      }
    } else {
      const bmp = await createImageBitmap(f), sk = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sk); c.height = Math.round(bmp.height * sk);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      parts.push({ inlineData: { mimeType: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.82).split(',')[1] } });
    }
  }
  return parts;
}

async function muatNaikRajahBank(fail) {
  const bmp = await createImageBitmap(fail), sk = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * sk); c.height = Math.round(bmp.height * sk);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.78));
  const laluan = `rajah_soalan/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await db.storage.from('evidens-sas').upload(laluan, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error(error.message);
  return db.storage.from('evidens-sas').getPublicUrl(laluan).data.publicUrl;
}

mulakanPortalPengajar();
