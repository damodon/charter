// ════════════════════════════════════════
// DATA — CSV loader
// Fetches all CSVs from the /data/ folder and populates DB.
// ════════════════════════════════════════

const DB = {
  stores:                  [],
  clients:                     [],
  groups:                      [],
  secondary_groups:            [],
  secondary_group_stores:  [],
  service_enrollments:         [],
  services:                    [],
  banners:                     [],
  software:                    [],
  software_companies:          [],
  charter_software:            [],
  store_software:              [],
  notes:                       [],
  users:                       [],
  client_service_settings:     [],
  user_store_access:        [],
  user_secondary_group_access: [],
  user_service_access:      [],
  role_definitions:         [],
  store_data:               [],
};

// ── Type coercers ──
const bool = v => v === true || v === 'true' || v === 'TRUE' || v === '1';
const num  = v => (v === '' || v === null || v === undefined) ? null : parseInt(v, 10);
const str  = v => (v === null || v === undefined) ? '' : String(v).trim();

// ── CSV fetcher ──
function loadCSV(path) {
  return fetch(path)
    .then(r => {
      if (!r.ok) throw new Error(`Failed to load ${path}: ${r.status}`);
      return r.text();
    })
    .then(text => {
      const result = Papa.parse(text, {
        header:          true,
        skipEmptyLines:  true,
        transformHeader: h => h.trim(),
      });
      return result.data;
    });
}

// ── Row mappers ──
const mapStore = r => ({
  store_id:             str(r.store_id),
  ch_code:              str(r.ch_code),
  store_name:           str(r.store_name || r.pharmacy_name),
  street_number:        str(r.street_number),
  street_name:          str(r.street_name),
  suburb:               str(r.suburb),
  state:                str(r.state),
  postcode:             str(r.postcode),
  street_address:       str(r.street_address),
  phone:                str(r.phone),
  email:                str(r.email),
  kia_id:               str(r.kia_id),
  banner_id:            num(r.banner_id),
  dispense_software_id: num(r.dispense_software_id),
  pos_software_id:      num(r.pos_software_id),
  status:               str(r.status) || (bool(r.active) ? 'active' : 'inactive'),
  active:               str(r.status) ? r.status === 'active' : bool(r.active),
});

const mapClient = r => ({
  client_id:         str(r.client_id),
  client_name:       str(r.client_name),
  client_type:       str(r.client_type),
  active:            bool(r.active),
  key_contact_name:  str(r.key_contact_name),
  key_contact_phone: str(r.key_contact_phone),
  key_contact_email: str(r.key_contact_email),
  address_num:       str(r.address_num),
  address_name:      str(r.address_name),
  address_type:      str(r.address_type),
  address_suburb:    str(r.address_suburb),
  address_city:      str(r.address_city),
  address_postcode:  str(r.address_postcode),
  address_state:     str(r.address_state),
});

const mapGroup = r => ({
  group_id:   str(r.group_id),
  client_id:  str(r.client_id),
  group_name: str(r.group_name),
  active:     bool(r.active),
});

const mapSecondaryGroup = r => ({
  secondary_group_id:   num(r.secondary_group_id),
  secondary_group_name: str(r.secondary_group_name),
  client_id:            str(r.client_id),
  visible_to_users:     bool(r.visible_to_users),
  active:               bool(r.active),
});

const mapSecondaryGroupStore = r => ({
  id:                 num(r.id),
  secondary_group_id: num(r.secondary_group_id),
  store_id:           str(r.store_id),
  client_id:          str(r.client_id || ''), // derived post-load if missing
});

const mapEnrollment = r => ({
  enrollment_id:                 num(str(r.enrollment_id).replace(/,/g, '')),
  store_id:                      str(r.store_id),
  client_id:                     str(r.client_id),
  group_id:                      str(r.group_id),
  service_id:                    str(r.service_id),
  client_store_id:               str(r.client_store_id),
  installed_date:                toIsoDate(str(r.installed_date).slice(0,10)),
  resigned_date:                 toIsoDate(str(r.resigned_date).slice(0,10)),
  resignation_notification_date: toIsoDate(str(r.resignation_notification_date).slice(0,10)),
  active:                        bool(r.active),
});

