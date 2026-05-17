// KONFIGURASI APLIKASI
const IS_PREVIEW = false; // Jangan lupa ubah menjadi false saat deploy
const GAS_URL = "https://script.google.com/macros/s/AKfycbzcn3n4bLkvzVUiQnHbkx1dLdqfVBWSDm_BNSlS6t0ujjjNLgctHYo2yPRRNM4PvC7n0w/exec";

// View Management
function showView(viewId) {
    document.querySelectorAll('.view-section').forEach(el => el.classList.add('hidden'));
    document.getElementById(viewId).classList.remove('hidden');
    const appContainer = document.getElementById('app-container');
    if(appContainer) appContainer.scrollTop = 0;
    window.scrollTo(0,0);
}

// Login Modal Management
function openLoginModal() { document.getElementById('loginModal').classList.replace('hidden', 'flex'); }
function closeLoginModal() { 
    document.getElementById('loginModal').classList.replace('flex', 'hidden'); 
    document.getElementById('loginPass').type = 'password';
    document.getElementById('eyeIcon').classList.replace('fa-eye-slash', 'fa-eye');
}

function togglePasswordVisibility() {
    const passInput = document.getElementById('loginPass');
    const eyeIcon = document.getElementById('eyeIcon');
    if (passInput.type === 'password') {
        passInput.type = 'text';
        eyeIcon.classList.replace('fa-eye', 'fa-eye-slash');
    } else {
        passInput.type = 'password';
        eyeIcon.classList.replace('fa-eye-slash', 'fa-eye');
    }
}

// Modal Berkas Susulan Management
function openEditBerkas(noDaftar) {
    const data = adminDataCache.find(d => d.noDaftar === noDaftar);
    if(!data) return;
    document.getElementById('editNoDaftarValue').value = data.noDaftar;
    document.getElementById('edit-nama-pendaftar').textContent = data.nama;
    document.getElementById('edit-no-daftar').textContent = data.noDaftar;
    document.getElementById('formEditBerkas').reset();
    document.getElementById('editBerkasModal').classList.replace('hidden', 'flex');
}

function closeEditBerkasModal() {
    document.getElementById('editBerkasModal').classList.replace('flex', 'hidden');
}

// --- CORE: FILE HANDLING (Konversi ke Base64) ---
async function convertFileToBase64(fileObj) {
    return new Promise((resolve, reject) => {
        if(!fileObj) {
            resolve("");
            return; 
        }
        if(fileObj.size > 5 * 1024 * 1024) {
            reject(new Error(`File ${fileObj.name} melebihi 5MB!`));
            return;
        }
        const reader = new FileReader();
        reader.readAsDataURL(fileObj);
        reader.onload = () => resolve({
            name: fileObj.name,
            mimeType: fileObj.type,
            data: reader.result.split(',')[1] 
        });
        reader.onerror = error => reject(error);
    });
}

