// ════════════════════════════════════════
// APP — navigation, tabs, modals, global search, init
// ════════════════════════════════════════

// ── Navigation ──
function showPage(page) {
  document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.getElementById('page-'+page).classList.add('active');
  const navEl = document.getElementById('nav-'+page);
  if (navEl) navEl.classList.add('active');
  if (page==='stores')        renderStores();
  if (page==='clients')       renderClients();
  if (page==='groups')        renderGroups();
  if (page==='services')      renderServices();
  if (page==='configurables') renderConfigurables();
  if (page==='users')         renderUsers();
  if (page==='reports')       initReportsPage();
}

function showConfigTab(tab) {
  showPage('configurables');
  switchConfigTab(tab, document.getElementById('cfg-tab-'+tab));
}

function showReportPage(key) {
  showPage('reports');
  showReport(key);
}

// ── Tabs ──
function switchTab(prefix, tab, btn) {
  const allContents = document.querySelectorAll(`[id^="${prefix}-tab-"]`);
  allContents.forEach(c=>c.classList.remove('active'));
  const allBtns = btn.parentElement.querySelectorAll('.tab-btn');
  allBtns.forEach(b=>b.classList.remove('active'));
  document.getElementById(`${prefix}-tab-${tab}`).classList.add('active');
  btn.classList.add('active');
}

function switchConfigTab(tab, btn) {
  document.querySelectorAll('[id^="cfg-content-"]').forEach(c=>c.classList.remove('active'));
  document.querySelectorAll('[id^="cfg-tab-"]').forEach(b=>b.classList.remove('active'));
  document.getElementById('cfg-content-'+tab).classList.add('active');
  document.getElementById('cfg-tab-'+tab).classList.add('active');
  renderConfigurables();
}


// ── Modals ──
let modalConfirmFn = null;

function openModal(title, bodyHtml, confirmFn) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  modalConfirmFn = confirmFn;
  const btn = document.getElementById('modal-confirm-btn');
  btn.textContent = 'Save';
  btn.style.display = confirmFn ? '' : 'none';
  resetModalBackBtn();
  document.getElementById('modal-overlay').classList.add('open');
}

function resetModalBackBtn() {
  const back = document.getElementById('modal-back-btn');
  back.style.display = 'none';
  back.onclick = null;
}

function setModalBackBtn(fn) {
  const back = document.getElementById('modal-back-btn');
  back.style.display = '';
  back.onclick = fn;
}

function closeModal(e) {
  if (e.target===document.getElementById('modal-overlay')) closeModalDirect();
}

function closeModalDirect() {
  document.getElementById('modal-overlay').classList.remove('open');
  document.getElementById('modal-overlay').style.removeProperty('--modal-width');
  resetModalBackBtn();
  groupStoresPending = null;
}

document.getElementById('modal-confirm-btn').addEventListener('click', () => {
  if (modalConfirmFn) modalConfirmFn();
});

// ── Init ──
function initApp() {
  showPage('stores');
}
