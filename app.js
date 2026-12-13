(() => {
  const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model';
  const MATCH_THRESHOLD = 0.56;
  const STORE = { workers: 'qrdemo.workers.v1', logs: 'qrdemo.logs.v1', site: 'qrdemo.site.v1' };
  const $ = (id) => document.getElementById(id);
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  let workers = read(STORE.workers, []);
  let logs = read(STORE.logs, []);
  let site = read(STORE.site, { name: 'Baş ofis', lat: null, lon: null, radius: 150 });
  let selectedPhoto = null;
  let modelsReady = false;
  let deferredInstallPrompt = null;

  function setModelStatus(text, state = '') {
    const node = $('modelStatus');
    if (!node) return;
    node.className = `model-status ${state}`;
    node.innerHTML = state === 'ready' ? `<span>✓</span> ${text}` : state === 'error' ? `<span>!</span> ${text}` : `<span class="spinner"></span> ${text}`;
  }
  async function loadModels() {
    try {
      if (!window.faceapi) throw new Error('Üz tanıma kitabxanası yüklənmədi. İnternet bağlantısını yoxlayın.');
      await Promise.all([
        faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
        faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
        faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
      ]);
      modelsReady = true;
      setModelStatus('Üz tanıma hazırdır', 'ready');
      if ($('checkInButton')) $('checkInButton').disabled = !selectedPhoto;
    } catch (error) {
      setModelStatus('Model yüklənmədi — interneti yoxlayın', 'error');
      console.error(error);
    }
  }
  function descriptorFromFile(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = async () => {
        try {
          const result = await faceapi.detectAllFaces(image, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45 }))
            .withFaceLandmarks().withFaceDescriptors();
          URL.revokeObjectURL(url);
          if (!result.length) return reject(new Error('Şəkildə üz tapılmadı. Daha aydın şəkil seçin.'));
          if (result.length > 1) return reject(new Error('Şəkildə yalnız bir nəfər olmalıdır.'));
          resolve(Array.from(result[0].descriptor));
        } catch (error) { URL.revokeObjectURL(url); reject(error); }
      };
      image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Şəkil açıla bilmədi.')); };
      image.src = url;
    });
  }
  function showTab(name) {
    document.querySelectorAll('.tab').forEach((tab) => tab.classList.toggle('active', tab.dataset.tab === name));
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.toggle('active', panel.id === `tab-${name}`));
  }
  function renderWorkers() {
    $('workerCount').textContent = workers.length;
    $('emptyWorkers').classList.toggle('hidden', workers.length > 0);
    $('workersList').innerHTML = workers.map((worker) => `
      <article class="worker-card"><div class="avatar">${escapeHtml(initials(worker.name))}</div>
        <div class="worker-details"><strong>${escapeHtml(worker.name)}</strong><small>${escapeHtml(worker.code)} · üz üçün ${worker.descriptors.length} şəkil</small></div>
        <span class="photo-count">Bu brauzerdə qeydiyyatlı</span><button class="delete-worker" data-delete-worker="${escapeHtml(worker.id)}">Sil</button></article>`).join('');
    document.querySelectorAll('[data-delete-worker]').forEach((button) => button.addEventListener('click', () => {
      workers = workers.filter((worker) => worker.id !== button.dataset.deleteWorker);
      write(STORE.workers, workers); renderWorkers();
    }));
  }
  function renderLogs() {
    $('logCount').textContent = logs.length;
    $('emptyAttendance').classList.toggle('hidden', logs.length > 0);
    const ordered = [...logs].reverse();
    $('attendanceList').innerHTML = logs.length ? `<table class="attendance-table"><thead><tr><th>İşçi</th><th>Hadisə</th><th>Tarix və saat</th><th>GPS</th></tr></thead><tbody>${ordered.map((log) => `
      <tr><td><strong>${escapeHtml(log.name)}</strong><br><small>${escapeHtml(log.code)}</small></td><td><span class="badge ${log.type === 'Çıxış' ? 'exit' : ''}">${escapeHtml(log.type)}</span></td><td>${escapeHtml(new Date(log.time).toLocaleString('az-AZ'))}</td><td>${log.gps ? `${Math.round(log.distance ?? 0)} m` : 'Demo sınağı'}</td></tr>`).join('')}</tbody></table>` : '';
  }
  function renderSite() {
    $('siteName').value = site.name || 'Baş ofis';
    $('siteLat').value = site.lat ?? '';
    $('siteLon').value = site.lon ?? '';
    $('siteRadius').value = site.radius || 150;
    $('qrSiteName').textContent = site.name || 'Baş ofis';
    $('attendanceSiteName').textContent = (site.name || 'Baş ofis').toLocaleUpperCase('az-AZ');
  }
  function renderQr() {
    if (typeof QRCode === 'undefined' || !$('qrCanvas')) return;
    const url = new URL(location.href);
    url.search = '?mode=scan&site=main';
    $('qrUrl').textContent = url.toString();
    const publicHttps = location.protocol === 'https:' && !['localhost', '127.0.0.1'].includes(location.hostname);
    $('qrFinePrint').textContent = publicHttps
      ? 'Telefonla əvvəlcə bu HTTPS ünvanını açıb işçini həmin brauzerdə qeydiyyata al; sonra kompüterdəki QR-ı skan et. Demo məlumatları cihazlar arasında paylaşılmır.'
      : 'Lokal link yalnız bu kompüterdə açılır. Telefonla sınaq üçün tətbiqi təhlükəsiz HTTPS ünvanında açmaq lazımdır.';
    $('qrCanvas').innerHTML = '';
    const size = Math.min(260, Math.max(200, window.innerWidth - 90));
    new QRCode($('qrCanvas'), { text: url.toString(), width: size, height: size, colorDark: '#17243b', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  }
  function initials(name) { return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || '').join('').toLocaleUpperCase('az-AZ'); }
  function escapeHtml(value) { return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
  function matchFace(descriptor) {
    let best = null;
    for (const worker of workers) for (const known of worker.descriptors) {
      const distance = faceapi.euclideanDistance(descriptor, known);
      if (!best || distance < best.distance) best = { worker, distance };
    }
    return best && best.distance <= MATCH_THRESHOLD ? best : null;
  }
  function nextEvent(workerId) {
    const today = new Date().toDateString();
    const last = [...logs].reverse().find((log) => log.workerId === workerId && new Date(log.time).toDateString() === today);
    return last?.type === 'Gəliş' ? 'Çıxış' : 'Gəliş';
  }
  function distanceMeters(lat1, lon1, lat2, lon2) {
    const rad = (value) => value * Math.PI / 180;
    const dLat = rad(lat2 - lat1); const dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('Bu brauzer GPS vermir.'));
      navigator.geolocation.getCurrentPosition((pos) => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude, accuracy: pos.coords.accuracy }),
        (error) => reject(new Error(error.message || 'GPS icazəsi alınmadı.')), { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
    });
  }
  async function verifyAttendance() {
    const message = $('attendanceMessage');
    const button = $('checkInButton');
    message.className = 'result-message'; message.textContent = 'Şəkil yoxlanılır…'; button.disabled = true;
    try {
      if (!selectedPhoto) throw new Error('Əvvəlcə selfi çəkin və ya şəkil seçin.');
      if (!workers.length) throw new Error('İşçi qeydiyyatda yoxdur. Əvvəl admin panelində işçi əlavə edin.');
      const descriptor = await descriptorFromFile(selectedPhoto);
      const match = matchFace(descriptor);
      if (!match) throw new Error('Üz tanınmadı. Daha aydın selfi çəkin və ya admin panelində yeni qeydiyyat şəkli əlavə edin.');
      message.textContent = `${match.worker.name} tanındı. GPS yoxlanılır…`;
      let position = null; let distance = null; let gpsPassed = false;
      if ($('simulateGps').checked) { gpsPassed = true; }
      else {
        position = await getPosition();
        if (site.lat == null || site.lon == null) throw new Error('İş yerinin GPS koordinatı təyin edilməyib. Admin panelində GPS-i qurun.');
        distance = distanceMeters(site.lat, site.lon, position.lat, position.lon);
        gpsPassed = distance <= Number(site.radius || 150);
        if (!gpsPassed) throw new Error(`GPS yoxlaması keçmədi: iş yerindən ${Math.round(distance)} m uzaqdasınız (limit ${site.radius} m).`);
      }
      const type = nextEvent(match.worker.id);
      logs.push({ workerId: match.worker.id, name: match.worker.name, code: match.worker.code, type, time: new Date().toISOString(), gps: ! $('simulateGps').checked, distance });
      write(STORE.logs, logs); renderLogs();
      message.className = 'result-message success';
      message.textContent = `${match.worker.name} tanındı — ${type.toLocaleLowerCase('az-AZ')} qeydə alındı${distance == null ? ' (sınaq məkanı)' : ` · iş yerindən ${Math.round(distance)} m`}.`;
      $('photoPreview').innerHTML = '<span class="camera-glyph">✓</span><span>Yoxlama tamamlandı</span>';
    } catch (error) {
      message.className = 'result-message error'; message.textContent = error.message || 'Yoxlama alınmadı. Yenidən cəhd edin.';
    } finally { button.disabled = !modelsReady || !selectedPhoto; }
  }
  async function captureLocation() {
    const status = $('siteMessage'); status.textContent = 'GPS yeri alınır…';
    try {
      const position = await getPosition();
      $('siteLat').value = position.lat.toFixed(6); $('siteLon').value = position.lon.toFixed(6);
      status.textContent = `Koordinat alındı (təxmini dəqiqlik ${Math.round(position.accuracy)} m). Yadda saxlamağı unutmayın.`;
    } catch (error) { status.textContent = `GPS alınmadı: ${error.message}`; }
  }
  function setViewFromUrl() {
    const scan = new URLSearchParams(location.search).get('mode') === 'scan';
    $('adminView').classList.toggle('hidden', scan);
    $('attendanceView').classList.toggle('hidden', !scan);
    if (scan) $('attendanceSiteName').textContent = (site.name || 'Baş ofis').toLocaleUpperCase('az-AZ');
  }
  function downloadCsv() {
    const csv = [['İşçi', 'Kod', 'Hadisə', 'Tarix', 'GPS məsafəsi (m)'], ...[...logs].reverse().map((log) => [log.name, log.code, log.type, new Date(log.time).toLocaleString('az-AZ'), log.distance == null ? 'sınaq' : Math.round(log.distance)])]
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })); link.download = 'davamiyyet-demo.csv'; link.click(); URL.revokeObjectURL(link.href);
  }
  function init() {
    if (window.isSecureContext === false) $('secureNotice').classList.remove('hidden');
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register(new URL('./service-worker.js', location.href)).catch((error) => console.warn('Service worker qeydiyyatı alınmadı:', error));
    }
    const installButton = $('installApp');
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault(); deferredInstallPrompt = event; installButton.classList.remove('hidden');
    });
    installButton.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      await deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null; installButton.classList.add('hidden');
    });
    window.addEventListener('appinstalled', () => { deferredInstallPrompt = null; installButton.classList.add('hidden'); });
    document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => showTab(tab.dataset.tab)));
    $('openAddWorker').addEventListener('click', () => $('workerDialog').showModal());
    $('emptyAddWorker').addEventListener('click', () => $('workerDialog').showModal());
    $('closeWorker').addEventListener('click', () => $('workerDialog').close());
    $('backToAdmin').addEventListener('click', () => { location.href = location.pathname; });
    $('openAttendance').addEventListener('click', () => { location.href = `?mode=scan&site=main`; });
    $('downloadQr').addEventListener('click', () => {
      const qrImage = $('qrCanvas').querySelector('canvas, img');
      if (!qrImage) return;
      const link = document.createElement('a'); link.download = 'davamiyyet-qr.png';
      link.href = qrImage.tagName === 'CANVAS' ? qrImage.toDataURL('image/png') : qrImage.src; link.click();
    });
    $('workerForm').addEventListener('submit', async (event) => {
      event.preventDefault();
      const message = $('registrationMessage'); const button = $('saveWorker'); const files = [...$('registrationPhotos').files].slice(0, 3);
      if (!modelsReady) { message.textContent = 'Üz tanıma modeli hələ hazır deyil.'; return; }
      if (!files.length) { message.textContent = 'Ən azı bir üz şəkli seçin.'; return; }
      button.disabled = true; message.textContent = 'Şəkillər yoxlanılır…';
      try {
        const descriptors = [];
        for (const file of files) descriptors.push(await descriptorFromFile(file));
        const name = $('workerName').value.trim(); const code = $('workerCode').value.trim();
        if (workers.some((worker) => worker.code.toLowerCase() === code.toLowerCase())) throw new Error('Bu işçi kodu artıq istifadə olunur.');
        workers.push({ id: crypto.randomUUID(), name, code, descriptors, createdAt: new Date().toISOString() });
        write(STORE.workers, workers); renderWorkers(); $('workerForm').reset(); $('workerDialog').close(); message.textContent = '';
      } catch (error) { message.textContent = error.message || 'Qeydiyyat alınmadı.'; }
      finally { button.disabled = false; }
    });
    $('attendancePhoto').addEventListener('change', () => {
      selectedPhoto = $('attendancePhoto').files?.[0] || null;
      $('checkInButton').disabled = !modelsReady || !selectedPhoto;
      $('attendanceMessage').textContent = '';
      $('photoPreview').innerHTML = selectedPhoto ? `<img alt="Selfi önizləməsi" src="${URL.createObjectURL(selectedPhoto)}">` : '<span class="camera-glyph">◉</span><span>Üzünüz aydın görünən selfi çəkin</span>';
    });
    $('checkInButton').addEventListener('click', verifyAttendance);
    $('setCurrentLocation').addEventListener('click', captureLocation);
    $('saveSite').addEventListener('click', () => {
      site = { name: $('siteName').value.trim() || 'Baş ofis', lat: parseFloat($('siteLat').value), lon: parseFloat($('siteLon').value), radius: Math.max(20, Number($('siteRadius').value) || 150) };
      if (!Number.isFinite(site.lat) || !Number.isFinite(site.lon)) { site.lat = null; site.lon = null; }
      write(STORE.site, site); renderSite(); renderQr(); $('siteMessage').textContent = 'İş yeri məlumatları yadda saxlanıldı.';
    });
    $('exportCsv').addEventListener('click', downloadCsv);
    $('clearDemo').addEventListener('click', () => {
      if (!confirm('Bu brauzerdəki işçilər, üz təsvirləri və davamiyyət qeydləri silinsin?')) return;
      Object.values(STORE).forEach((key) => localStorage.removeItem(key)); location.reload();
    });
    renderWorkers(); renderLogs(); renderSite(); renderQr(); setViewFromUrl(); loadModels();
  }
  document.addEventListener('DOMContentLoaded', init);
})();
