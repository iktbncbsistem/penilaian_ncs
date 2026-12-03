// ============================================================================
// MODUL SAMBUNGAN SAS FASA 2: SUBJEK UMUM KBS, BANK SOALAN PS & PEMBANTU AI
// Fail: sas-kbs-ai.js
// ============================================================================

let senaraiSubjekUmum = [];
let setPenilaianSemasa = [];
let kertasBankAktif = null;
let soalanDalamSet = [];
let drafEkstrakSoalan = [];
let kbsSudahDiinisialisasi = false;

// 1. SUNTIK ANTARAMUKA (TAB BANK SOALAN, MODAL KUNCI AI & PILIHAN PS/PVS)
function suntikAntaramukaKbsAi() {
  const btnCalon = document.getElementById('tab-btn-calon');
  const btnTt = document.getElementById('tab-btn-tt');

  if (btnCalon && !document.getElementById('tab-btn-bank')) {
    const btnBank = document.createElement('button');
    btnBank.id = 'tab-btn-bank';
    btnBank.type = 'button';
    btnBank.onclick = () => tukarTabPegawai('bank');
    btnBank.className = 'hidden bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-4 py-2 rounded-lg transition';
    btnBank.innerHTML = '📝 Bank Soalan &amp; AI';
    btnCalon.insertAdjacentElement('afterend', btnBank);
  }

  if (btnTt && !document.getElementById('tab-btn-ai')) {
    const btnAi = document.createElement('button');
    btnAi.id = 'tab-btn-ai';
    btnAi.type = 'button';
    btnAi.onclick = bukaModalTetapanAi;
    btnAi.className = 'hidden bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold px-3.5 py-2 rounded-lg transition';
    btnAi.innerHTML = '🤖 Kunci AI';
    btnTt.insertAdjacentElement('beforebegin', btnAi);
  }

  const selJawatan = document.getElementById('peg-jawatan');
  if (selJawatan && !selJawatan.querySelector('option[value="PS"]')) {
    selJawatan.insertAdjacentHTML('afterbegin', `
      <option value="PS">PS (Pengajar Subjek Umum)</option>
      <option value="PVS">PVS (Pegawai Verifikasi Subjek)</option>
    `);
    selJawatan.addEventListener('change', kemaskiniKotakSubjekPegawai);
  }

  const kadAksesAtas = document.querySelector('#panel-akses > div:first-child');
  if (kadAksesAtas && !document.getElementById('kotak-pilih-subjek-pegawai')) {
    kadAksesAtas.insertAdjacentHTML('beforeend', `
      <div id="kotak-pilih-subjek-pegawai" class="mt-3 pt-3 border-t border-slate-200">
        <label class="block text-xs font-bold text-slate-700 mb-2">📌 Tandakan Subjek Umum Pegangan (Khusus untuk PS &amp; PVS):</label>
        <div id="senarai-checkbox-subjek" class="grid sm:grid-cols-3 gap-2 text-xs"></div>
      </div>
    `);
  }

  const skrinPegawai = document.getElementById('skrin-pegawai');
  if (skrinPegawai && !document.getElementById('panel-bank')) {
    skrinPegawai.insertAdjacentHTML('beforeend', `
      <div id="panel-bank" class="hidden space-y-6">
        <!-- Bahagian Atas: Pilih Subjek & Cipta Set Penilaian -->
        <div class="bg-white rounded-2xl shadow-sm p-6 space-y-4 border-t-4 border-indigo-700">
          <div class="flex flex-wrap justify-between items-center gap-3 border-b pb-3">
            <div>
              <h3 class="font-bold text-base text-slate-900">📝 Pengurusan Set Penilaian &amp; Bank Soalan (Subjek Umum KBS)</h3>
              <p class="text-xs text-slate-500">Urus Kuiz, Tugasan &amp; Ujian Teori berserta Kod PIN Sesi dan soalan pelbagai mod (Objektif, Teks, Lukisan &amp; Tulisan Tangan).</p>
            </div>
            <div class="w-full sm:w-72">
              <label class="block text-[11px] font-bold text-indigo-800 uppercase mb-1">Subjek Umum Sem 1</label>
              <select id="bank-pilih-subjek" onchange="muatSetMengikutSubjek()" class="w-full border-2 border-indigo-200 rounded-xl px-3 py-2 text-xs font-bold bg-indigo-50/40 focus:outline-none focus:border-indigo-600"></select>
            </div>
          </div>

          <!-- Borang Cipta Set Baharu -->
          <div class="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p class="text-xs font-bold text-slate-700 mb-3">➕ Cipta Set Penilaian Baharu bagi Subjek Ini</p>
            <div class="grid sm:grid-cols-6 gap-3 items-end">
              <div>
                <label class="block text-[11px] font-semibold text-slate-500 mb-1">Elemen</label>
                <select id="baru-jenis-elemen" class="w-full border rounded-lg px-2.5 py-2 text-xs font-bold bg-white">
                  <option value="KUIZ">Kuiz</option>
                  <option value="TUGASAN">Tugasan</option>
                  <option value="UJIAN_TEORI">Ujian Teori</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-500 mb-1">Set Ke-</label>
                <input type="number" id="baru-no-set" value="1" min="1" max="10" class="w-full border rounded-lg px-2.5 py-2 text-xs font-bold bg-white">
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[11px] font-semibold text-slate-500 mb-1">Tajuk / Topik Set Penilaian</label>
                <input type="text" id="baru-tajuk-set" placeholder="Contoh: Asas Perkakasan & Sistem" class="w-full border rounded-lg px-3 py-2 text-xs uppercase bg-white">
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-500 mb-1">Masa (Minit)</label>
                <input type="number" id="baru-masa-set" value="30" min="5" max="180" class="w-full border rounded-lg px-2.5 py-2 text-xs bg-white">
              </div>
              <div>
                <button type="button" onclick="ciptaSetPenilaian()" class="w-full bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold py-2 px-3 rounded-lg shadow transition">
                  + Tambah Set
                </button>
              </div>
            </div>
          </div>

          <!-- Senarai Set Sedia Ada -->
          <div>
            <p class="text-xs font-bold text-slate-600 mb-2">Senarai Set Penilaian Subjek:</p>
            <div id="senarai-set-subjek" class="space-y-2.5"></div>
          </div>
        </div>

        <!-- Bahagian Bawah: Editor Soalan -->
        <div id="ruang-editor-soalan" class="hidden bg-white rounded-2xl shadow-sm p-6 space-y-5 border-t-4 border-emerald-600">
          <div class="flex flex-wrap justify-between items-center gap-3 border-b pb-3">
            <div>
              <span id="label-set-aktif" class="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800"></span>
              <h4 id="tajuk-set-aktif" class="font-bold text-base mt-1"></h4>
            </div>
            <button type="button" onclick="tutupEditorSoalan()" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-lg">
              ✕ Tutup Editor
            </button>
          </div>

          <!-- Pilihan 3 Tab Kaedah Input Soalan -->
          <div class="flex flex-wrap gap-2 border-b pb-3">
            <button type="button" onclick="tukarModInputSoalan('manual')" id="btn-mod-manual" class="bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg">
              ✍️ Tambah Manual (Objektif / Lukisan / Tulisan)
            </button>
            <button type="button" onclick="tukarModInputSoalan('ai')" id="btn-mod-ai" class="bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 text-xs font-bold px-3.5 py-2 rounded-lg">
              🤖 Import Pintar AI (Gambar / PDF)
            </button>
            <button type="button" onclick="tukarModInputSoalan('teks')" id="btn-mod-teks" class="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold px-3.5 py-2 rounded-lg">
              📋 Tampal Pantas (MS Word)
            </button>
          </div>

          <!-- MOD 1: BORANG MANUAL PELBAGAI JENIS SOALAN -->
          <div id="kotak-mod-manual" class="bg-slate-50 border rounded-xl p-4 space-y-3">
            <div class="grid sm:grid-cols-3 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold text-slate-700 mb-1">Jenis Soalan / Bentuk Jawapan Pelajar</label>
                <select id="man-jenis" onchange="tukarJenisSoalanManual()" class="w-full border rounded-lg px-3 py-2 text-xs font-bold bg-white">
                  <option value="MCQ">🔘 Objektif Pilihan A, B, C, D (Semakan Automatik)</option>
                  <option value="STRUKTUR_TEKS">⌨️ Struktur / Esei Pendek (Pelajar Taip Jawapan)</option>
                  <option value="LUKISAN_KANVAS">🎨 Lukisan Rajah di Skrin (Kanvas Digital + Semakan AI/PS)</option>
                  <option value="TULISAN_GAMBAR">✍️ Tulisan Tangan / Kertas Kerja (Kamera Auto-Compress + AI Vision)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Markah Soalan Ini</label>
                <input type="number" id="man-markah" value="1" min="1" max="100" class="w-full border rounded-lg px-3 py-2 text-xs font-bold bg-white">
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Teks Soalan / Arahan Tugasan</label>
              <textarea id="man-teks" rows="3" placeholder="Taip soalan atau arahan melukis/menulis di sini..." class="w-full border rounded-lg p-3 text-xs bg-white"></textarea>
            </div>

            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">🖼️ Lampirkan Gambar Rajah / Jadual Soalan (Pilihan — Auto-Compress ~150KB)</label>
              <input type="file" id="man-imej" accept="image/*" class="text-xs">
            </div>

            <!-- Ruangan Pilihan A-D (Khusus MCQ) -->
            <div id="ruang-pilihan-mcq" class="grid sm:grid-cols-2 gap-2.5 pt-1">
              <input type="text" id="man-a" placeholder="Pilihan A" class="border rounded-lg px-3 py-2 text-xs bg-white">
              <input type="text" id="man-b" placeholder="Pilihan B" class="border rounded-lg px-3 py-2 text-xs bg-white">
              <input type="text" id="man-c" placeholder="Pilihan C" class="border rounded-lg px-3 py-2 text-xs bg-white">
              <input type="text" id="man-d" placeholder="Pilihan D" class="border rounded-lg px-3 py-2 text-xs bg-white">
              <div class="sm:col-span-2 flex items-center gap-3">
                <label class="text-xs font-bold text-emerald-800">Jawapan Betul (Skema Sulit):</label>
                <select id="man-betul" class="border-2 border-emerald-400 rounded-lg px-3 py-1.5 text-xs font-extrabold bg-emerald-50">
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
            </div>

            <!-- Ruangan Rubrik / Skema untuk Struktur, Lukisan & Tulisan Tangan -->
            <div id="ruang-rubrik-ai" class="hidden">
              <label class="block text-xs font-bold text-purple-900 mb-1">🤖 Skema Jawapan / Kriteria Rubrik (Panduan Semakan PS &amp; AI Vision)</label>
              <textarea id="man-rubrik" rows="2" placeholder="Contoh: 1. Labelkan 4 komponen rangkaian dengan betul (4m). 2. Anak panah aliran data tepat (2m)." class="w-full border border-purple-300 rounded-lg p-2.5 text-xs bg-purple-50/40"></textarea>
            </div>

            <button type="button" id="btn-simpan-manual" onclick="simpanSoalanManual()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow transition">
              + Simpan Soalan ke Dalam Set
            </button>
          </div>

          <!-- MOD 2: IMPORT PINTAR AI (GAMBAR / PDF) -->
          <div id="kotak-mod-ai" class="hidden bg-purple-50/60 border-2 border-purple-200 rounded-xl p-4 space-y-3">
            <div class="flex items-start gap-2.5">
              <span class="text-2xl">🤖</span>
              <div>
                <p class="text-xs font-extrabold text-purple-950 uppercase">Ekstrak Soalan Automatik dengan Gemini AI Vision</p>
                <p class="text-[11px] text-purple-800 mt-0.5">Muat naik gambar kertas soalan (kamera/screenshot) atau fail PDF. AI akan mengasingkan soalan objektif, struktur, atau lukisan secara automatik untuk semakan anda.</p>
              </div>
            </div>

            <div class="grid sm:grid-cols-3 gap-3 items-end bg-white p-3.5 rounded-xl border border-purple-200">
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold text-slate-700 mb-1">Pilih Fail PDF atau Gambar Kertas Soalan</label>
                <input type="file" id="ai-fail-input" accept="image/*,application/pdf" multiple class="w-full text-xs">
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-500 mb-1">Halaman PDF (Jika PDF)</label>
                <div class="flex items-center gap-1.5">
                  <input type="number" id="ai-pdf-mula" value="1" min="1" class="w-16 border rounded px-2 py-1.5 text-xs" title="Mula">
                  <span class="text-xs">hingga</span>
                  <input type="number" id="ai-pdf-akhir" value="3" min="1" class="w-16 border rounded px-2 py-1.5 text-xs" title="Akhir (Maks 5 halaman sekali gus)">
                </div>
              </div>
            </div>

            <div>
              <input type="text" id="ai-nota-tambahan" placeholder="Arahan tambahan kepada AI (pilihan): cth. 'Ambil Bahagian A sahaja' atau 'Tetapkan 2 markah setiap soalan struktur'" class="w-full border rounded-lg px-3 py-2 text-xs bg-white">
            </div>

            <button type="button" id="btn-proses-ai" onclick="ekstrakSoalanDenganAI()" class="bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow transition">
              ✨ Imbas &amp; Ekstrak Soalan Sekarang
            </button>
          </div>

          <!-- MOD 3: TAMPAL PANTAS DARI MS WORD -->
          <div id="kotak-mod-teks" class="hidden bg-slate-50 border rounded-xl p-4 space-y-3">
            <p class="text-xs text-slate-600">Salin &amp; tampal teks soalan daripada MS Word mengikut susunan baris: nombor soalan, diikuti <code>A.</code> <code>B.</code> <code>C.</code> <code>D.</code> dan baris <code>JAWAPAN: A</code>.</p>
            <textarea id="teks-pukal-word" rows="7" placeholder="1. Apakah fungsi utama CPU?&#10;A. Memproses data&#10;B. Menyimpan kertas&#10;C. Mencetak imej&#10;D. Mengimbas bunyi&#10;JAWAPAN: A" class="w-full border rounded-xl p-3 text-xs font-mono bg-white"></textarea>
            <button type="button" onclick="prosesTampalWord()" class="bg-blue-800 hover:bg-blue-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl">
              🔍 Jana Pratonton Soalan
            </button>
          </div>

          <!-- KOTAK PRATONTON DRAF EKSTRAK (AI / WORD) SEBELUM SIMPAN -->
          <div id="kotak-pratonton-draf" class="hidden border-2 border-amber-400 bg-amber-50/50 rounded-xl p-4 space-y-3">
            <div class="flex flex-wrap justify-between items-center gap-2">
              <p class="text-xs font-extrabold text-amber-900 uppercase">🔎 Pratonton Draf Soalan (<span id="kiraan-draf-ekstrak">0</span> Soalan Dikesan — Boleh Sunting Sebelum Simpan)</p>
              <div class="flex gap-2">
                <button type="button" onclick="batalDrafEkstrak()" class="bg-white border text-slate-600 text-xs font-bold px-3 py-1.5 rounded-lg">Batal</button>
                <button type="button" id="btn-simpan-semua-draf" onclick="simpanSemuaDrafKeDb()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-1.5 rounded-lg shadow">
                  💾 Simpan Semua ke Bank Soalan
                </button>
              </div>
            </div>
            <div id="senarai-kad-draf" class="space-y-2.5 max-h-96 overflow-y-auto pr-1"></div>
          </div>

          <!-- SENARAI SOALAN SEDIA ADA DALAM SET INI -->
          <div class="pt-2">
            <h5 class="text-xs font-extrabold uppercase text-slate-600 mb-2.5">Senarai Soalan Tersimpan Dalam Set Ini (<span id="kiraan-soalan-set">0</span>):</h5>
            <div id="senarai-soalan-tersimpan" class="space-y-2.5"></div>
          </div>
        </div>
      </div>
    `);
  }

  if (!document.getElementById('modal-tetapan-ai')) {
    document.body.insertAdjacentHTML('beforeend', `
      <div id="modal-tetapan-ai" class="hidden fixed inset-0 bg-slate-900/75 z-50 flex items-center justify-center p-4">
        <div class="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
          <div class="flex justify-between items-center border-b pb-2.5">
            <h3 class="font-bold text-base text-purple-950">🤖 Tetapan Kunci Gemini AI (CPKK)</h3>
            <button type="button" onclick="tutupModalTetapanAi()" class="text-slate-400 hover:text-slate-700 font-bold text-lg">&times;</button>
          </div>
          <p class="text-xs text-slate-600 leading-relaxed">
            Tampal kunci API daripada <strong>Google AI Studio</strong> (bermula dengan <code>AIza...</code>). Kunci ini disimpan secara sulit di dalam jadual <code>tetapan_ai</code> Supabase dan hanya boleh diakses oleh Pegawai/PS.
          </p>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Gemini API Key (Free Tier)</label>
            <input type="password" id="input-gemini-key" placeholder="AIzaSy..." class="w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono focus:ring-2 focus:ring-purple-600 focus:outline-none">
            <p id="status-kunci-ai" class="text-[11px] text-slate-500 mt-1.5"></p>
          </div>
          <div class="flex justify-between gap-2 pt-2">
            <button type="button" id="btn-uji-ai" onclick="ujiSambunganGemini()" class="bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200 text-xs font-bold px-3.5 py-2.5 rounded-xl">
              ⚡ Uji Sambungan
            </button>
            <button type="button" id="btn-simpan-ai" onclick="simpanKunciGemini()" class="flex-1 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow">
              Simpan Kunci AI
            </button>
          </div>
        </div>
      </div>
    `);
  }
}