const mapService = r => ({
  service_id:   str(r.service_id),
  service_name: str(r.service_name),
  default_url:  str(r.default_url),
  logo_url:     str(r.logo_url),
  active:       bool(r.active),
});

const mapBanner = r => ({
  banner_id:   num(r.banner_id),
  banner_name: str(r.banner_name),
  active:      bool(r.active),
});

const mapSoftware = r => ({
  software_id:   num(r.software_id),
  company_id:    num(r.company_id),
  software_name: str(r.software_name),
  is_dispense:   bool(r.is_dispense),
  is_pos:        bool(r.is_pos),
  active:        bool(r.active),
});

const mapSoftwareCompany = r => ({
  company_id:   num(r.company_id),
  company_name: str(r.company_name),
  active:       bool(r.active),
});

const mapCharterSoftware = r => ({
  charter_software_id: num(r.charter_software_id),
  software_name:       str(r.software_name),
  active:              bool(r.active),
});

const mapStoreSoftware = r => ({
  store_software_id:   num(r.store_software_id),
  store_id:            str(r.store_id),
  charter_software_id: num(r.charter_software_id),
  store_identifier:    str(r.store_identifier),
  active:              bool(r.active),
});

const mapNote = r => ({
  note_id:            num(r.note_id),
  store_id:           str(r.store_id),
  note_content:       str(r.note_content),
  created_by_user_id: str(r.created_by_user_id),
  created_by_name:    str(r.created_by_name || ''), // derived post-load
  created_at:         str(r.created_at),
  updated_at:         str(r.updated_at),
  note_type:          str(r.note_type) || 'standard',
});

const mapUser = r => ({
  user_id:      str(r.user_id),
  display_name: str(r.display_name),
  first_name:   str(r.first_name),
  last_name:    str(r.last_name),
  email:        str(r.email),
  phone:        str(r.phone),
  role_id:      num(r.role),
  client_id:    str(r.client_id) || null,
  active:       bool(r.active),
});

const mapClientServiceSetting = r => ({
  id:         num(r.id),
  client_id:  str(r.client_id),
  service_id: str(r.service_id),
  custom_url: str(r.custom_url),
});

const mapUserStoreAccess = r => ({
  id:       num(r.id),
  user_id:  str(r.user_id),
  store_id: str(r.store_id),
});

const mapUserSecondaryGroupAccess = r => ({
  id:                 num(r.id),
  user_id:            str(r.user_id),
  secondary_group_id: num(r.secondary_group_id),
});

