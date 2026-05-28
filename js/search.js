// ════════════════════════════════════════
// GLOBAL SEARCH
// ════════════════════════════════════════

let _gsHighlightIdx = -1;

document.addEventListener('click', e => {
  const wrap = document.getElementById('global-search-wrap');
  if (wrap && !wrap.contains(e.target)) {
    document.getElementById('global-search-dropdown').style.display = 'none';
    _gsHighlightIdx = -1;
  }
});

function globalSearchInput() {
  _gsHighlightIdx = -1;
  const q        = document.getElementById('global-search-input').value.trim().toLowerCase();
  const dropdown = document.getElementById('global-search-dropdown');

  if (!q) { dropdown.style.display = 'none'; return; }

  const qNoSpace = q.replace(/\s/g, '');

  const stores = DB.stores.filter(s => s.active && (
    s.store_name.toLowerCase().includes(q) ||
    s.ch_code.toLowerCase().includes(q) ||
    (s.kia_id || '').toLowerCase().includes(q) ||
    (s.phone || '').replace(/\s/g, '').includes(qNoSpace)
  )).slice(0, 5);

  const users = (DB.users || []).filter(u => u.active && (
    u.display_name.toLowerCase().includes(q) ||
    (u.email || '').toLowerCase().includes(q)
  )).slice(0, 5);

  if (!stores.length && !users.length) {
    dropdown.innerHTML = '<div class="gs-empty">No results</div>';
    dropdown.style.display = '';
    return;
  }

  let html = '';

  if (stores.length) {
    html += '<div class="gs-section">Stores</div>';
    html += stores.map(s => `
      <div class="gs-result" onclick="gsGoStore('${s.store_id}')">
        <span class="gs-code">${s.ch_code}</span>
        <span class="gs-name">${s.store_name}</span>
        <span class="gs-sub">${s.state || getState(s.street_address) || ''}</span>
      </div>`).join('');
  }

  if (users.length) {
    html += '<div class="gs-section">Users</div>';
    html += users.map(u => `
      <div class="gs-result" onclick="gsGoUser('${u.user_id}')">
        <span class="gs-name">${u.display_name}</span>
        <span class="gs-sub">${u.email || ''}</span>
      </div>`).join('');
  }

  dropdown.innerHTML = html;
  dropdown.style.display = '';
}

function globalSearchKeydown(e) {
  if (e.key === 'Escape') {
    globalSearchClose();
    return;
  }

  const results = [...document.querySelectorAll('#global-search-dropdown .gs-result')];
  if (!results.length) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    _gsHighlightIdx = Math.min(_gsHighlightIdx + 1, results.length - 1);
    gsApplyHighlight(results);
    return;
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault();
    _gsHighlightIdx = Math.max(_gsHighlightIdx - 1, 0);
    gsApplyHighlight(results);
    return;
  }

  if (e.key === 'Enter') {
    if (_gsHighlightIdx >= 0 && results[_gsHighlightIdx]) {
      results[_gsHighlightIdx].click();
    } else if (results.length === 1) {
      results[0].click();
    }
  }
}

function gsApplyHighlight(results) {
  results.forEach((r, i) => r.classList.toggle('gs-active', i === _gsHighlightIdx));
}

function globalSearchClose() {
  document.getElementById('global-search-input').value = '';
  document.getElementById('global-search-dropdown').style.display = 'none';
  _gsHighlightIdx = -1;
}

function gsGoStore(store_id) {
  globalSearchClose();
  showStoreRecord(store_id);
}

function gsGoUser(user_id) {
  globalSearchClose();
  showUserRecord(user_id);
}