// 2. SAMBUNGAN KEPADA PERANAN PEGAWAI & NAVIGASI SEDIA ADA
async function segarkanSenaraiSubjekUmum() {
  const { data } = await db.from('subjek_umum').select('*').eq('aktif', true).order('kod_subjek', { ascending: true });
  senaraiSubjekUmum = data || [];
  binaCheckboxSubjekPegawai();
  binaDropdownSubjekBank();
}

async function muatDataAwalKbs() {
  if (kbsSudahDiinisialisasi || !profilPegawai) return;
  kbsSudahDiinisialisasi = true;

  const jawatan = profilPegawai.jawatan;
  const petaDeskripsiTambahan = {
    'PS': 'Pengajar Subjek (PS) — Pengurusan Bank Soalan, PIN Kelas, Semakan Evidens & Pengesahan Pertama e-Portfolio',
    'PVS': 'Pegawai Verifikasi Subjek (PVS) — Semakan Mutu & Pengesahan Verifikasi e-Portfolio Subjek Umum'
  };
  if (petaDeskripsiTambahan[jawatan]) {
    document.getElementById('deskripsi-peranan').innerText = petaDeskripsiTambahan[jawatan];
  }

  if (['CPKK', 'PS', 'PP'].includes(jawatan)) {
    document.getElementById('tab-btn-bank')?.classList.remove('hidden');
  }
  if (['PS', 'PVS'].includes(jawatan)) {
    document.getElementById('tab-btn-tt')?.classList.remove('hidden');
  }
  if (jawatan === 'CPKK') {
    document.getElementById('tab-btn-ai')?.classList.remove('hidden');
  }

  await segarkanSenaraiSubjekUmum();
  kemaskiniKotakSubjekPegawai();
}

