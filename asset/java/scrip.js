
        document.addEventListener('DOMContentLoaded', () => {
            checkLoginStatus();
            setupEventListeners();
            loadFaceApiModels();
        });

        // Data Jadwal
        const defaultScheduleData = [
            { hari: 'Senin', jam: '08:00-10:00', ruang: 'Lab. Komputer 301', matkul: 'Pemrograman Web', kelas: 'TI-3A', dosen: 'Dr. Budi Santoso, M.Kom.', foto: 'https://i.pravatar.cc/150?img=32' },
            { hari: 'Senin', jam: '13:00-15:00', ruang: 'R. 204', matkul: 'Kalkulus II', kelas: 'TI-3A', dosen: 'Prof. Siti Aminah, M.Si.', foto: 'https://i.pravatar.cc/150?img=19' },
            { hari: 'Selasa', jam: '07:30-09:30', ruang: 'Lab. Jaringan', matkul: 'Sistem Operasi', kelas: 'TI-3B', dosen: 'Ir. Ahmad Fadli, M.T.', foto: 'https://i.pravatar.cc/150?img=12' },
            { hari: 'Rabu', jam: '10:00-12:00', ruang: 'R. 105', matkul: 'Bahasa Inggris', kelas: 'TI-3A', dosen: 'Maya Putri, S.Hum.', foto: 'https://i.pravatar.cc/150?img=47' },
            { hari: 'Rabu', jam: '13:00-15:00', ruang: 'Lab. Komputer 302', matkul: 'Basis Data', kelas: 'TI-3B', dosen: 'Reza Pratama, S.Kom., M.Kom.', foto: 'https://i.pravatar.cc/150?img=68' },
            { hari: 'Kamis', jam: '09:00-11:00', ruang: 'R. 301', matkul: 'Jaringan Komputer', kelas: 'TI-3A', dosen: 'Dr. Indah Permata, M.Eng.', foto: 'https://i.pravatar.cc/150?img=36' },
            { hari: 'Jumat', jam: '08:00-10:00', ruang: 'Aula', matkul: 'Seminar Teknologi', kelas: 'TI-3A & B', dosen: 'Dr. Budi Santoso, M.Kom.', foto: 'https://i.pravatar.cc/150?img=32' },
            { hari: 'Jumat', jam: '13:00-15:00', ruang: 'Lab. Komputer 301', matkul: 'Praktikum Pemrograman', kelas: 'TI-3B', dosen: 'Ahmad Fauzi, S.Kom., M.Cs.', foto: 'https://i.pravatar.cc/150?img=3' }
        ];
        let isEditMode = false;
        let scheduleData = [];

        // Variabel untuk Face Recognition
        let isModelLoaded = false;
        let video;
        let registeredFaceDescriptor = null;

        // --- Fungsi Utama ---
        function setupEventListeners() {
            // Login Form
            document.getElementById('login-form').addEventListener('submit', handleLogin);
            // Face Recognition
            document.getElementById('open-face-modal-btn').onclick = openModal;
            document.querySelector('.close').onclick = closeModal;
            document.getElementById('start-camera-btn').onclick = startVideo;
            document.getElementById('register-face-btn').onclick = registerFace;
            document.getElementById('login-face-btn').onclick = loginWithFace;
            // Schedule
            document.getElementById('logout-btn').addEventListener('click', handleLogout);
            document.getElementById('toggle-edit-btn').addEventListener('click', toggleEditMode);
            document.getElementById('add-schedule-btn').addEventListener('click', addNewSchedule);
            document.getElementById('table-body').addEventListener('click', handleTableAction);
        }

        function checkLoginStatus() {
            const loginState = localStorage.getItem('loginState');
            if (loginState === 'true') {
                showSchedulePage();
            } else {
                showLoginPage();
            }
        }

        // --- Fungsi Login ---
        function handleLogin(event) {
            event.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value.trim();
            const errorDiv = document.getElementById('login-error');

            if (username === 'Meson wakerkwa' && password === '220401048') {
                localStorage.setItem('loginState', 'true');
                localStorage.setItem('username', username);
                showSchedulePage();
                errorDiv.textContent = '';
            } else {
                errorDiv.textContent = 'Username atau Password salah!';
            }
        }

        // --- Fungsi Face Recognition ---
        async function loadFaceApiModels() {
            const statusEl = document.getElementById('status');
            try {
                const MODEL_URL = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights';
                await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
                await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
                await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);
                isModelLoaded = true;
                statusEl.textContent = 'Model berhasil dimuat. Silakan mulai kamera.';
            } catch (e) {
                statusEl.textContent = 'Gagal memuat model. Periksa koneksi internet Anda.';
                console.error(e);
            }
        }

        async function startVideo() {
            const statusEl = document.getElementById('status');
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
                video.srcObject = stream;
                statusEl.textContent = 'Arahkan wajah Anda ke kamera.';
                document.getElementById('register-face-btn').style.display = 'inline-block';
                document.getElementById('login-face-btn').style.display = 'inline-block';
            } catch (err) {
                statusEl.textContent = 'Tidak dapat mengakses kamera. Berikan izin terlebih dahulu.';
                console.error(err);
            }
        }

        async function registerFace() {
            if (!isModelLoaded) { alert('Model belum dimuat.'); return; }
            const statusEl = document.getElementById('status');
            const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
            if (detection) {
                registeredFaceDescriptor = detection.descriptor;
                localStorage.setItem('registeredFace', JSON.stringify(Array.from(registeredFaceDescriptor)));
                statusEl.textContent = 'Wajah berhasil didaftarkan! Anda sekarang bisa login.';
            } else {
                statusEl.textContent = 'Wajah tidak terdeteksi. Coba lagi.';
            }
        }

        async function loginWithFace() {
            if (!isModelLoaded) { alert('Model belum dimuat.'); return; }
            const statusEl = document.getElementById('status');
            const storedDescriptor = localStorage.getItem('registeredFace');
            if (!storedDescriptor) { statusEl.textContent = 'Belum ada wajah yang terdaftar.'; return; }

            const detection = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceDescriptor();
            if (detection) {
                const newDescriptor = detection.descriptor;
                const oldDescriptor = new Float32Array(JSON.parse(storedDescriptor));
                const distance = faceapi.euclideanDistance(newDescriptor, oldDescriptor);
                if (distance < 0.6) {
                    statusEl.textContent = 'Login berhasil! Mengalihkan...';
                    // Login sebagai user utama
                    localStorage.setItem('loginState', 'true');
                    localStorage.setItem('username', 'Meson wakerkwa');
                    setTimeout(() => { closeModal(); showSchedulePage(); }, 1500);
                } else {
                    statusEl.textContent = 'Wajah tidak cocok. Coba lagi.';
                }
            } else {
                statusEl.textContent = 'Wajah tidak terdeteksi. Coba lagi.';
            }
        }

        function openModal() { document.getElementById('face-modal').style.display = 'block'; }
        function closeModal() {
            document.getElementById('face-modal').style.display = 'none';
            if (video && video.srcObject) {
                video.srcObject.getTracks().forEach(track => track.stop());
            }
        }

        // --- Fungsi Halaman & Jadwal ---
        function showLoginPage() { /* ... */ }
        function showSchedulePage() { /* ... */ }
        function handleLogout() { /* ... */ }
        function loadScheduleData() { /* ... */ }
        function saveScheduleData() { /* ... */ }
        function toggleEditMode() { /* ... */ }
        function renderTable() { /* ... */ }
        function handleTableAction(event) { /* ... */ }
        function saveRow(index) { /* ... */ }
        function deleteRow(index) { /* ... */ }
        function addNewSchedule() { /* ... */ }
        
        // Inisialisasi elemen video
        window.onload = () => { video = document.getElementById('video'); };
        
        // Isi fungsi-fungsi yang sudah ada sebelumnya
        function showLoginPage() { document.body.style.backgroundColor = '#FFC107'; document.getElementById('login-page').style.display = 'flex'; document.getElementById('schedule-page').style.display = 'none'; }
        function showSchedulePage() { document.body.style.backgroundColor = '#f4f7f6'; document.getElementById('login-page').style.display = 'none'; document.getElementById('schedule-page').style.display = 'block'; const username = localStorage.getItem('username') || 'User'; document.getElementById('welcome-user').textContent = username; loadScheduleData(); renderTable(); }
        function handleLogout() { localStorage.removeItem('loginState'); localStorage.removeItem('username'); isEditMode = false; showLoginPage(); }
        function loadScheduleData() { const storedData = localStorage.getItem('scheduleData'); if (storedData) { scheduleData = JSON.parse(storedData); } else { scheduleData = [...defaultScheduleData]; saveScheduleData(); } }
        function saveScheduleData() { localStorage.setItem('scheduleData', JSON.stringify(scheduleData)); }
        function toggleEditMode() { isEditMode = !isEditMode; const btn = document.getElementById('toggle-edit-btn'); const addBtn = document.getElementById('add-schedule-btn'); const actionColHeader = document.querySelector('.action-col'); if (isEditMode) { btn.textContent = '👁️ View Mode'; addBtn.style.display = 'inline-block'; actionColHeader.style.display = 'table-cell'; } else { btn.textContent = '✏️ Edit Mode'; addBtn.style.display = 'none'; actionColHeader.style.display = 'none'; } renderTable(); }
        function renderTable() { const tableBody = document.getElementById('table-body'); tableBody.innerHTML = ''; scheduleData.forEach((item, index) => { const row = document.createElement('tr'); if (isEditMode) { row.innerHTML = `<td><input type="text" value="${item.hari}" data-field="hari" data-index="${index}"></td><td><input type="text" value="${item.jam}" data-field="jam" data-index="${index}"></td><td><input type="text" value="${item.ruang}" data-field="ruang" data-index="${index}"></td><td><input type="text" value="${item.matkul}" data-field="matkul" data-index="${index}"></td><td><input type="text" value="${item.kelas}" data-field="kelas" data-index="${index}"></td><td><input type="text" value="${item.dosen}" data-field="dosen" data-index="${index}"></td><td><input type="text" value="${item.foto}" data-field="foto" data-index="${index}"></td><td class="action-buttons"><button class="btn-save" data-index="${index}">💾 Save</button><button class="btn-delete" data-index="${index}">🗑️ Delete</button></td>`; } else { row.innerHTML = `<td>${item.hari}</td><td>${item.jam}</td><td>${item.ruang}</td><td>${item.matkul}</td><td>${item.kelas}</td><td>${item.dosen}</td><td><img src="${item.foto}" alt="Foto ${item.dosen}" onerror="this.src='https://placehold.co/50x50/cccccc/ffffff?text=ERR'"></td>`; } tableBody.appendChild(row); }); }
        function handleTableAction(event) { const target = event.target; const index = target.dataset.index; if (target.classList.contains('btn-save')) { saveRow(index); } else if (target.classList.contains('btn-delete')) { deleteRow(index); } }
        function saveRow(index) { const inputs = document.querySelectorAll(`input[data-index="${index}"]`); const updatedItem = {}; inputs.forEach(input => { updatedItem[input.dataset.field] = input.value; }); scheduleData[index] = updatedItem; saveScheduleData(); alert('Jadwal berhasil disimpan!'); renderTable(); }
        function deleteRow(index) { if (confirm('Apakah Anda yakin ingin menghapus jadwal ini?')) { scheduleData.splice(index, 1); saveScheduleData(); renderTable(); } }
        function addNewSchedule() { const newItem = { hari: 'Hari Baru', jam: '00:00-00:00', ruang: 'Ruang Baru', matkul: 'Mata Kuliah Baru', kelas: 'Kelas Baru', dosen: 'Nama Dosen Baru', foto: 'https://placehold.co/50x50/cccccc/ffffff?text=NEW' }; scheduleData.push(newItem); saveScheduleData(); renderTable(); window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' }); }

    