const toIsoDate = v => {
  if (!v) return '';
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}` : v;
};

const mapStoreData = r => ({
  store_id:            str(r.store_id),
  last_sales_date:     toIsoDate(str(r.last_sales_date)),
  last_stock_date:     toIsoDate(str(r.last_stock_date)),
  last_dispense_date:  toIsoDate(str(r.last_dispense_date)),
  last_invoice_date:   toIsoDate(str(r.last_invoice_date)),
});

const mapRoleDefinition = r => ({
  role_id:      num(r.role_id),
  code:         str(r.code),
  display_name: str(r.display_name),
  behaviour:    str(r.behaviour),
  active:       bool(r.active),
});

// ── Loader ──
// Adjust CSV_PATH if your CSVs live in a different folder relative to index.html
const CSV_PATH = 'data/';

function loadAllData() {
  // Required CSVs — any failure here will be caught and logged
  const required = [
    loadCSV(CSV_PATH + 'stores.csv').then(rows              => { DB.stores                 = rows.map(mapStore); }),
    loadCSV(CSV_PATH + 'clients.csv').then(rows                 => { DB.clients                    = rows.map(mapClient); }),
    loadCSV(CSV_PATH + 'groups.csv').then(rows                  => { DB.groups                     = rows.map(mapGroup); }),
    loadCSV(CSV_PATH + 'secondary_groups.csv').then(rows        => { DB.secondary_groups           = rows.map(mapSecondaryGroup); }),
    loadCSV(CSV_PATH + 'secondary_group_stores.csv').then(rows => { DB.secondary_group_stores = rows.map(mapSecondaryGroupStore); }),
    loadCSV(CSV_PATH + 'service_enrollments.csv').then(rows     => { DB.service_enrollments        = rows.map(mapEnrollment); }),
    loadCSV(CSV_PATH + 'services.csv').then(rows                => { DB.services                   = rows.map(mapService); }),
    loadCSV(CSV_PATH + 'banners.csv').then(rows                 => { DB.banners                    = rows.map(mapBanner); }),
    loadCSV(CSV_PATH + 'software.csv').then(rows                => { DB.software                   = rows.map(mapSoftware); }),
    loadCSV(CSV_PATH + 'software_companies.csv').then(rows      => { DB.software_companies         = rows.map(mapSoftwareCompany); }),
    loadCSV(CSV_PATH + 'charter_software.csv').then(rows        => { DB.charter_software           = rows.map(mapCharterSoftware); }),
    loadCSV(CSV_PATH + 'store_software.csv').then(rows          => { DB.store_software             = rows.map(mapStoreSoftware); }),
    loadCSV(CSV_PATH + 'notes.csv').then(rows                   => { DB.notes                      = rows.map(mapNote); }),
    loadCSV(CSV_PATH + 'client_service_settings.csv').then(rows => { DB.client_service_settings    = rows.map(mapClientServiceSetting); }),
  ];

  // Optional CSVs — silently ignored if missing
  const optional = [
    loadCSV(CSV_PATH + 'users.csv').then(rows                        => { DB.users                       = rows.map(mapUser); }).catch(() => {}),
    loadCSV(CSV_PATH + 'user_store_access.csv').then(rows         => { DB.user_store_access         = rows.map(mapUserStoreAccess); }).catch(() => {}),
    loadCSV(CSV_PATH + 'user_secondary_group_access.csv').then(rows  => { DB.user_secondary_group_access  = rows.map(mapUserSecondaryGroupAccess); }).catch(() => {}),
    loadCSV(CSV_PATH + 'user_service_access.csv').then(rows          => { DB.user_service_access          = rows.map(r => ({ id: num(r.id), user_id: str(r.user_id), service_id: str(r.service_id) })); }).catch(() => {}),
    loadCSV(CSV_PATH + 'role_definitions.csv').then(rows             => { DB.role_definitions             = rows.map(mapRoleDefinition); }).catch(() => {}),
    loadCSV(CSV_PATH + 'store_data.csv').then(rows                  => { DB.store_data                   = rows.map(mapStoreData); }).catch(() => {}),
  ];

  return Promise.all([...required, ...optional]).then(() => {
    // ── Post-load derivations ──

    // Derive created_by_name on notes from users table
    DB.notes.forEach(n => {
      if (!n.created_by_name) {
        const u = DB.users.find(u => u.user_id === n.created_by_user_id);
        n.created_by_name = u ? u.display_name : 'Unknown';
      }
    });

    // Derive client_id on secondary_group_stores from secondary_groups
    DB.secondary_group_stores.forEach(sgp => {
      if (!sgp.client_id) {
        const sg = DB.secondary_groups.find(g => g.secondary_group_id === sgp.secondary_group_id);
        sgp.client_id = sg ? sg.client_id : '';
      }
    });

    console.log(`Charter DB loaded — ${DB.stores.length} pharmacies, ${DB.clients.length} clients, ${DB.service_enrollments.length} enrollments`);
  });
}

// ── Bootstrap ──
// Hide login until data is ready; show a loading screen in the interim.
document.addEventListener('DOMContentLoaded', () => {
  const loginEl   = document.getElementById('login-screen');
  const loadingEl = document.getElementById('loading-screen');

  if (loginEl)   loginEl.style.display   = 'none';  // hide until data ready
  if (loadingEl) loadingEl.style.display = 'flex';

  loadAllData()
    .then(() => {
      if (loadingEl) loadingEl.style.display = 'none';
      if (loginEl)   loginEl.style.display   = 'flex';
    })
    .catch(err => {
      console.error('Data load error:', err);
      if (loadingEl) loadingEl.style.display = 'none';
      if (loginEl)   loginEl.style.display   = 'flex'; // show login anyway
    });
});