function binaCheckboxSubjekPegawai() {
  const bekas = document.getElementById('senarai-checkbox-subjek');
  if (!bekas) return;
  if (!senaraiSubjekUmum.length) {
    bekas.innerHTML = `<p class="text-amber-700 col-span-3">⚠️ Jadual <code>subjek_umum</code> masih kosong. Sila jalankan Skrip SQL Fasa 2 di Supabase dahulu.</p>`;
    return;
  }
  bekas.innerHTML = senaraiSubjekUmum.map(s => `
    <label class="flex items-center gap-2 p-2 rounded-lg border bg-slate-50 hover:bg-blue-50 cursor-pointer">
      <input type="checkbox" name="chk_subjek_peg" value="${s.kod_subjek}" class="accent-blue-800">
      <span><strong>${s.kod_subjek}</strong> — ${s.nama_subjek}</span>
    </label>
  `).join('');
}

function kemaskiniKotakSubjekPegawai() {
  const j = document.getElementById('peg-jawatan')?.value;
  const kotak = document.getElementById('kotak-pilih-subjek-pegawai');
  if (!kotak) return;
  if (j === 'PS' || j === 'PVS') kotak.classList.remove('hidden');
  else kotak.classList.add('hidden');
}

function binaDropdownSubjekBank() {
  const sel = document.getElementById('bank-pilih-subjek');
  if (!sel) return;
  let senarai = senaraiSubjekUmum;
  if (profilPegawai?.jawatan === 'PS' && Array.isArray(profilPegawai.subjek_pegangan) && profilPegawai.subjek_pegangan.length > 0) {
    senarai = senaraiSubjekUmum.filter(s => profilPegawai.subjek_pegangan.includes(s.kod_subjek));
  }
  if (!senarai.length) {
    sel.innerHTML = `<option value="">-- Tiada subjek ditetapkan --</option>`;
    return;
  }
  sel.innerHTML = senarai.map(s => `<option value="${s.kod_subjek}">${s.kod_subjek} — ${s.nama_subjek}</option>`).join('');
}