// --- FUNGSI UPLOAD BERKAS SUSULAN (ADMIN) ---
async function submitEditBerkas(e) {
    e.preventDefault();
    const btn = document.getElementById('btnSubmitEditBerkas');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Mengupload...';
    btn.disabled = true;

    try {
        const noDaftar = document.getElementById('editNoDaftarValue').value;
        const fileKK = document.getElementById('editFileKK').files[0];
        const fileAkta = document.getElementById('editFileAkta').files[0];
        const fileSKL = document.getElementById('editFileSKL').files[0];
        const fileFoto = document.getElementById('editFileFoto').files[0];

        if(!fileKK && !fileAkta && !fileSKL && !fileFoto) {
            throw new Error("Pilih minimal 1 file untuk diupload!");
        }

        const base64KK = await convertFileToBase64(fileKK);
        const base64Akta = await convertFileToBase64(fileAkta);
        const base64SKL = await convertFileToBase64(fileSKL);
        const base64Foto = await convertFileToBase64(fileFoto);

        const payload = {
            action: "uploadBerkasSusulan",
            noDaftar: noDaftar,
            files: { kk: base64KK, akta: base64Akta, skl: base64SKL, foto: base64Foto }
        };

        if(IS_PREVIEW) {
            await new Promise(r => setTimeout(r, 1500));
            const data = adminDataCache.find(d => d.noDaftar === noDaftar);
            if(data) {
                if(fileKK) data.fileKK = "1";
                if(fileAkta) data.fileAkta = "1";
                if(fileSKL) data.fileSKL = "1";
                if(fileFoto) data.fileFoto = "1";
            }
            Swal.fire('Simpan Berhasil!', 'Berkas susulan disimulasikan berhasil diupload.', 'success');
            closeEditBerkasModal();
            renderTable(adminDataCache);
        } else {
            const response = await fetch(GAS_URL, { method: "POST", body: JSON.stringify(payload) });
            const result = await response.json();
            if(result.status === 'success') {
                Swal.fire('Simpan Berhasil!', 'Berkas berhasil diupload ke Google Drive siswa.', 'success');
                closeEditBerkasModal();
                syncAdminData(); 
            } else {
                throw new Error(result.message);
            }
        }
    } catch (error) {
        Swal.fire('Gagal', error.message, 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// --- FUNGSI SUBMIT PENDAFTARAN ---
async function handleFormSubmit(e) {
    e.preventDefault();
    const btn = document.getElementById('btnSubmitForm');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<div class="loader w-6 h-6 border-4 border-white rounded-full mr-3"></div> Memproses...';
    btn.disabled = true;

    try {
        const fileKK = document.getElementById('fileKK').files[0];
        const fileAkta = document.getElementById('fileAkta').files[0];
        const fileSKL = document.getElementById('fileSKL').files[0];
        const fileFoto = document.getElementById('fileFoto').files[0];

        const hasFiles = fileKK || fileAkta || fileSKL || fileFoto;

        const base64KK = await convertFileToBase64(fileKK);
        const base64Akta = await convertFileToBase64(fileAkta);
        const base64SKL = await convertFileToBase64(fileSKL);
        const base64Foto = await convertFileToBase64(fileFoto);

        const payload = {
            action: "submitPendaftaran",
            data: {
                nisn: document.getElementById('nisn').value,
                nik: document.getElementById('nik').value,
                nama: document.getElementById('nama').value.toUpperCase(),
                tempatLahir: document.getElementById('tempatLahir').value,
                tglLahir: document.getElementById('tglLahir').value,
                jk: document.getElementById('jk').value,
                agama: document.getElementById('agama').value,
                email: document.getElementById('email').value,
                noHpSiswa: document.getElementById('noHpSiswa').value,
                alamat: document.getElementById('alamat').value,
                rtrw: document.getElementById('rtrw').value,
                dusun: document.getElementById('dusun').value,
                desa: document.getElementById('desa').value,
                kecamatan: document.getElementById('kecamatan').value,
                kabupaten: document.getElementById('kabupaten').value,
                kodepos: document.getElementById('kodepos').value,
                jenisKesejahteraan: document.getElementById('jenisKesejahteraan').value,
                noKesejahteraan: document.getElementById('noKesejahteraan').value,
                namaAyah: document.getElementById('namaAyah').value,
                namaIbu: document.getElementById('namaIbu').value,
                pekerjaan: document.getElementById('pekerjaan').value,
                pekerjaanIbu: document.getElementById('pekerjaanIbu').value,
                penghasilan: document.getElementById('penghasilan').value,
                noWA: document.getElementById('noWA').value,
                asalSekolah: document.getElementById('asalSekolah').value,
                tahunLulus: document.getElementById('tahunLulus').value,
                npsn: document.getElementById('npsn').value
            },
            files: hasFiles ? { kk: base64KK, akta: base64Akta, skl: base64SKL, foto: base64Foto } : null
        };

        if(IS_PREVIEW) {
            await new Promise(r => setTimeout(r, 2000));
            Swal.fire({
                title: 'Simpan Berhasil!',
                html: 'Data pendaftaran dan berkas berhasil dikirim. (Mode Preview)<br><br>Anda akan menerima notifikasi otomatis melalui WhatsApp.',
                icon: 'success',
                confirmButtonColor: '#4f46e5',
                confirmButtonText: 'Tutup'
            });
            document.getElementById('ppdbForm').reset();
        } else {
            const response = await fetch(GAS_URL, {
                method: "POST",
                body: JSON.stringify(payload)
            });
            const result = await response.json();
            if(result.status === 'success') {
                Swal.fire({
                    title: 'Simpan Berhasil!',
                    html: `Data pendaftaran Anda telah berhasil masuk ke sistem!<br><br>Nomor Pendaftaran:<br><b class="text-indigo-600 text-2xl font-mono">${result.noDaftar}</b><br><br>Silakan simpan nomor ini. Notifikasi WhatsApp juga sedang dikirimkan ke nomor Anda.`,
                    icon: 'success',
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'Selesai'
                });
                document.getElementById('ppdbForm').reset();
                loadPublicSettings(); 
            } else {
                throw new Error(result.message);
            }
        }
    } catch (error) {
        Swal.fire('Gagal', error.message || 'Terjadi kesalahan saat mengunggah data.', 'error');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
}

// --- FUNGSI LOGIN ---
async function handleLogin(e) {
    e.preventDefault();
    const u = document.getElementById('loginUser').value;
    const p = document.getElementById('loginPass').value;
    const btn = document.getElementById('btnLogin');
    const originalText = btn.innerHTML;
    
    btn.innerHTML = '<div class="loader w-5 h-5 border-4 border-white rounded-full mx-auto"></div>';
    
    try {
        if(IS_PREVIEW) {
            await new Promise(r => setTimeout(r, 1000));
            if(u === 'admin' && p === 'edudigital') loginSuccess(true);
            else Swal.fire('Akses Ditolak', 'Username atau Password salah!', 'error');
        } else {
            const response = await fetch(`${GAS_URL}?action=login&u=${u}&p=${p}`);
            const result = await response.json();
            if(result.status === 'success') loginSuccess(true);
            else Swal.fire('Akses Ditolak', 'Username atau Password salah!', 'error');
        }
    } catch(e) {
        Swal.fire('Error', 'Koneksi ke server gagal.', 'error');
    } finally {
        btn.innerHTML = originalText;
    }
}

function loginSuccess(showPopup = true) {
    closeLoginModal();
    if(showPopup) {
        Swal.fire({icon: 'success', title: 'Login Berhasil', timer: 1500, showConfirmButton: false});
    }
    localStorage.setItem('adminLoggedIn', 'true');
    document.getElementById('nav-login-btn').classList.add('hidden');
    document.getElementById('nav-logout-btn').classList.remove('hidden');
    showView('admin-view');
    loadAdminData();
    if(!IS_PREVIEW) loadSettings();
}

function doLogout() {
    localStorage.removeItem('adminLoggedIn');
    document.getElementById('nav-logout-btn').classList.add('hidden');
    document.getElementById('nav-login-btn').classList.remove('hidden');
    document.getElementById('loginForm').reset();
    showView('landing-view');
}

// --- TAB ADMIN ---
function switchAdminTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    
    if(tabId === 'tab-data') {
        const searchBox = document.getElementById('searchData');
        if(searchBox) searchBox.value = '';
        if(typeof filterTable === 'function') filterTable();
    }
    
    const btns = ['btn-tab-data', 'btn-tab-konten', 'btn-tab-broadcast', 'btn-tab-settings'];
    btns.forEach(id => {
        const btn = document.getElementById(id);
        btn.classList.remove('bg-indigo-600', 'text-white', 'shadow-glossy');
        btn.classList.add('bg-white', 'text-gray-600', 'border-gray-200');
    });
    const activeBtn = document.getElementById('btn-' + tabId);
    activeBtn.classList.remove('bg-white', 'text-gray-600', 'border-gray-200');
    activeBtn.classList.add('bg-indigo-600', 'text-white', 'shadow-glossy');
}

// --- MANAJEMEN KONTEN DINAMIS ---
let webContentCache = {
    profil: "Selamat datang di website resmi PPDB kami. Sekolah kami berkomitmen untuk mencetak generasi yang cerdas, berakhlak mulia, dan siap menghadapi tantangan global dengan fasilitas yang mumpuni.",
    visimisi: "Visi: Menjadi institusi pendidikan terbaik berstandar nasional.\n\nMisi:\n1. Menyelenggarakan proses pembelajaran yang inovatif.\n2. Mengembangkan minat dan bakat siswa.",
    keunggulan: "Fasilitas Kelas Modern\nTenaga Pendidik Tersertifikasi\nSistem Keamanan Terpadu\nProgram Beasiswa Prestasi",
    ekskul: "Pramuka\nPalang Merah Remaja (PMR)\nBasket & Futsal\nKarya Ilmiah Remaja (KIR)\nSeni Tari Tradisional",
    prestasi: "Juara 1 Olimpiade Sains Nasional 2025\nJuara Umum Lomba Keterampilan Siswa Tingkat Provinsi",
    galeri: "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=500&q=80\nhttps://images.unsplash.com/photo-1577896851231-70ef18881754?w=500&q=80\nhttps://images.unsplash.com/photo-1427504494785-319ce224a180?w=500&q=80\nhttps://images.unsplash.com/photo-1580582932707-520aed937b7b?w=500&q=80"
};

async function loadWebsiteContent() {
    if(!IS_PREVIEW) {
        try {
            const response = await fetch(`${GAS_URL}?action=getContent`);
            const result = await response.json();
            if(result.status === 'success') webContentCache = result.data;
        } catch(e) { console.log("Gagal memuat konten"); }
    }
    renderLandingContent();
    fillAdminContentForm();
}

function renderLandingContent() {
    document.getElementById('tampil-profil').textContent = webContentCache.profil;
    document.getElementById('tampil-visimisi').textContent = webContentCache.visimisi;
    
    const keunggulanHTML = (webContentCache.keunggulan || "").split('\n').filter(i => i.trim()).map(item => 
        `<li class="flex items-start p-3 bg-white rounded-xl shadow-sm border border-gray-50"><i class="fas fa-check-circle text-emerald-500 mt-1 mr-3 text-lg"></i> <span class="text-gray-700 font-medium">${item}</span></li>`
    ).join('');
    document.getElementById('tampil-keunggulan').innerHTML = keunggulanHTML || '<li class="text-gray-500">Belum ada data</li>';

    const prestasiHTML = (webContentCache.prestasi || "").split('\n').filter(i => i.trim()).map(item => 
        `<li class="flex items-start p-3 bg-white rounded-xl shadow-sm border border-gray-50"><i class="fas fa-award text-amber-500 mt-1 mr-3 text-lg"></i> <span class="text-gray-700 font-medium">${item}</span></li>`
    ).join('');
    document.getElementById('tampil-prestasi').innerHTML = prestasiHTML || '<li class="text-gray-500">Belum ada data</li>';

    const ekskulHTML = (webContentCache.ekskul || "").split('\n').filter(i => i.trim()).map(item => 
        `<span class="bg-gradient-to-r from-indigo-50 to-blue-50 border border-indigo-100 text-indigo-800 px-5 py-2.5 rounded-full font-bold shadow-sm hover:-translate-y-1 transition transform"><i class="fas fa-hashtag text-xs mr-2 opacity-50"></i>${item}</span>`
    ).join('');
    document.getElementById('tampil-ekskul').innerHTML = ekskulHTML || '<span class="text-gray-500">Belum ada data</span>';

    const galeriHTML = (webContentCache.galeri || "").split('\n').filter(i => i.trim()).map(url => 
        `<div class="relative overflow-hidden rounded-2xl shadow-soft hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 group bg-white p-2 border border-gray-100">
            <img src="${url.trim()}" alt="Galeri" class="w-full h-48 object-cover rounded-xl" onerror="this.src='https://placehold.co/400x300/e2e8f0/475569?text=Gambar+Tidak+Tersedia'">
            <div class="absolute inset-0 bg-indigo-900/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-2xl m-2"></div>
        </div>`
    ).join('');
    document.getElementById('tampil-galeri').innerHTML = galeriHTML || '<div class="text-gray-500 text-center col-span-full">Belum ada foto galeri</div>';
}

function fillAdminContentForm() {
    document.getElementById('edit-profil').value = webContentCache.profil || "";
    document.getElementById('edit-visimisi').value = webContentCache.visimisi || "";
    document.getElementById('edit-keunggulan').value = webContentCache.keunggulan || "";
    document.getElementById('edit-ekskul').value = webContentCache.ekskul || "";
    document.getElementById('edit-prestasi').value = webContentCache.prestasi || "";
    document.getElementById('edit-galeri').value = webContentCache.galeri || "";
}

async function saveAdminContent() {
    const payload = {
        action: "saveContent",
        data: {
            profil: document.getElementById('edit-profil').value,
            visimisi: document.getElementById('edit-visimisi').value,
            keunggulan: document.getElementById('edit-keunggulan').value,
            ekskul: document.getElementById('edit-ekskul').value,
            prestasi: document.getElementById('edit-prestasi').value,
            galeri: document.getElementById('edit-galeri').value,
        }
    };

    const btn = document.getElementById('btnSaveContent');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Menyimpan...';
    btn.disabled = true;

    if(IS_PREVIEW) {
        await new Promise(r => setTimeout(r, 1000));
        webContentCache = payload.data;
        renderLandingContent();
        Swal.fire('Simpan Berhasil!', 'Data konten web disimulasikan tersimpan.', 'success');
    } else {
        try {
            const response = await fetch(GAS_URL, { method: "POST", body: JSON.stringify(payload) });
            const result = await response.json();
            if(result.status === 'success') {
                webContentCache = payload.data;
                renderLandingContent();
                Swal.fire('Simpan Berhasil!', 'Data konten website telah diperbarui!', 'success');
            } else throw new Error(result.message);
        } catch(e) {
            Swal.fire('Error', 'Gagal menyimpan konten.', 'error');
        }
    }
    btn.innerHTML = originalText;
    btn.disabled = false;
}

// --- STATISTIK ---
let globalStatsData = null;

async function loadPublicStats() {
    globalStatsData = {
        "Semua": { sekolah: { "SMPN 1 Jakarta": 45, "SMPN 2 Jakarta": 30 }, desa: { "Desa Maju": 50 }, kecamatan: { "Kecamatan Jaya": 60 }, kabupaten: { "Jakarta Selatan": 70 } },
        "2026": { sekolah: { "SMPN 1 Jakarta": 25 }, desa: { "Desa Maju": 20 }, kecamatan: { "Kecamatan Jaya": 30 }, kabupaten: { "Jakarta Selatan": 35 } }
    };

    if(!IS_PREVIEW) {
        try {
            const response = await fetch(`${GAS_URL}?action=getStats`);
            const result = await response.json();
            if(result.status === 'success') globalStatsData = result.data;
        } catch(e) {}
    }
    populateYearFilter();
    renderStatsByYear("Semua");
}

function populateYearFilter() {
    const select = document.getElementById('filterTahunStat');
    select.innerHTML = '<option value="Semua">Semua Tahun</option>';
    if(!globalStatsData) return;
    const years = Object.keys(globalStatsData).filter(k => k !== "Semua").sort((a,b) => b - a);
    years.forEach(year => select.innerHTML += `<option value="${year}">${year}</option>`);
}

function renderStatsByYear(year) {
    if(!globalStatsData || !globalStatsData[year]) return;
    const statsData = globalStatsData[year];
    renderStatList('stat-sekolah', statsData.sekolah);
    renderStatList('stat-desa', statsData.desa);
    renderStatList('stat-kecamatan', statsData.kecamatan);
    renderStatList('stat-kabupaten', statsData.kabupaten);
}

function renderStatList(elementId, dataObj) {
    const el = document.getElementById(elementId);
    if(!dataObj || Object.keys(dataObj).length === 0) {
        el.innerHTML = '<li class="text-gray-400 text-center py-4 font-medium italic">Belum ada data</li>';
        return;
    }
    const sorted = Object.entries(dataObj).sort((a,b) => b[1] - a[1]).slice(0, 5);
    el.innerHTML = sorted.map(([name, count]) => `
        <li class="flex justify-between items-center py-2.5 border-b border-gray-100 last:border-0">
            <span class="font-bold text-gray-700 truncate pr-2" title="${name}">${name}</span>
            <span class="bg-indigo-100 text-indigo-700 text-xs font-extrabold px-3 py-1 rounded-full">${count}</span>
        </li>
    `).join('');
}

// --- FUNGSI PENGUMUMAN PUBLIK ---
let pengumumanDataCache = [];
async function loadPengumumanData() {
    const tbody = document.getElementById('tbodyPengumuman');
    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-10"><i class="fas fa-spinner fa-spin text-indigo-600 text-3xl mb-3"></i><br>Memuat data...</td></tr>';
    
    if(IS_PREVIEW) {
        await new Promise(r => setTimeout(r, 1000));
        pengumumanDataCache = [
            { noDaftar: "PPDB-26002", nama: "SITI AMINAH", asalSekolah: "SMPN 2 Bandung", status: "Diterima", tahun: "2026" },
            { noDaftar: "PPDB-25004", nama: "AHMAD FAUZAN", asalSekolah: "SMPN 1 Jakarta", status: "Terverifikasi", tahun: "2025" }
        ];
        pengumumanDataCache.sort((a, b) => a.noDaftar.localeCompare(b.noDaftar));
        populatePengumumanYearFilter();
        renderPengumuman(pengumumanDataCache);
    } else {
        try {
            const response = await fetch(`${GAS_URL}?action=getData`);
            const result = await response.json();
            if(result.status === 'success') {
                pengumumanDataCache = result.data.filter(d => d.status !== 'Baru').map(d => {
                    let year = "Unknown";
                    if (d.waktuDaftar) try { year = new Date(d.waktuDaftar).getFullYear().toString(); } catch(e){}
                    if (year === "NaN" || !year) year = new Date().getFullYear().toString();
                    return { ...d, tahun: year };
                });
                pengumumanDataCache.sort((a, b) => a.noDaftar.localeCompare(b.noDaftar));
                populatePengumumanYearFilter();
                renderPengumuman(pengumumanDataCache);
            }
        } catch(e) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center py-10 text-rose-500 font-bold">Gagal memuat data pengumuman.</td></tr>';
        }
    }
}

function populatePengumumanYearFilter() {
    const select = document.getElementById('filterTahunPengumuman');
    select.innerHTML = '<option value="Semua">Semua Tahun</option>';
    if(pengumumanDataCache.length === 0) return;
    const years = [...new Set(pengumumanDataCache.map(item => item.tahun))].filter(y => y && y !== "Unknown").sort((a,b) => b - a);
    years.forEach(year => select.innerHTML += `<option value="${year}">${year}</option>`);
}

function renderPengumuman(data) {
    const tbody = document.getElementById('tbodyPengumuman');
    if(data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center py-10 text-gray-400 font-medium"><i class="fas fa-inbox text-4xl mb-3 opacity-50"></i><br>Data kosong / tidak ditemukan.</td></tr>';
        return;
    }
    tbody.innerHTML = data.map(row => {
        let statusBadge = '';
        if (row.status === 'Diterima') {
            statusBadge = '<span class="bg-emerald-100 border border-emerald-200 text-emerald-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm inline-flex items-center"><i class="fas fa-check-circle mr-1.5"></i> DITERIMA</span>';
        } else if (row.status === 'Terverifikasi') {
            statusBadge = '<span class="bg-blue-100 border border-blue-200 text-blue-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm inline-flex items-center"><i class="fas fa-clipboard-check mr-1.5"></i> TERVERIFIKASI</span>';
        } else if (row.status === 'Ditolak') {
            statusBadge = '<span class="bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm inline-flex items-center"><i class="fas fa-times-circle mr-1.5"></i> DITOLAK</span>';
        } else {
            statusBadge = `<span class="bg-gray-100 border border-gray-200 text-gray-700 text-xs font-bold px-3 py-1.5 rounded-lg shadow-sm inline-flex items-center">${row.status.toUpperCase()}</span>`;
        }
        
        return `
        <tr class="bg-white hover:bg-indigo-50/50 transition-colors">
            <td class="px-6 py-5 font-mono text-gray-500 text-xs">${row.noDaftar}</td>
            <td class="px-6 py-5 font-extrabold text-gray-900">${row.nama}</td>
            <td class="px-6 py-5 font-medium text-gray-600">${row.asalSekolah}</td>
            <td class="px-6 py-5 text-center">${statusBadge}</td>
        </tr>
        `;
    }).join('');
}

function filterPengumuman() {
    const search = document.getElementById('searchPengumuman').value.toLowerCase();
    const yearFilter = document.getElementById('filterTahunPengumuman').value;
    const filtered = pengumumanDataCache.filter(item => {
        const matchSearch = item.nama.toLowerCase().includes(search) || item.noDaftar.toLowerCase().includes(search);
        const matchYear = yearFilter === "Semua" || item.tahun === yearFilter;
        return matchSearch && matchYear;
    });
    renderPengumuman(filtered);
}

// --- LOAD DATA ADMIN ---
let adminDataCache = [];

async function syncAdminData() {
    const btn = document.getElementById('btnSyncData');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Sinkron...';
    btn.disabled = true;
    await loadAdminData();
    btn.innerHTML = originalText;
    btn.disabled = false;
    Swal.fire({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, icon: 'success', title: 'Data tersinkronisasi!' });
}

async function loadAdminData() {
    const tbody = document.getElementById('tbodyPendaftar');
    tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10"><i class="fas fa-spinner fa-spin text-indigo-600 text-3xl"></i></td></tr>';
    
    if(IS_PREVIEW) {
        await new Promise(r => setTimeout(r, 1000));
        adminDataCache = [
            { 
                noDaftar: "PPDB-26001", nama: "BUDI SANTOSO", nisn: "0012345678", nik: "32010101010101",
                tempatLahir: "Jakarta", tglLahir: "2010-05-14", jk: "Laki-laki", agama: "Islam", email: "budisantoso@gmail.com", noHpSiswa: "081122334455",
                alamat: "Jl. Merdeka No 1, RT 01/RW 02, Desa Maju, Kec. Jaya, Kode Pos 12345",
                jenisKesejahteraan: "KIP", noKesejahteraan: "KIP-12345678",
                namaAyah: "Agus Santoso", namaIbu: "Siti Rahma", pekerjaan: "Wiraswasta", pekerjaanIbu: "Ibu Rumah Tangga", penghasilan: "3 Juta - 5 Juta",
                noWA: "081234567890", asalSekolah: "SMPN 1 Jakarta", npsn: "1010101", tahunLulus: "2026",
                status: "Baru", files: "https://drive.google.com/drive", tahun: "2026",
                fileKK: "1", fileAkta: "1", fileSKL: "1", fileFoto: "1"
            }
        ];
        populateAdminYearFilter();
        renderTable(adminDataCache);
    } else {
        try {
            const response = await fetch(`${GAS_URL}?action=getData`);
            const result = await response.json();
            if(result.status === 'success') {
                adminDataCache = result.data.map(d => {
                    let year = "Unknown";
                    if (d.waktuDaftar) try { year = new Date(d.waktuDaftar).getFullYear().toString(); } catch(e){}
                    if (year === "NaN" || !year) year = new Date().getFullYear().toString();
                    return { ...d, tahun: year };
                });
                populateAdminYearFilter();
                renderTable(adminDataCache);
            }
        } catch(e) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-rose-500 font-bold">Gagal memuat data</td></tr>';
        }
    }
}

function populateAdminYearFilter() {
    const select = document.getElementById('filterTahunData');
    select.innerHTML = '<option value="Semua">Semua</option>';
    if(adminDataCache.length === 0) return;
    const years = [...new Set(adminDataCache.map(item => item.tahun))].filter(y => y && y !== "Unknown").sort((a,b) => b - a);
    years.forEach(year => select.innerHTML += `<option value="${year}">${year}</option>`);
}

function renderTable(data) {
    const tbody = document.getElementById('tbodyPendaftar');
    if(data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center py-10 text-gray-400 font-medium">Data kosong.</td></tr>';
        return;
    }
    tbody.innerHTML = data.map(row => `
        <tr class="bg-white hover:bg-gray-50/50 transition">
            <td class="px-6 py-4 font-mono text-xs text-gray-500">${row.noDaftar}</td>
            <td class="px-6 py-4 font-extrabold text-gray-900">${row.nama}</td>
            <td class="px-6 py-4 font-medium">${row.nisn}</td>
            <td class="px-6 py-4 text-indigo-600 font-medium">${row.noWA}</td>
            <td class="px-6 py-4 min-w-[140px]">
                <div class="flex flex-col space-y-1 text-xs font-bold">
                    <div class="flex items-center justify-between"><span class="text-gray-500 mr-2">KK</span> ${row.fileKK === '1' ? '<i class="fas fa-check-circle text-emerald-500 text-sm"></i>' : '<i class="fas fa-times-circle text-rose-500 text-sm"></i>'}</div>
                    <div class="flex items-center justify-between"><span class="text-gray-500 mr-2">Akta</span> ${row.fileAkta === '1' ? '<i class="fas fa-check-circle text-emerald-500 text-sm"></i>' : '<i class="fas fa-times-circle text-rose-500 text-sm"></i>'}</div>
                    <div class="flex items-center justify-between"><span class="text-gray-500 mr-2">SKL</span> ${row.fileSKL === '1' ? '<i class="fas fa-check-circle text-emerald-500 text-sm"></i>' : '<i class="fas fa-times-circle text-rose-500 text-sm"></i>'}</div>
                    <div class="flex items-center justify-between"><span class="text-gray-500 mr-2">Foto</span> ${row.fileFoto === '1' ? '<i class="fas fa-check-circle text-emerald-500 text-sm"></i>' : '<i class="fas fa-times-circle text-rose-500 text-sm"></i>'}</div>
                </div>
            </td>
            <td class="px-6 py-4">
                <select onchange="updateStatusDb('${row.noDaftar}', this.value)" class="text-xs rounded-lg px-3 py-1.5 font-bold cursor-pointer border focus:ring-2 shadow-sm outline-none transition ${row.status === 'Baru' ? 'bg-amber-50 border-amber-200 text-amber-700 focus:ring-amber-200' : (row.status === 'Terverifikasi' ? 'bg-blue-50 border-blue-200 text-blue-700 focus:ring-blue-200' : (row.status === 'Diterima' ? 'bg-emerald-50 border-emerald-200 text-emerald-700 focus:ring-emerald-200' : 'bg-rose-50 border-rose-200 text-rose-700 focus:ring-rose-200'))}">
                    <option value="Baru" ${row.status === 'Baru' ? 'selected' : ''}>Baru</option>
                    <option value="Terverifikasi" ${row.status === 'Terverifikasi' ? 'selected' : ''}>Terverifikasi</option>
                    <option value="Diterima" ${row.status === 'Diterima' ? 'selected' : ''}>Diterima</option>
                    <option value="Ditolak" ${row.status === 'Ditolak' ? 'selected' : ''}>Ditolak</option>
                </select>
            </td>
            <td class="px-6 py-4 text-center whitespace-nowrap">
                <button class="text-white bg-indigo-600 w-8 h-8 rounded-lg shadow-glossy hover:shadow-glossy-hover hover:-translate-y-0.5 transition inline-flex items-center justify-center mr-1" onclick="viewDetail('${row.noDaftar}')" title="Lihat Detail">
                    <i class="fas fa-eye text-sm"></i>
                </button>
                <button class="text-white bg-amber-500 w-8 h-8 rounded-lg shadow-glossy hover:shadow-glossy-hover hover:-translate-y-0.5 transition inline-flex items-center justify-center" onclick="openEditBerkas('${row.noDaftar}')" title="Upload Berkas Susulan">
                    <i class="fas fa-upload text-sm"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

function filterTable() {
    const search = (document.getElementById('searchData').value || '').toLowerCase().trim();
    const yearFilter = document.getElementById('filterTahunData') ? document.getElementById('filterTahunData').value : "Semua";
    const filtered = adminDataCache.filter(item => {
        const safeNama = String(item.nama || '').toLowerCase();
        const safeNisn = String(item.nisn || '').toLowerCase();
        const safeNoDaftar = String(item.noDaftar || '').toLowerCase();
        const matchSearch = safeNama.includes(search) || safeNisn.includes(search) || safeNoDaftar.includes(search);
        const matchYear = yearFilter === "Semua" || String(item.tahun) === String(yearFilter);
        return matchSearch && matchYear;
    });
    renderTable(filtered);
}

function printReport() {
    const search = (document.getElementById('searchData').value || '').toLowerCase().trim();
    const yearFilter = document.getElementById('filterTahunData') ? document.getElementById('filterTahunData').value : "Semua";

    const filtered = adminDataCache.filter(item => {
        const safeNama = String(item.nama || '').toLowerCase();
        const safeNisn = String(item.nisn || '').toLowerCase();
        const safeNoDaftar = String(item.noDaftar || '').toLowerCase();
        const matchSearch = safeNama.includes(search) || safeNisn.includes(search) || safeNoDaftar.includes(search);
        const matchYear = yearFilter === "Semua" || String(item.tahun) === String(yearFilter);
        return matchSearch && matchYear;
    });

    if (filtered.length === 0) {
        Swal.fire('Info', 'Tidak ada data pendaftar untuk dicetak.', 'info');
        return;
    }

    filtered.sort((a, b) => String(a.noDaftar || '').localeCompare(String(b.noDaftar || '')));

    const appName = document.getElementById('tampil-nama-aplikasi').innerText;
    const filterText = yearFilter === "Semua" ? "Semua Tahun" : "Tahun " + yearFilter;
    const printDate = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    
    let html = `
        <html>
        <head>
            <title>Cetak Laporan - ${appName}</title>
            <style>
                body { font-family: 'Times New Roman', Times, serif; padding: 20px; font-size: 12px; }
                .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px; }
                h2 { margin: 0 0 5px 0; font-size: 18px; text-transform: uppercase; }
                p { margin: 0; font-size: 12px; }
                table { width: 100%; border-collapse: collapse; margin-top: 15px; }
                th, td { border: 1px solid #000; padding: 6px 8px; text-align: left; }
                th { background-color: #f0f0f0; font-weight: bold; text-align: center; }
                .text-center { text-align: center; }
                .footer { margin-top: 30px; text-align: right; }
                @media print { @page { margin: 1cm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
            </style>
        </head>
        <body>
            <div class="header"><h2>Laporan Data Calon Peserta Didik Baru</h2><h2>${appName}</h2><p>Filter: ${filterText} | Dicetak: ${printDate}</p></div>
            <table>
                <thead><tr><th width="4%">No</th><th width="12%">No. Daftar</th><th width="20%">Nama Lengkap</th><th width="9%">NISN</th><th width="4%">L/P</th><th width="17%">Asal Sekolah</th><th width="18%">Rincian Berkas</th><th width="16%">Status</th></tr></thead>
                <tbody>
    `;
    
    filtered.forEach((row, idx) => {
        let jkShort = row.jk === 'Laki-laki' ? 'L' : (row.jk === 'Perempuan' ? 'P' : '-');
        let kkStatus = row.fileKK === '1' ? '✔' : '❌';
        let aktaStatus = row.fileAkta === '1' ? '✔' : '❌';
        let sklStatus = row.fileSKL === '1' ? '✔' : '❌';
        let fotoStatus = row.fileFoto === '1' ? '✔' : '❌';
        
        let berkasHTML = `<div style="font-size:10px; line-height:1.4;">KK:${kkStatus} &nbsp; Akta:${aktaStatus}<br>SKL:${sklStatus} &nbsp; Foto:${fotoStatus}</div>`;
        let safeNisn = row.nisn || '-';
        let safeAsalSekolah = row.asalSekolah || '-';
        let safeNama = row.nama || '-';
        let safeNoDaftar = row.noDaftar || '-';
        let safeStatus = row.status || '-';

        html += `<tr><td class="text-center">${idx + 1}</td><td class="text-center">${safeNoDaftar}</td><td>${safeNama}</td><td class="text-center">${safeNisn}</td><td class="text-center">${jkShort}</td><td>${safeAsalSekolah}</td><td class="text-left font-bold">${berkasHTML}</td><td class="text-center">${safeStatus}</td></tr>`;
    });

    html += `</tbody></table><div class="footer"><p>Mengetahui,</p><br><br><br><p><b>Panitia PPDB</b></p></div><script>window.onload=function(){setTimeout(function(){window.print();window.close();},500);}<\/script></body></html>`;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(html);
    printWindow.document.close();
}

async function updateStatusDb(noDaftar, newStatus) {
    const idx = adminDataCache.findIndex(d => d.noDaftar === noDaftar);
    if(idx !== -1) adminDataCache[idx].status = newStatus;
    renderTable(adminDataCache); 

    if(IS_PREVIEW) return Swal.fire({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, icon: 'success', title: `Simpan Berhasil: Status diubah.` });

    try {
        const response = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "updateStatus", noDaftar: noDaftar, newStatus: newStatus }) });
        const result = await response.json();
        if(result.status === 'success') Swal.fire({ toast: true, position: 'top-end', showConfirmButton: false, timer: 3000, icon: 'success', title: 'Simpan Berhasil: Status tersimpan!' });
        else throw new Error(result.message);
    } catch(e) { Swal.fire('Error', 'Gagal update: ' + e.message, 'error'); }
}

function viewDetail(noDaftar) {
    const data = adminDataCache.find(d => d.noDaftar === noDaftar);
    if(!data) return;

    document.getElementById('dtl-noDaftar').textContent = data.noDaftar;
    document.getElementById('dtl-nama').textContent = data.nama;
    document.getElementById('dtl-nisn-nik').textContent = `${data.nisn} / ${data.nik}`;
    
    let tgl = data.tglLahir;
    if(tgl && tgl.includes('T')) tgl = tgl.split('T')[0];
    document.getElementById('dtl-ttl').textContent = `${data.tempatLahir}, ${tgl}`;
    
    document.getElementById('dtl-jk').textContent = data.jk;
    document.getElementById('dtl-agama').textContent = data.agama;
    document.getElementById('dtl-email').textContent = data.email || "-";
    document.getElementById('dtl-noHpSiswa').textContent = data.noHpSiswa || "-";
    document.getElementById('dtl-kesejahteraan').textContent = data.jenisKesejahteraan && data.jenisKesejahteraan !== "Tidak Ada" ? `${data.jenisKesejahteraan} (${data.noKesejahteraan})` : "Tidak Ada";
    
    let kkIcon = data.fileKK === '1' ? '<i class="fas fa-check-circle text-emerald-500"></i>' : '<i class="fas fa-times-circle text-rose-500"></i>';
    let aktaIcon = data.fileAkta === '1' ? '<i class="fas fa-check-circle text-emerald-500"></i>' : '<i class="fas fa-times-circle text-rose-500"></i>';
    let sklIcon = data.fileSKL === '1' ? '<i class="fas fa-check-circle text-emerald-500"></i>' : '<i class="fas fa-times-circle text-rose-500"></i>';
    let fotoIcon = data.fileFoto === '1' ? '<i class="fas fa-check-circle text-emerald-500"></i>' : '<i class="fas fa-times-circle text-rose-500"></i>';
    document.getElementById('dtl-rincian-berkas').innerHTML = `
        <div class="flex flex-wrap gap-3 text-xs font-bold text-gray-700">
            <div class="bg-white px-2 py-1 rounded border border-gray-200">KK: ${kkIcon}</div>
            <div class="bg-white px-2 py-1 rounded border border-gray-200">Akta: ${aktaIcon}</div>
            <div class="bg-white px-2 py-1 rounded border border-gray-200">SKL: ${sklIcon}</div>
            <div class="bg-white px-2 py-1 rounded border border-gray-200">Foto: ${fotoIcon}</div>
        </div>
    `;
    document.getElementById('dtl-alamat').textContent = data.alamat;
    document.getElementById('dtl-ortu').textContent = `${data.namaAyah} / ${data.namaIbu}`;
    document.getElementById('dtl-pekerjaan').textContent = data.pekerjaan + " / " + (data.pekerjaanIbu || "-");
    document.getElementById('dtl-penghasilan').textContent = data.penghasilan;
    document.getElementById('dtl-nowa').textContent = data.noWA;
    document.getElementById('dtl-sekolah').textContent = data.asalSekolah;
    document.getElementById('dtl-npsn').textContent = data.npsn;
    document.getElementById('dtl-lulus').textContent = data.tahunLulus;
    
    const btnBerkas = document.getElementById('dtl-berkas-btn');
    if(data.files && data.files.startsWith('http')) {
        btnBerkas.href = data.files;
        btnBerkas.classList.remove('hidden');
        btnBerkas.onclick = null;
    } else {
        btnBerkas.href = "#";
        btnBerkas.onclick = (e) => { e.preventDefault(); Swal.fire('Info', 'Pendaftar ini belum melengkapi/mengupload satupun berkas.', 'info'); }
    }
    document.getElementById('detailModal').classList.replace('hidden', 'flex');
}

function closeDetailModal() { document.getElementById('detailModal').classList.replace('flex', 'hidden'); }

async function sendBroadcast() {
    const msg = document.getElementById('broadcastMsg').value;
    if(!msg) return Swal.fire('Error', 'Pesan kosong!', 'warning');
    if(adminDataCache.length === 0) return Swal.fire('Error', 'Tidak ada kontak!', 'error');
    const btn = document.getElementById('btnBroadcast');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i> Mengirim...';
    btn.disabled = true;

    const numbers = adminDataCache.map(d => d.noWA);
    if(IS_PREVIEW) {
        await new Promise(r => setTimeout(r, 2000));
        Swal.fire('Berhasil', `Broadcast simulasi terkirim.`, 'success');
        document.getElementById('broadcastMsg').value = '';
    } else {
        try {
            const response = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "broadcastWA", msg: msg, numbers: numbers }) });
            const result = await response.json();
            if(result.status === 'success') {
                Swal.fire('Berhasil', result.message, 'success');
                document.getElementById('broadcastMsg').value = '';
            } else throw new Error(result.message);
        } catch(e) { Swal.fire('Gagal', e.message, 'error'); }
    }
    btn.innerHTML = originalText;
    btn.disabled = false;
}

async function loadSettings() {
    try {
        const response = await fetch(`${GAS_URL}?action=getSettings`);
        const result = await response.json();
        document.getElementById('apiEndpoint').value = result.data.endpoint || '';
        document.getElementById('apiToken').value = result.data.token || '';
        document.getElementById('apiTahunAjaran').value = result.data.tahun || '2026/2027';
        document.getElementById('apiNamaAplikasi').value = result.data.namaAplikasi || 'PPDB ONLINE';
        document.getElementById('apiJudulHero').value = result.data.judulHero || 'Penerimaan Peserta Didik Baru';
        document.getElementById('apiKuota').value = result.data.kuota || '100';
    } catch(e) {}
}

async function saveSettings() {
    const endpoint = document.getElementById('apiEndpoint').value;
    const token = document.getElementById('apiToken').value;
    const tahun = document.getElementById('apiTahunAjaran').value;
    const namaAplikasi = document.getElementById('apiNamaAplikasi').value;
    const judulHero = document.getElementById('apiJudulHero').value;
    const kuota = document.getElementById('apiKuota').value;
    
    if(IS_PREVIEW) {
        document.getElementById('tampil-tahun-ajaran').innerText = "Tahun Ajaran " + (tahun || "2026/2027");
        document.getElementById('tampil-nama-aplikasi').innerText = (namaAplikasi || "PPDB ONLINE");
        document.title = (namaAplikasi || "PPDB Online") + " - Pendaftaran Siswa Baru";
        document.getElementById('tampil-judul-hero').innerText = (judulHero || "Penerimaan Peserta Didik Baru");
        document.getElementById('tampil-kuota').innerText = kuota || '100';
        return Swal.fire('Simpan Berhasil!', 'Pengaturan tersimpan.', 'success');
    }
    
    try {
        const response = await fetch(GAS_URL, { method: "POST", body: JSON.stringify({ action: "saveSettings", endpoint, token, tahun, namaAplikasi, judulHero, kuota }) });
        document.getElementById('tampil-tahun-ajaran').innerText = "Tahun Ajaran " + tahun;
        document.getElementById('tampil-nama-aplikasi').innerText = namaAplikasi;
        document.title = namaAplikasi + " - Pendaftaran Siswa Baru";
        document.getElementById('tampil-judul-hero').innerText = judulHero;
        document.getElementById('tampil-kuota').innerText = kuota;
        Swal.fire('Simpan Berhasil!', 'Pengaturan berhasil disimpan.', 'success');
    } catch(e) { Swal.fire('Error', 'Gagal menyimpan.', 'error'); }
}

async function loadPublicSettings() {
    if(IS_PREVIEW) {
        document.getElementById('tampil-kuota').innerText = "150";
        document.getElementById('tampil-total-pendaftar').innerText = "2";
        return;
    }
    try {
        const response = await fetch(`${GAS_URL}?action=getSettings`);
        const result = await response.json();
        if(result.status === 'success' && result.data) {
            if(result.data.tahun) document.getElementById('tampil-tahun-ajaran').innerText = "Tahun Ajaran " + result.data.tahun;
            if(result.data.namaAplikasi) {
                document.getElementById('tampil-nama-aplikasi').innerText = result.data.namaAplikasi;
                document.title = result.data.namaAplikasi + " - Pendaftaran Siswa Baru";
            }
            if(result.data.judulHero) document.getElementById('tampil-judul-hero').innerText = result.data.judulHero;
            document.getElementById('tampil-kuota').innerText = result.data.kuota || "100";
            document.getElementById('tampil-total-pendaftar').innerText = result.data.totalPendaftar || "0";
        }
    } catch(e) {
        document.getElementById('tampil-kuota').innerText = "-";
        document.getElementById('tampil-total-pendaftar').innerText = "-";
    }
}

// INIT LOAD
document.addEventListener('DOMContentLoaded', () => {
    loadWebsiteContent();
    loadPublicStats();
    loadPengumumanData();
    loadPublicSettings();
    if(localStorage.getItem('adminLoggedIn') === 'true') {
        loginSuccess(false);
    }
});