window.tukarTabPegawai = async function(tab) {
  ['calon', 'bank', 'kertas', 'akses', 'pelajar'].forEach(t => {
    document.getElementById(`panel-${t}`)?.classList.add('hidden');
    const btn = document.getElementById(`tab-btn-${t}`);
    if (btn) {
      btn.classList.remove('bg-blue-800', 'text-white');
      btn.classList.add('bg-slate-100', 'text-slate-700');
    }
  });

  document.getElementById(`panel-${tab}`)?.classList.remove('hidden');
  const btnAktif = document.getElementById(`tab-btn-${tab}`);
  if (btnAktif) {
    btnAktif.classList.remove('bg-slate-100', 'text-slate-700');
    btnAktif.classList.add('bg-blue-800', 'text-white');
  }

  if (!senaraiSubjekUmum.length && (tab === 'bank' || tab === 'akses')) {
    await segarkanSenaraiSubjekUmum();
  }

  if (tab === 'calon') muatSenaraiCalon();
  if (tab === 'bank') muatSetMengikutSubjek();
  if (tab === 'kertas') muatTetapanKertas();
  if (tab === 'akses') muatSenaraiPegawai();
  if (tab === 'pelajar') muatAkaunPelajarCPKK();
};

window.tambahPegawai = async function() {
  const nama = document.getElementById('peg-nama').value.trim().toUpperCase();
  const emel = document.getElementById('peg-emel').value.trim().toLowerCase();
  const jawatan = document.getElementById('peg-jawatan').value;

  if (!nama || !emel) return alert('Sila lengkapkan nama penuh dan e-mel.');
  if (jawatan !== 'PPL' && !emel.endsWith('@kbs.gov.my') && !emel.endsWith('@gmail.com')) {
    return alert('Bagi pegawai dalaman, hanya e-mel @kbs.gov.my atau @gmail.com dibenarkan.');
  }

  const subjekDipilih = Array.from(document.querySelectorAll('input[name="chk_subjek_peg"]:checked')).map(c => c.value);
  if ((jawatan === 'PS' || jawatan === 'PVS') && subjekDipilih.length === 0) {
    return alert('Sila tandakan sekurang-kurangnya 1 Subjek Umum pegangan bagi PS / PVS.');
  }

  const { error } = await db.from('pegawai').upsert([{
    nama_penuh: nama,
    emel: emel,
    jawatan: jawatan,
    subjek_pegangan: (jawatan === 'PS' || jawatan === 'PVS') ? subjekDipilih : [],
    aktif: true
  }], { onConflict: 'emel' });

  if (error) return alert('Gagal menyimpan pegawai: ' + error.message);

  document.getElementById('peg-nama').value = '';
  document.getElementById('peg-emel').value = '';
  document.querySelectorAll('input[name="chk_subjek_peg"]').forEach(c => c.checked = false);
  muatSenaraiPegawai();
};

window.muatSenaraiPegawai = async function() {
  const { data } = await db.from('pegawai').select('*').order('created_at', { ascending: false });
  if (!data) return;

  document.getElementById('jadual-pegawai').innerHTML = data.map(p => {
    const butangBatal = p.id !== profilPegawai.id
      ? `<button onclick="padamPegawai('${p.id}')" class="text-red-600 hover:underline text-xs font-bold">Batal Akses</button>`
      : `<span class="text-xs text-slate-400">Akaun Anda</span>`;
    const senaraiSub = Array.isArray(p.subjek_pegangan) && p.subjek_pegangan.length
      ? `<div class="text-[11px] text-indigo-700 font-semibold mt-0.5">📌 ${p.subjek_pegangan.join(', ')}</div>`
      : '';

    return `
      <tr class="hover:bg-slate-50">
        <td class="px-4 py-3"><div class="font-semibold">${p.nama_penuh}</div>${senaraiSub}</td>
        <td class="px-4 py-3 text-slate-600">${p.emel}</td>
        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-xs">${p.jawatan}</span></td>
        <td class="px-4 py-3 text-right">${butangBatal}</td>
      </tr>
    `;
  }).join('');
};

// ============================================================================
// 3. PENGURUSAN SET PENILAIAN (KUIZ / TUGASAN / UJIAN TEORI) & KOD PIN SESI
// ============================================================================
async function muatSetMengikutSubjek() {
  const kodSubjek = document.getElementById('bank-pilih-subjek')?.value;
  const bekas = document.getElementById('senarai-set-subjek');
  if (!bekas) return;
  if (!kodSubjek) {
    bekas.innerHTML = `<p class="text-xs text-slate-400 py-4 text-center">Tiada subjek dipilih.</p>`;
    return;
  }

  const { data, error } = await db
    .from('kertas_penilaian')
    .select('*')
    .eq('kod_subjek', kodSubjek)
    .order('jenis_elemen', { ascending: true })
    .order('no_set', { ascending: true });

  if (error) {
    bekas.innerHTML = `<p class="text-xs text-red-600">Ralat memuatkan set (pastikan Skrip SQL Fasa 2 telah dijalankan): ${error.message}</p>`;
    return;
  }

  setPenilaianSemasa = data || [];
  if (!setPenilaianSemasa.length) {
    bekas.innerHTML = `<div class="p-6 border border-dashed rounded-xl text-center text-xs text-slate-400">Belum ada set Kuiz, Tugasan atau Ujian Teori bagi subjek <strong>${kodSubjek}</strong>. Cipta set pertama di atas.</div>`;
    return;
  }

  const labelElemen = { 'KUIZ': '📝 KUIZ', 'TUGASAN': '📎 TUGASAN', 'UJIAN_TEORI': '📄 UJIAN TEORI' };
  bekas.innerHTML = setPenilaianSemasa.map(k => `
    <div class="border rounded-xl p-3.5 bg-white flex flex-wrap justify-between items-center gap-3 shadow-sm">
      <div>
        <div class="flex items-center gap-2">
          <span class="text-[10px] font-extrabold px-2 py-0.5 rounded bg-indigo-100 text-indigo-800">${labelElemen[k.jenis_elemen] || k.jenis_elemen} ${k.no_set || 1}</span>
          <span class="text-xs font-bold text-slate-800">${k.nama_unit}</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-0.5">Masa: ${k.masa_minit} minit • Lulus: ${k.markah_lulus_peratus}%</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center gap-1">
          <input type="text" id="pin_bank_${k.id}" value="${k.pin_sesi || ''}" placeholder="PIN" class="w-20 border rounded-lg px-2 py-1.5 text-xs font-mono font-bold uppercase text-center">
          <button type="button" onclick="document.getElementById('pin_bank_${k.id}').value = Math.floor(1000 + Math.random()*9000)" title="Jana PIN Rawak" class="bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs px-2 py-1.5 rounded-lg">🎲</button>
        </div>
        <label class="text-xs font-bold flex items-center gap-1 px-2 py-1.5 rounded-lg bg-slate-50 border cursor-pointer">
          <input type="checkbox" id="aktif_bank_${k.id}" ${k.aktif ? 'checked' : ''} class="accent-emerald-600"> Buka
        </label>
        <button type="button" onclick="kemaskiniPantasSet('${k.id}')" class="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg">Simpan PIN/Status</button>
        <button type="button" onclick="bukaEditorSoalan('${k.id}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow">📝 Urus Soalan</button>
        <button type="button" onclick="padamSetPenilaian('${k.id}')" class="text-red-600 hover:bg-red-50 text-xs font-bold px-2 py-1.5 rounded-lg">✕</button>
      </div>
    </div>
  `).join('');
}

async function ciptaSetPenilaian() {
  const kodSubjek = document.getElementById('bank-pilih-subjek').value;
  const subjekObj = senaraiSubjekUmum.find(s => s.kod_subjek === kodSubjek);
  if (!kodSubjek || !subjekObj) return alert('Sila pilih Subjek Umum dahulu.');

  const jenis = document.getElementById('baru-jenis-elemen').value;
  const noSet = parseInt(document.getElementById('baru-no-set').value) || 1;
  const tajuk = document.getElementById('baru-tajuk-set').value.trim().toUpperCase();
  const masa = parseInt(document.getElementById('baru-masa-set').value) || 30;

  if (!tajuk) return alert('Sila masukkan tajuk atau topik bagi set penilaian ini.');

  const awalan = jenis === 'KUIZ' ? `KUIZ ${noSet}` : (jenis === 'TUGASAN' ? `TUGASAN ${noSet}` : `UJIAN TEORI ${noSet}`);
  const pinAuto = String(Math.floor(1000 + Math.random() * 9000));

  const { data, error } = await db.from('kertas_penilaian').insert([{
    kod_pusat: 'K03010',
    nama_pusat: 'INSTITUT KEMAHIRAN TINGGI BELIA NEGARA CHEMBONG',
    kod_unit: kodSubjek,
    nama_unit: `${awalan}: ${tajuk}`,
    semester: subjekObj.semester || 1,
    tahap: 'SUBJEK UMUM SEM 1',
    masa_minit: masa,
    markah_lulus_peratus: 50,
    aktif: false,
    pin_sesi: pinAuto,
    kategori_kertas: 'UMUM_KBS',
    kod_subjek: kodSubjek,
    jenis_elemen: jenis,
    no_set: noSet,
    dicipta_oleh: profilPegawai.id
  }]).select().single();

  if (error) return alert('Ralat mencipta set penilaian: ' + error.message);

  document.getElementById('baru-tajuk-set').value = '';
  await muatSetMengikutSubjek();
  bukaEditorSoalan(data.id);
}

async function kemaskiniPantasSet(id) {
  const pin = document.getElementById(`pin_bank_${id}`).value.trim().toUpperCase() || null;
  const aktif = document.getElementById(`aktif_bank_${id}`).checked;
  const { error } = await db.from('kertas_penilaian').update({ pin_sesi: pin, aktif: aktif }).eq('id', id);
  if (error) return alert('Gagal mengemas kini set: ' + error.message);
  alert(`Status set & Kod PIN (${pin || 'Tiada PIN'}) berjaya dikemas kini!`);
  muatSetMengikutSubjek();
}

async function padamSetPenilaian(id) {
  if (!confirm('Padam keseluruhan set penilaian ini berserta soalannya?')) return;
  await db.from('soalan').delete().eq('kertas_id', id);
  const { error } = await db.from('kertas_penilaian').delete().eq('id', id);
  if (error) return alert('Tidak dapat memadam set (mungkin sudah mempunyai rekod calon): ' + error.message);
  if (kertasBankAktif?.id === id) tutupEditorSoalan();
  muatSetMengikutSubjek();
}

// ============================================================================
// 4. EDITOR SOALAN: MANUAL, TAMPAL WORD & IMPORT PINTAR AI (GAMBAR / PDF)
// ============================================================================
async function bukaEditorSoalan(kertasId) {
  kertasBankAktif = setPenilaianSemasa.find(k => k.id === kertasId) || null;
  if (!kertasBankAktif) return;

  document.getElementById('label-set-aktif').innerText = `${kertasBankAktif.kod_subjek} • ${kertasBankAktif.jenis_elemen}`;
  document.getElementById('tajuk-set-aktif').innerText = kertasBankAktif.nama_unit;
  document.getElementById('ruang-editor-soalan').classList.remove('hidden');

  if (kertasBankAktif.jenis_elemen === 'TUGASAN') {
    document.getElementById('man-jenis').value = 'TULISAN_GAMBAR';
    document.getElementById('man-markah').value = '100';
  } else {
    document.getElementById('man-jenis').value = 'MCQ';
    document.getElementById('man-markah').value = '1';
  }
  tukarJenisSoalanManual();

  await muatSoalanDalamSet();
  document.getElementById('ruang-editor-soalan').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function tutupEditorSoalan() {
  kertasBankAktif = null;
  document.getElementById('ruang-editor-soalan').classList.add('hidden');
}

function tukarModInputSoalan(mod) {
  ['manual', 'ai', 'teks'].forEach(m => {
    document.getElementById(`kotak-mod-${m}`)?.classList.add('hidden');
  });
  document.getElementById(`kotak-mod-${mod}`)?.classList.remove('hidden');
}

function tukarJenisSoalanManual() {
  const jenis = document.getElementById('man-jenis').value;
  if (jenis === 'MCQ') {
    document.getElementById('ruang-pilihan-mcq').classList.remove('hidden');
    document.getElementById('ruang-rubrik-ai').classList.add('hidden');
  } else {
    document.getElementById('ruang-pilihan-mcq').classList.add('hidden');
    document.getElementById('ruang-rubrik-ai').classList.remove('hidden');
  }
}

async function mampatDanMuatNaikImej(fail, folder = 'rajah_soalan') {
  const bitmap = await createImageBitmap(fail);
  const maksSisi = 1200;
  let lebar = bitmap.width;
  let tinggi = bitmap.height;
  if (lebar > maksSisi || tinggi > maksSisi) {
    if (lebar > tinggi) {
      tinggi = Math.round((tinggi * maksSisi) / lebar);
      lebar = maksSisi;
    } else {
      lebar = Math.round((lebar * maksSisi) / tinggi);
      tinggi = maksSisi;
    }
  }
  const kanvas = document.createElement('canvas');
  kanvas.width = lebar;
  kanvas.height = tinggi;
  const ctx = kanvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, lebar, tinggi);
  ctx.drawImage(bitmap, 0, 0, lebar, tinggi);

  const blob = await new Promise(res => kanvas.toBlob(res, 'image/jpeg', 0.76));
  const namaFail = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;

  const { error } = await db.storage.from('evidens-sas').upload(namaFail, blob, { contentType: 'image/jpeg' });
  if (error) throw new Error('Gagal muat naik gambar ke Storage: ' + error.message);

  const { data } = db.storage.from('evidens-sas').getPublicUrl(namaFail);
  return data.publicUrl;
}

async function simpanSoalanManual() {
  if (!kertasBankAktif) return;
  const jenis = document.getElementById('man-jenis').value;
  const teks = document.getElementById('man-teks').value.trim();
  const markah = parseFloat(document.getElementById('man-markah').value) || 1;
  const failImej = document.getElementById('man-imej').files?.[0];

  if (!teks) return alert('Sila masukkan teks soalan atau arahan.');

  let a = null, b = null, c = null, d = null, betul = null, rubrik = null;
  if (jenis === 'MCQ') {
    a = document.getElementById('man-a').value.trim();
    b = document.getElementById('man-b').value.trim();
    c = document.getElementById('man-c').value.trim();
    d = document.getElementById('man-d').value.trim();
    betul = document.getElementById('man-betul').value;
    if (!a || !b || !c || !d) return alert('Sila lengkapkan keempat-empat pilihan jawapan A, B, C dan D.');
  } else {
    rubrik = document.getElementById('man-rubrik').value.trim() || null;
  }

  const btn = document.getElementById('btn-simpan-manual');
  btn.disabled = true;
  btn.innerText = 'Menyimpan...';

  try {
    let urlImej = null;
    if (failImej) {
      urlImej = await mampatDanMuatNaikImej(failImej, 'rajah_soalan');
    }

    const noBaru = soalanDalamSet.length + 1;
    const { error } = await db.from('soalan').insert([{
      kertas_id: kertasBankAktif.id,
      no_soalan: noBaru,
      jenis_soalan: jenis,
      teks_soalan: teks,
      imej_soalan_url: urlImej,
      pilihan_a: a,
      pilihan_b: b,
      pilihan_c: c,
      pilihan_d: d,
      jawapan_betul: betul,
      markah_soalan: markah,
      skema_rubrik: rubrik
    }]);

    if (error) throw new Error(error.message);

    ['man-teks', 'man-a', 'man-b', 'man-c', 'man-d', 'man-rubrik', 'man-imej'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    await muatSoalanDalamSet();
  } catch (err) {
    alert('Ralat menyimpan soalan: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '+ Simpan Soalan ke Dalam Set';
  }
}

async function muatSoalanDalamSet() {
  if (!kertasBankAktif) return;
  const { data } = await db
    .from('soalan')
    .select('*')
    .eq('kertas_id', kertasBankAktif.id)
    .order('no_soalan', { ascending: true })
    .order('id', { ascending: true });

  soalanDalamSet = data || [];
  document.getElementById('kiraan-soalan-set').innerText = soalanDalamSet.length;

  const bekas = document.getElementById('senarai-soalan-tersimpan');
  if (!soalanDalamSet.length) {
    bekas.innerHTML = `<p class="text-xs text-slate-400 italic py-4 text-center border border-dashed rounded-xl">Belum ada soalan dalam set ini.</p>`;
    return;
  }

  const lencanaJenis = {
    'MCQ': '🔘 Objektif A–D',
    'STRUKTUR_TEKS': '⌨️ Struktur Teks',
    'LUKISAN_KANVAS': '🎨 Lukisan Kanvas',
    'TULISAN_GAMBAR': '✍️ Tulisan Tangan / Gambar'
  };

  bekas.innerHTML = soalanDalamSet.map((s, idx) => `
    <div class="border rounded-xl p-3.5 bg-slate-50/70 flex justify-between items-start gap-3">
      <div class="space-y-1 text-xs flex-1">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-extrabold text-slate-900">Soalan ${idx + 1}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">${lencanaJenis[s.jenis_soalan || 'MCQ'] || s.jenis_soalan}</span>
          <span class="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700">${s.markah_soalan || 1} Markah</span>
        </div>
        <p class="text-slate-800 font-medium whitespace-pre-line">${s.teks_soalan}</p>
        ${s.imej_soalan_url ? `<img src="${s.imej_soalan_url}" class="h-28 w-auto object-contain border rounded-lg bg-white p-1 mt-1">` : ''}
        ${(s.jenis_soalan || 'MCQ') === 'MCQ' ? `
          <div class="grid sm:grid-cols-2 gap-1 text-[11px] text-slate-600 pt-1">
            <span class="${s.jawapan_betul === 'A' ? 'font-bold text-emerald-700' : ''}">A. ${s.pilihan_a}</span>
            <span class="${s.jawapan_betul === 'B' ? 'font-bold text-emerald-700' : ''}">B. ${s.pilihan_b}</span>
            <span class="${s.jawapan_betul === 'C' ? 'font-bold text-emerald-700' : ''}">C. ${s.pilihan_c}</span>
            <span class="${s.jawapan_betul === 'D' ? 'font-bold text-emerald-700' : ''}">D. ${s.pilihan_d}</span>
          </div>
        ` : `<p class="text-[11px] text-purple-800 bg-purple-50 border border-purple-100 rounded px-2 py-1 mt-1"><strong>Skema/Rubrik AI:</strong> ${s.skema_rubrik || '-'}</p>`}
      </div>
      <button type="button" onclick="padamSatuSoalan('${s.id}')" class="text-red-600 hover:bg-red-50 text-xs font-bold px-2.5 py-1 rounded-lg">Padam</button>
    </div>
  `).join('');
}

async function padamSatuSoalan(id) {
  if (!confirm('Padam soalan ini?')) return;
  const { error } = await db.from('soalan').delete().eq('id', id);
  if (error) return alert('Gagal memadam soalan: ' + error.message);
  muatSoalanDalamSet();
}

function prosesTampalWord() {
  const mentah = document.getElementById('teks-pukal-word').value.trim();
  if (!mentah) return alert('Sila tampal teks soalan terlebih dahulu.');

  const blok = mentah.split(/\n(?=\s*\d+[\.\)]\s+)/);
  const hasil = [];

  blok.forEach(b => {
    const baris = b.split('\n').map(l => l.trim()).filter(Boolean);
    if (baris.length < 5) return;
    const teksSoalan = baris[0].replace(/^\d+[\.\)]\s*/, '').trim();
    const cariPilihan = (huruf) => {
      const jumpa = baris.find(l => new RegExp(`^${huruf}[\\.\\)]\\s*`, 'i').test(l));
      return jumpa ? jumpa.replace(new RegExp(`^${huruf}[\\.\\)]\\s*`, 'i'), '').trim() : '';
    };
    const barisJawapan = baris.find(l => /^(jawapan|answer|skema)\s*[:\-]/i.test(l));
    const jawapan = barisJawapan ? (barisJawapan.match(/[ABCD]/i)?.[0]?.toUpperCase() || 'A') : 'A';

    const A = cariPilihan('A'), B = cariPilihan('B'), C = cariPilihan('C'), D = cariPilihan('D');
    if (teksSoalan && A && B && C && D) {
      hasil.push({
        jenis_soalan: 'MCQ',
        teks_soalan: teksSoalan,
        pilihan_a: A, pilihan_b: B, pilihan_c: C, pilihan_d: D,
        jawapan_betul: jawapan,
        markah_soalan: 1,
        skema_rubrik: ''
      });
    }
  });

  if (!hasil.length) return alert('Tiada format soalan lengkap dikesan. Pastikan ada nombor soalan, pilihan A. B. C. D. dan JAWAPAN: X');
  drafEkstrakSoalan = hasil;
  paparPratontonDraf();
}

// ============================================================================
// 5. TETAPAN KUNCI GEMINI AI & EKSTRAK SOALAN DARIPADA GAMBAR / PDF
// ============================================================================
async function ambilKunciGeminiDb() {
  const { data } = await db.from('tetapan_ai').select('nilai').eq('kunci', 'gemini_api_key').maybeSingle();
  return data?.nilai?.trim() || '';
}

async function bukaModalTetapanAi() {
  document.getElementById('modal-tetapan-ai').classList.remove('hidden');
  const statusEl = document.getElementById('status-kunci-ai');
  statusEl.innerText = 'Menyemak status kunci tersimpan...';
  const sediaAda = await ambilKunciGeminiDb();
  if (sediaAda) {
    document.getElementById('input-gemini-key').value = sediaAda;
    statusEl.innerText = `✓ Kunci AI aktif tersimpan (...${sediaAda.slice(-4)})`;
    statusEl.className = 'text-[11px] font-bold text-emerald-700 mt-1.5';
  } else {
    statusEl.innerText = 'Belum ada kunci AI disimpan.';
    statusEl.className = 'text-[11px] text-amber-700 mt-1.5';
  }
}

function tutupModalTetapanAi() {
  document.getElementById('modal-tetapan-ai').classList.add('hidden');
}

async function simpanKunciGemini() {
  const kunci = document.getElementById('input-gemini-key').value.trim();
  if (!kunci) return alert('Sila tampal kunci API Gemini anda.');
  const btn = document.getElementById('btn-simpan-ai');
  btn.disabled = true;
  btn.innerText = 'Menyimpan...';

  const { error } = await db.from('tetapan_ai').upsert([{
    kunci: 'gemini_api_key',
    nilai: kunci,
    updated_at: new Date().toISOString()
  }], { onConflict: 'kunci' });

  btn.disabled = false;
  btn.innerText = 'Simpan Kunci AI';

  if (error) return alert('Gagal menyimpan kunci AI (pastikan Skrip SQL Fasa 2 telah dijalankan): ' + error.message);
  alert('✓ Kunci Gemini AI berjaya disimpan secara selamat!');
  tutupModalTetapanAi();
}

async function panggilGeminiApi(apiKey, parts, jsonMode = false) {
  const senaraiModel = ['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  let ralatTerakhir = '';

  for (const model of senaraiModel) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents: [{ parts }],
      generationConfig: jsonMode ? { responseMimeType: 'application/json', temperature: 0.1 } : { temperature: 0.2 }
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (res.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text;
    }
    ralatTerakhir = data.error?.message || `HTTP ${res.status}`;
  }
  throw new Error(ralatTerakhir);
}

async function ujiSambunganGemini() {
  const kunci = document.getElementById('input-gemini-key').value.trim();
  if (!kunci) return alert('Sila masukkan kunci API terlebih dahulu.');
  const btn = document.getElementById('btn-uji-ai');
  btn.disabled = true;
  btn.innerText = 'Menguji...';
  try {
    const balas = await panggilGeminiApi(kunci, [{ text: 'Balas dengan perkataan: BERJAYA' }], false);
    alert('⚡ Sambungan Gemini AI Aktif! Respons: ' + balas.trim());
  } catch (e) {
    alert('Ralat sambungan AI: ' + e.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '⚡ Uji Sambungan';
  }
}

async function muatPdfJsJikaPerlu() {
  if (window.pdfjsLib) return window.pdfjsLib;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Gagal memuatkan pustaka pembaca PDF.'));
    document.head.appendChild(s);
  });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  return window.pdfjsLib;
}

async function failKeSenaraiBase64(senaraiFail, halMula, halAkhir) {
  const partsImej = [];
  for (const fail of senaraiFail) {
    if (fail.type === 'application/pdf' || fail.name.toLowerCase().endsWith('.pdf')) {
      const pdfjs = await muatPdfJsJikaPerlu();
      const buf = await fail.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buf }).promise;
      const mula = Math.max(1, halMula || 1);
      const akhir = Math.min(pdf.numPages, Math.max(mula, Math.min(halAkhir || 3, mula + 4)));

      for (let p = mula; p <= akhir; p++) {
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1.6 });
        const c = document.createElement('canvas');
        c.width = viewport.width;
        c.height = viewport.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport }).promise;
        const b64 = c.toDataURL('image/jpeg', 0.8).split(',')[1];
        partsImej.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
      }
    } else if (fail.type.startsWith('image/')) {
      const bitmap = await createImageBitmap(fail);
      const c = document.createElement('canvas');
      const skala = Math.min(1, 1500 / Math.max(bitmap.width, bitmap.height));
      c.width = Math.round(bitmap.width * skala);
      c.height = Math.round(bitmap.height * skala);
      c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
      const b64 = c.toDataURL('image/jpeg', 0.82).split(',')[1];
      partsImej.push({ inlineData: { mimeType: 'image/jpeg', data: b64 } });
    }
  }
  return partsImej;
}

async function ekstrakSoalanDenganAI() {
  const inputFail = document.getElementById('ai-fail-input');
  if (!inputFail.files || !inputFail.files.length) {
    return alert('Sila pilih sekurang-kurangnya satu gambar kertas soalan atau fail PDF.');
  }

  const apiKey = await ambilKunciGeminiDb();
  if (!apiKey) {
    return alert('Kunci Gemini AI belum ditetapkan. Sila minta CPKK klik butang "🤖 Kunci AI" di bar atas untuk menyimpan kunci Google AI Studio.');
  }

  const btn = document.getElementById('btn-proses-ai');
  btn.disabled = true;
  btn.innerText = '⏳ AI sedang membaca dokumen...';

  try {
    const halMula = parseInt(document.getElementById('ai-pdf-mula').value) || 1;
    const halAkhir = parseInt(document.getElementById('ai-pdf-akhir').value) || 3;
    const nota = document.getElementById('ai-nota-tambahan').value.trim();

    const imejParts = await failKeSenaraiBase64(Array.from(inputFail.files), halMula, halAkhir);
    if (!imejParts.length) throw new Error('Tiada halaman imej/PDF sah ditemui.');

    const arahan = `Anda ialah pembantu akademik IKTBN Chembong. Ekstrak semua soalan penilaian daripada imej kertas soalan ini kepada tatasusunan JSON (JSON Array) sahaja.
Kekalkan bahasa asal soalan (Bahasa Melayu / Inggeris / Jawi). Abaikan kepala surat (header/footer) dan arahan umum muka depan.
Setiap objek dalam array MESTI mempunyai medan berikut:
- "jenis_soalan": pilih satu antara "MCQ" (jika ada pilihan A,B,C,D), "LUKISAN_KANVAS" (jika soalan meminta pelajar melukis/melakar rajah), "TULISAN_GAMBAR" (jika tugasan panjang/tulisan tangan), atau "STRUKTUR_TEKS" (jawapan bertulis pendek).
- "teks_soalan": teks penuh soalan tanpa nombor awalan.
- "pilihan_a": teks pilihan A tanpa huruf "A." (atau null jika bukan MCQ).
- "pilihan_b": teks pilihan B (atau null).
- "pilihan_c": teks pilihan C (atau null).
- "pilihan_d": teks pilihan D (atau null).
- "jawapan_betul": huruf "A", "B", "C", atau "D" bagi jawapan paling tepat (wajib isi untuk MCQ; null jika bukan MCQ).
- "markah_soalan": nombor markah (lalai 1 untuk MCQ, atau ikut markah tertera pada kertas).
- "skema_rubrik": cadangan ringkas skema jawapan / kriteria markah jika bukan MCQ (atau "").
${nota ? 'Arahan tambahan pengajar: ' + nota : ''}`;

    const teksJson = await panggilGeminiApi(apiKey, [...imejParts, { text: arahan }], true);
    const diparse = JSON.parse(teksJson);
    const senarai = Array.isArray(diparse) ? diparse : (diparse.soalan || []);

    if (!senarai.length) throw new Error('AI tidak menemui sebarang soalan pada halaman tersebut.');
    drafEkstrakSoalan = senarai;
    paparPratontonDraf();
  } catch (err) {
    alert('Gagal mengekstrak soalan dengan AI: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = '✨ Imbas & Ekstrak Soalan Sekarang';
  }
}

function paparPratontonDraf() {
  const kotak = document.getElementById('kotak-pratonton-draf');
  const bekas = document.getElementById('senarai-kad-draf');
  document.getElementById('kiraan-draf-ekstrak').innerText = drafEkstrakSoalan.length;
  kotak.classList.remove('hidden');

  bekas.innerHTML = drafEkstrakSoalan.map((s, idx) => `
    <div class="bg-white border rounded-xl p-3 space-y-2 text-xs">
      <div class="flex justify-between items-center gap-2">
        <span class="font-extrabold text-amber-900">Draf #${idx + 1}</span>
        <div class="flex items-center gap-2">
          <select onchange="drafEkstrakSoalan[${idx}].jenis_soalan=this.value; paparPratontonDraf()" class="border rounded px-2 py-1 text-[11px] font-bold">
            <option value="MCQ" ${(s.jenis_soalan || 'MCQ') === 'MCQ' ? 'selected' : ''}>MCQ (A–D)</option>
            <option value="STRUKTUR_TEKS" ${s.jenis_soalan === 'STRUKTUR_TEKS' ? 'selected' : ''}>Struktur Teks</option>
            <option value="LUKISAN_KANVAS" ${s.jenis_soalan === 'LUKISAN_KANVAS' ? 'selected' : ''}>Lukisan Kanvas</option>
            <option value="TULISAN_GAMBAR" ${s.jenis_soalan === 'TULISAN_GAMBAR' ? 'selected' : ''}>Tulisan Tangan</option>
          </select>
          <input type="number" value="${s.markah_soalan || 1}" onchange="drafEkstrakSoalan[${idx}].markah_soalan=parseFloat(this.value)||1" class="w-14 border rounded px-1.5 py-1 text-center font-bold" title="Markah">
          <button type="button" onclick="drafEkstrakSoalan.splice(${idx},1); paparPratontonDraf()" class="text-red-600 font-bold px-1.5">✕</button>
        </div>
      </div>
      <textarea rows="2" onchange="drafEkstrakSoalan[${idx}].teks_soalan=this.value" class="w-full border rounded-lg p-2 text-xs">${s.teks_soalan || ''}</textarea>
      ${(s.jenis_soalan || 'MCQ') === 'MCQ' ? `
        <div class="grid sm:grid-cols-2 gap-1.5">
          <input type="text" value="${(s.pilihan_a || '').replace(/"/g, '&quot;')}" onchange="drafEkstrakSoalan[${idx}].pilihan_a=this.value" placeholder="Pilihan A" class="border rounded px-2 py-1">
          <input type="text" value="${(s.pilihan_b || '').replace(/"/g, '&quot;')}" onchange="drafEkstrakSoalan[${idx}].pilihan_b=this.value" placeholder="Pilihan B" class="border rounded px-2 py-1">
          <input type="text" value="${(s.pilihan_c || '').replace(/"/g, '&quot;')}" onchange="drafEkstrakSoalan[${idx}].pilihan_c=this.value" placeholder="Pilihan C" class="border rounded px-2 py-1">
          <input type="text" value="${(s.pilihan_d || '').replace(/"/g, '&quot;')}" onchange="drafEkstrakSoalan[${idx}].pilihan_d=this.value" placeholder="Pilihan D" class="border rounded px-2 py-1">
        </div>
        <div class="flex items-center gap-2">
          <span class="text-[11px] font-bold text-emerald-800">Skema Jawapan:</span>
          <select onchange="drafEkstrakSoalan[${idx}].jawapan_betul=this.value" class="border rounded px-2 py-0.5 font-bold bg-emerald-50">
            ${['A','B','C','D'].map(h => `<option value="${h}" ${(s.jawapan_betul || 'A') === h ? 'selected' : ''}>${h}</option>`).join('')}
          </select>
        </div>
      ` : `
        <input type="text" value="${(s.skema_rubrik || '').replace(/"/g, '&quot;')}" onchange="drafEkstrakSoalan[${idx}].skema_rubrik=this.value" placeholder="Skema / Kriteria Rubrik AI" class="w-full border border-purple-200 bg-purple-50/40 rounded px-2.5 py-1.5">
      `}
    </div>
  `).join('');
}

function batalDrafEkstrak() {
  drafEkstrakSoalan = [];
  document.getElementById('kotak-pratonton-draf').classList.add('hidden');
}

async function simpanSemuaDrafKeDb() {
  if (!kertasBankAktif || !drafEkstrakSoalan.length) return;
  const btn = document.getElementById('btn-simpan-semua-draf');
  btn.disabled = true;
  btn.innerText = 'Menyimpan...';

  const mulaNo = soalanDalamSet.length + 1;
  const barisInsert = drafEkstrakSoalan.map((s, idx) => ({
    kertas_id: kertasBankAktif.id,
    no_soalan: mulaNo + idx,
    jenis_soalan: s.jenis_soalan || 'MCQ',
    teks_soalan: (s.teks_soalan || '').trim(),
    pilihan_a: (s.jenis_soalan || 'MCQ') === 'MCQ' ? (s.pilihan_a || '-') : null,
    pilihan_b: (s.jenis_soalan || 'MCQ') === 'MCQ' ? (s.pilihan_b || '-') : null,
    pilihan_c: (s.jenis_soalan || 'MCQ') === 'MCQ' ? (s.pilihan_c || '-') : null,
    pilihan_d: (s.jenis_soalan || 'MCQ') === 'MCQ' ? (s.pilihan_d || '-') : null,
    jawapan_betul: (s.jenis_soalan || 'MCQ') === 'MCQ' ? (s.jawapan_betul || 'A') : null,
    markah_soalan: parseFloat(s.markah_soalan) || 1,
    skema_rubrik: (s.jenis_soalan || 'MCQ') !== 'MCQ' ? (s.skema_rubrik || null) : null
  }));

  const { error } = await db.from('soalan').insert(barisInsert);
  btn.disabled = false;
  btn.innerText = '💾 Simpan Semua ke Bank Soalan';

  if (error) return alert('Ralat menyimpan draf soalan: ' + error.message);
  batalDrafEkstrak();
  await muatSoalanDalamSet();
  alert(`✓ ${barisInsert.length} soalan berjaya dimasukkan ke dalam set penilaian!`);
}

// Mulakan suntikan DOM & pantau profilPegawai sebaik sahaja dimuatkan
suntikAntaramukaKbsAi();
const pemantauPegawaiKbs = setInterval(() => {
  if (typeof profilPegawai !== 'undefined' && profilPegawai) {
    clearInterval(pemantauPegawaiKbs);
    muatDataAwalKbs();
  }
}, 250);
