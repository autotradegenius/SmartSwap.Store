const ADMIN_EMAIL = (window.SWAPIO_ADMIN_EMAIL || 'admin@swapio.com').toLowerCase();
const productStoreKey = window.swapioData?.STORAGE_KEYS?.products || 'swapioAdminProducts';
let firebaseDb = null;

function showAdminMessage(message, isError = true){
  const msg = document.getElementById('adminLoginMsg');
  if(!msg) return;
  msg.textContent = message;
  msg.className = `form-msg ${isError ? 'err' : 'ok'}`;
}

function initializeFirebaseAuth(){
  return window.swapioData ? window.swapioData.initializeFirebaseAuth() : null;
}

async function signInAdminWithFirebase(email, password){
  if (window.swapioData && typeof window.swapioData.signInAdminWithFirebase === 'function') {
    return window.swapioData.signInAdminWithFirebase(email, password);
  }

  throw new Error('Firebase helper is not ready.');
}

function readProducts(){
  return window.swapioData ? window.swapioData.readProducts() : JSON.parse(localStorage.getItem(productStoreKey) || '[]');
}
function saveProducts(products){
  if (window.swapioData && typeof window.swapioData.saveProducts === 'function') {
    return window.swapioData.saveProducts(products);
  }
  localStorage.setItem(productStoreKey, JSON.stringify(products));
}
function activeCatalogModels(models){
  return models.filter(model => model.deleted !== true);
}
function deletedCatalogModels(models){
  return models.filter(model => model.deleted === true);
}
function restoreCatalogModel(type, id){
  const models = type === 'buy' ? readBuyModels() : readSellModels();
  const model = models.find(entry => entry.id === id);
  if(!model) return;
  model.deleted = false;
  model.hidden = false;
  if(type === 'buy') saveBuyModels(models);
  else saveSellModels(models);
}
async function persistProducts(products){
  try {
    const synced = await saveProducts(products);
    if (synced === false) throw new Error('Firebase Firestore is not available or the admin account is not authorized.');
    return true;
  } catch (error) {
    console.error('Product cloud save failed.', error);
    window.alert(`The product was saved in this browser, but not to Firebase: ${error.message || 'cloud save failed'}`);
    return false;
  }
}
async function readSubmissions(){
  if(window.swapioData?.loadCustomerSubmissions) return window.swapioData.loadCustomerSubmissions();
  return [];
}

async function syncProductsToCloud(products) {
  if (window.swapioData && typeof window.swapioData.syncProductsToCloud === 'function') {
    return window.swapioData.syncProductsToCloud(products);
  }
  return false;
}

async function loadProductsFromCloud() {
  if (window.swapioData && typeof window.swapioData.loadProductsFromCloud === 'function') {
    return window.swapioData.loadProductsFromCloud();
  }
  return null;
}

async function syncInventoryToCloud(items) {
  if (window.swapioData && typeof window.swapioData.syncInventoryToCloud === 'function') {
    return window.swapioData.syncInventoryToCloud(items);
  }
  return false;
}

async function loadInventoryFromCloud() {
  if (window.swapioData && typeof window.swapioData.loadInventoryFromCloud === 'function') {
    return window.swapioData.loadInventoryFromCloud();
  }
  return null;
}

async function syncReturnsToCloud(items) {
  if (window.swapioData && typeof window.swapioData.syncReturnsToCloud === 'function') {
    return window.swapioData.syncReturnsToCloud(items);
  }
  return false;
}

async function loadReturnsFromCloud() {
  if (window.swapioData && typeof window.swapioData.loadReturnsFromCloud === 'function') {
    return window.swapioData.loadReturnsFromCloud();
  }
  return null;
}
const defaultSellModels = [
  {id:'iphone-13',name:'iPhone 13',spec:'128GB · Apple',price:'28500'},
  {id:'iphone-11',name:'iPhone 11',spec:'64GB · Apple',price:'16200'},
  {id:'galaxy-s21',name:'Galaxy S21',spec:'128GB · Samsung',price:'14200'},
  {id:'galaxy-m32',name:'Galaxy M32',spec:'64GB · Samsung',price:'6300'},
  {id:'oneplus-9',name:'OnePlus 9',spec:'128GB · OnePlus',price:'11800'},
  {id:'oneplus-nord-2',name:'OnePlus Nord 2',spec:'128GB · OnePlus',price:'9300'},
  {id:'redmi-note-11-pro',name:'Redmi Note 11 Pro',spec:'128GB · Xiaomi',price:'6900'},
  {id:'pixel-6a',name:'Pixel 6a',spec:'128GB · Google',price:'13500'}
];
function readSellModels(){
  const overrides = JSON.parse(localStorage.getItem('swapioSellModels') || '{}');
  const defaults = Array.isArray(window.DEFAULT_MODELS) && window.DEFAULT_MODELS.length ? window.DEFAULT_MODELS : defaultSellModels;
  const seeds = defaults.map(model => ({...model, domain:'sell'}));
  const models = window.swapioData?.readCatalog ? window.swapioData.readCatalog('sell', seeds) : seeds;
  const naturalNameOrder = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'});
  return models
    .map(model => ({...model, ...(overrides[model.id] || {})}))
    .sort((first, second) => naturalNameOrder.compare(String(first.name || ''), String(second.name || '')));
}
function saveSellModels(models){
  const uniqueSellModels = uniqueModels(models);
  localStorage.setItem('swapioSellModels', JSON.stringify(Object.fromEntries(uniqueSellModels.map(model => [model.id, model]))));
  if(window.swapioData?.saveCatalog) window.swapioData.saveCatalog('sell', uniqueSellModels);
  else saveSellCatalog(uniqueSellModels);
}
const defaultBuyModels = [
  {id:'iphone-12',name:'iPhone 12',spec:'128GB · Apple',price:'32999',oldPrice:'52000',grade:'Superb',warranty:'30-day'},
  {id:'galaxy-s21-fe',name:'Galaxy S21 FE',spec:'128GB · Samsung',price:'21499',oldPrice:'34000',grade:'Good',warranty:'30-day'},
  {id:'oneplus-9r',name:'OnePlus 9R',spec:'128GB · OnePlus',price:'17999',oldPrice:'28000',grade:'Superb',warranty:'30-day'},
  {id:'iphone-se-2022',name:'iPhone SE (2022)',spec:'64GB · Apple',price:'18499',oldPrice:'29000',grade:'Good',warranty:'30-day'},
  {id:'redmi-note-12',name:'Redmi Note 12',spec:'128GB · Xiaomi',price:'9999',oldPrice:'15500',grade:'Fair',warranty:'15-day'},
  {id:'pixel-7',name:'Pixel 7',spec:'128GB · Google',price:'29999',oldPrice:'45000',grade:'Superb',warranty:'30-day'},
  {id:'galaxy-a54',name:'Galaxy A54',spec:'128GB · Samsung',price:'15999',oldPrice:'24000',grade:'Good',warranty:'30-day'},
  {id:'iphone-13',name:'iPhone 13',spec:'128GB · Apple',price:'41999',oldPrice:'62000',grade:'Superb',warranty:'30-day'}
];
function readBuyModels(){
  const overrides = JSON.parse(localStorage.getItem('swapioBuyModels') || '{}');
  const allModels = [...defaultBuyModels];
  (Array.isArray(window.BUY_MASTER_MODELS) ? window.BUY_MASTER_MODELS : []).forEach(model => {
    if (!allModels.some(entry => entry.id === model.id)) allModels.push({...model});
  });
  const seeds = allModels.map(model => ({...model, domain:'buy'}));
  const models = window.swapioData?.readCatalog ? window.swapioData.readCatalog('buy', seeds) : seeds;
  const compareModelNames = (firstName, secondName) => {
    const first = String(firstName || ''), second = String(secondName || '');
    const firstNumber = first.match(/\d+/), secondNumber = second.match(/\d+/);
    if(firstNumber && secondNumber && Number(firstNumber[0]) !== Number(secondNumber[0])) return Number(firstNumber[0]) - Number(secondNumber[0]);
    if(firstNumber && !secondNumber) return -1;
    if(!firstNumber && secondNumber) return 1;
    return first.localeCompare(second, undefined, {numeric:true, sensitivity:'base'});
  };
  return models
    .map(model => ({...model, ...(overrides[model.id] || {})}))
    .sort((first, second) => String(first.brand || '').localeCompare(String(second.brand || ''), undefined, {sensitivity:'base'}) || compareModelNames(first.name, second.name));
}
function saveBuyModels(models){
  const uniqueBuyModels = uniqueModels(models);
  localStorage.setItem('swapioBuyModels', JSON.stringify(Object.fromEntries(uniqueBuyModels.map(model => [model.id, model]))));
  if (window.swapioData?.saveCatalog) window.swapioData.saveCatalog('buy', uniqueBuyModels).catch(error => console.warn('Buy catalog cloud sync failed.', error));
  else if (window.swapioData?.saveBuyCatalog) window.swapioData.saveBuyCatalog(uniqueBuyModels).catch(error => console.warn('Buy catalog cloud sync failed.', error));
}
const inventoryKey = window.swapioData?.STORAGE_KEYS?.inventory || 'swapioInventory';
const returnsKey = window.swapioData?.STORAGE_KEYS?.returns || 'swapioReturns';
const billsKey = window.swapioData?.STORAGE_KEYS?.bills || 'swapioBills';
const catalogKey = 'swapioPhoneCatalog';
const sellCatalogKey = 'swapioSellCatalog';
const repairCatalogKey = 'swapioRepairCatalog';
function modelIdentity(value, brand) {
  const normalizedBrand = normalizeBrandLabel(brand).toLowerCase().replace(/[^a-z0-9]+/g, '');
  let normalizedName = stripBrandPrefixFromName(value, brand).toLowerCase();
  normalizedName = normalizedName.replace(/[^a-z0-9]+/g, '');
  return `${normalizedBrand}:${normalizedName}`;
}
function hasDuplicateModel(models, model, ignoredId = '') {
  const identity = modelIdentity(model.name, model.brand);
  return models.some(existing => existing.id !== ignoredId && !existing.hidden && !existing.deleted && existing.enabled !== false && modelIdentity(existing.name, existing.brand) === identity);
}
function uniqueModels(models) {
  const unique = new Map();
  models.forEach(model => {
    const identity = modelIdentity(model.name, model.brand);
    const current = unique.get(identity);
    if (!current) { unique.set(identity, model); return; }
    const currentInactive = current.hidden === true || current.deleted === true || current.enabled === false;
    const candidateInactive = model.hidden === true || model.deleted === true || model.enabled === false;
    if ((currentInactive && !candidateInactive) || Number(model.updatedAt || 0) >= Number(current.updatedAt || 0)) unique.set(identity, model);
  });
  return [...unique.values()];
}
function readSellCatalog(){
  return JSON.parse(localStorage.getItem(sellCatalogKey) || '[]');
}
function saveSellCatalog(items){
  const uniqueItems = uniqueModels(items);
  localStorage.setItem(sellCatalogKey, JSON.stringify(uniqueItems));
  if (window.swapioData?.saveSellCatalog) window.swapioData.saveSellCatalog(uniqueItems).catch(error => console.warn('Sell catalog cloud sync failed.', error));
}

function readInventory(){
  return window.swapioData ? window.swapioData.readInventory() : JSON.parse(localStorage.getItem(inventoryKey) || '[]');
}
function saveInventory(items){
  if (window.swapioData && typeof window.swapioData.saveInventory === 'function') {
    return window.swapioData.saveInventory(items);
  }
  localStorage.setItem(inventoryKey, JSON.stringify(items));
}
function readBills(){
  return window.swapioData ? (window.swapioData.readBills ? window.swapioData.readBills() : JSON.parse(localStorage.getItem(billsKey) || '[]')) : JSON.parse(localStorage.getItem(billsKey) || '[]');
}
function saveBills(items){
  if (window.swapioData && typeof window.swapioData.saveBills === 'function') {
    return window.swapioData.saveBills(items);
  }
  localStorage.setItem(billsKey, JSON.stringify(items));
}

function isRepairServiceRecord(item){
  return item.isService === true || (!item.brand && !item.model);
}
function readRepairCatalog(){
  if(window.swapioData?.readRepairCatalog) return window.swapioData.readRepairCatalog();
    return JSON.parse(localStorage.getItem(repairCatalogKey) || '[]');
}
function saveRepairCatalog(items){
  const serviceItems = items.filter(isRepairServiceRecord);
  const priceItems = uniqueRepairPriceItems(items.filter(item => !isRepairServiceRecord(item)));
  const records = [...serviceItems, ...priceItems];
  if(window.swapioData?.saveRepairCatalog) return window.swapioData.saveRepairCatalog(records);
  localStorage.setItem(repairCatalogKey, JSON.stringify(records));
}
function repairPriceIdentity(item){
  return [item.brand, item.model, item.service].map(value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '')).join(':');
}
function uniqueRepairPriceItems(items){
  const unique = new Map();
  items.forEach(item => {
    const key = repairPriceIdentity(item);
    const current = unique.get(key);
    if(!current || Number(item.updatedAt || 0) >= Number(current.updatedAt || 0)) unique.set(key, item);
  });
  return [...unique.values()];
}
const defaultRepairServices = [
  {id:'repair-service-screen-replacement', service:'Screen Replacement', isService:true, description:'Original-grade display and touch panel replacement.', price:1499, time:'45 min'},
  {id:'repair-service-battery-replacement', service:'Battery Replacement', isService:true, description:'Restore full-day battery life with a certified cell.', price:999, time:'30 min'},
  {id:'repair-service-camera-repair', service:'Camera Repair', isService:true, description:'Front or rear camera module diagnosis and replacement.', price:1199, time:'40 min'},
  {id:'repair-service-charging-port-fix', service:'Charging Port Fix', isService:true, description:'Loose or unresponsive charging port repair.', price:799, time:'35 min'},
  {id:'repair-service-water-damage-recovery', service:'Water Damage Recovery', isService:true, description:'Full diagnostic clean and component-level repair.', price:1999, time:'Same day'},
  {id:'repair-service-software-performance', service:'Software & Performance', isService:true, description:'OS issues, slow performance, boot loops, and more.', price:499, time:'20 min'}
];
function readRepairServices(){
  if(window.swapioData?.readCatalog) return window.swapioData.readCatalog('repair', defaultRepairServices).filter(item => isRepairServiceRecord(item) && !item.deleted);
  return [...defaultRepairServices];
}
function saveRepairServices(items){
  if(window.swapioData?.saveCatalog) return window.swapioData.saveCatalog('repair', [...readRepairCatalog().filter(item => !isRepairServiceRecord(item)), ...items]);
    return saveRepairCatalog([...readRepairCatalog().filter(item => !isRepairServiceRecord(item)), ...items]);
}
function renderRepairServices(){
  const list = document.getElementById('repairServiceList');
  if(!list) return;
  const items = readRepairServices();
  list.innerHTML = `<table class="inventory-table"><thead><tr><th>Repair part</th><th>Description</th><th>Starting price</th><th>Time</th><th>Action</th></tr></thead><tbody>${items.map((item, index) => { const defaults = repairServiceDefaults(item.service); return `<tr><td>${item.service}</td><td>${item.description || defaults.description || '-'}</td><td>${formatCurrency(item.price || defaults.price)}</td><td>${repairTimeLabel(item.time, defaults.time) || '-'}</td><td><button class="btn btn-ghost" type="button" data-edit-repair-service="${index}">Edit</button><button class="btn btn-ghost" type="button" data-delete-repair-service="${index}">Delete</button></td></tr>`; }).join('')}</tbody></table>`;
}
function repairServiceDefaults(service){
  const item = readRepairServices().find(entry => String(entry.service).toLowerCase() === String(service || '').toLowerCase());
  const fallback = defaultRepairServices.find(entry => String(entry.service).toLowerCase() === String(service || '').toLowerCase());
  return {...fallback, ...item};
}
function repairTimeLabel(value, fallback = ''){
  const text = String(value || fallback || '').trim();
  return /^\d+(?:\.\d+)?$/.test(text) ? `${text} min` : text;
}
function renderRepairCatalog(){
  const list = document.getElementById('repairCatalogList');
  if(!list) return;
  const items = uniqueRepairPriceItems(readRepairCatalog().filter(item => !isRepairServiceRecord(item)));
  list.innerHTML = items.length ? `<table class="inventory-table"><thead><tr><th>Service</th><th>Brand</th><th>Model</th><th>Description</th><th>Price</th><th>Time</th><th>Action</th></tr></thead><tbody>${items.map((item, index) => { const defaults = repairServiceDefaults(item.service); const unavailable = item.unavailable === true; return `<tr><td>${unavailable ? 'Model unavailable' : item.service}</td><td>${item.brand}</td><td>${item.model}</td><td>${unavailable ? (item.unavailableMessage || 'We do not repair this model currently.') : (item.description || defaults.description || '-')}</td><td>${unavailable ? '-' : formatCurrency(item.price)}</td><td>${unavailable ? '-' : (repairTimeLabel(item.time, defaults.time) || '-')}</td><td><button class="btn btn-ghost" type="button" data-edit-repair="${index}">Edit</button><button class="btn btn-ghost" type="button" data-delete-repair="${index}">Delete</button></td></tr>`; }).join('')}</tbody></table>` : '<p class="admin-empty">No repair prices added yet.</p>';
}
function setupRepairCatalogManagement(){
  const form = document.getElementById('repairCatalogForm');
  const list = document.getElementById('repairCatalogList');
  const serviceForm = document.getElementById('repairServiceForm');
  const serviceList = document.getElementById('repairServiceList');
  if(!form || !list) return;
  const brandSelect = form.elements.brand;
  const modelSelect = form.elements.model;
  const unavailableToggle = form.elements.unavailable;
  const repairDetailFields = [form.elements.service, form.elements.price, form.elements.time];
  const toggleRepairAvailability = () => repairDetailFields.forEach(field => { field.disabled = unavailableToggle.checked; field.required = !unavailableToggle.checked; });
  const models = [];
  [...(window.DEFAULT_MODELS || []), ...readSellCatalog(), ...readPhoneCatalog()].forEach(model => {
    if (!model?.brand || !model?.name) return;
    const key = `${String(model.brand).toLowerCase()}:${String(model.name).toLowerCase()}`;
    if (!models.some(existing => existing.key === key)) models.push({ key, brand: String(model.brand).trim(), name: String(model.name).trim() });
  });
  const brands = [...new Map(models.map(model => [model.brand.toLowerCase(), model.brand])).values()].sort((a, b) => a.localeCompare(b));
  brandSelect.innerHTML = '<option value="">Select brand first</option>' + brands.map(brand => `<option value="${brand}">${brand}</option>`).join('');
  const updateModels = selectedModel => {
    const matches = models.filter(model => model.brand.toLowerCase() === brandSelect.value.toLowerCase());
    modelSelect.innerHTML = '<option value="">Select model</option>' + matches.map(model => `<option value="${model.name}" ${model.name === selectedModel ? 'selected' : ''}>${model.name}</option>`).join('');
    modelSelect.disabled = !brandSelect.value;
  };
  brandSelect.addEventListener('change', () => updateModels());
  unavailableToggle.addEventListener('change', toggleRepairAvailability);
  toggleRepairAvailability();
  const reset = () => { form.reset(); toggleRepairAvailability(); form.elements.repairIndex.value = ''; updateModels(); form.querySelector('button[type="submit"]').textContent = 'Add repair price'; document.getElementById('cancelRepairEdit').hidden = true; };
  form.addEventListener('submit', event => { event.preventDefault(); const data = Object.fromEntries(new FormData(form).entries()); data.updatedAt = Date.now(); data.unavailable = form.elements.unavailable.checked; data.time = repairTimeLabel(data.time); if (data.unavailable) { data.service = '__model_unavailable__'; data.price = 0; data.unavailableMessage = 'We do not repair this model currently.'; } const index = data.repairIndex; delete data.repairIndex; const existing = readRepairCatalog(); const items = uniqueRepairPriceItems(existing.filter(item => !isRepairServiceRecord(item))); const duplicateIndex = items.findIndex((item, itemIndex) => (index === '' || itemIndex !== Number(index)) && repairPriceIdentity(item) === repairPriceIdentity(data)); if(duplicateIndex >= 0){ window.alert('This repair part already exists for this brand and model. Edit the existing row instead.'); return; } if(index === '') items.unshift(data); else items[Number(index)] = {...items[Number(index)], ...data}; Promise.resolve(saveRepairCatalog([...existing.filter(isRepairServiceRecord), ...items])).catch(error => console.warn('Repair catalog cloud sync failed.', error)); reset(); renderRepairCatalog(); });
  document.getElementById('cancelRepairEdit').addEventListener('click', reset);
  list.addEventListener('click', event => {
    const edit = event.target.closest('[data-edit-repair]');
    const remove = event.target.closest('[data-delete-repair]');
    const items = uniqueRepairPriceItems(readRepairCatalog().filter(item => !isRepairServiceRecord(item)));
    if(edit){ const index = Number(edit.dataset.editRepair); const item = items[index]; brandSelect.value = item.brand || ''; updateModels(item.model); modelSelect.value = item.model || ''; form.elements.unavailable.checked = item.unavailable === true; toggleRepairAvailability(); Object.keys(item).forEach(key => { if(form.elements[key] && key !== 'brand' && key !== 'model' && key !== 'unavailable') form.elements[key].value = item[key]; }); form.elements.repairIndex.value = index; form.querySelector('button[type="submit"]').textContent = 'Update repair price'; document.getElementById('cancelRepairEdit').hidden = false; form.scrollIntoView({behavior:'smooth', block:'center'}); }
    if(remove){ const index = Number(remove.dataset.deleteRepair); if(!window.confirm(`Delete ${items[index].service} price for ${items[index].model}?`)) return; items.splice(index, 1); Promise.resolve(saveRepairCatalog([...readRepairCatalog().filter(isRepairServiceRecord), ...items])).catch(error => console.warn('Repair catalog cloud sync failed.', error)); renderRepairCatalog(); }
  });
  if(serviceForm && serviceList){
    const resetService = () => { serviceForm.reset(); serviceForm.elements.serviceIndex.value = ''; serviceForm.querySelector('button[type="submit"]').textContent = 'Add repair part'; document.getElementById('cancelRepairServiceEdit').hidden = true; };
    serviceForm.addEventListener('submit', event => { event.preventDefault(); const data = Object.fromEntries(new FormData(serviceForm).entries()); data.updatedAt = Date.now(); const index = data.serviceIndex; delete data.serviceIndex; const items = readRepairServices(); data.id = index === '' ? `repair-service-${Date.now()}` : items[Number(index)].id; data.price = Number(data.price); data.isService = true; if(index === '') items.unshift(data); else items[Number(index)] = data; Promise.resolve(saveRepairServices(items)).catch(error => console.warn('Repair service cloud sync failed.', error)); resetService(); renderRepairServices(); });
    document.getElementById('cancelRepairServiceEdit').addEventListener('click', resetService);
    serviceList.addEventListener('click', event => { const edit = event.target.closest('[data-edit-repair-service]'); const remove = event.target.closest('[data-delete-repair-service]'); const items = readRepairServices(); if(edit){ const item = items[Number(edit.dataset.editRepairService)]; Object.keys(item).forEach(key => { if(serviceForm.elements[key]) serviceForm.elements[key].value = item[key]; }); serviceForm.elements.serviceIndex.value = edit.dataset.editRepairService; serviceForm.querySelector('button[type="submit"]').textContent = 'Update repair part'; document.getElementById('cancelRepairServiceEdit').hidden = false; serviceForm.scrollIntoView({behavior:'smooth', block:'center'}); } if(remove){ const index = Number(remove.dataset.deleteRepairService); if(!window.confirm(`Delete ${items[index].service}?`)) return; items[index].deleted = true; Promise.resolve(saveRepairServices(items)).catch(error => console.warn('Repair service cloud sync failed.', error)); renderRepairServices(); } });
  }
  renderRepairCatalog();
  renderRepairServices();
}

const recyclePriceRecordId = 'recycle-global-price-per-gb';
const defaultRecyclePricePerGb = 5;
const recycleMemoryPrices = {'32 GB':299, '64 GB':399, '128 GB':599, '256 GB':899, '512 GB':1299};
function readRecycleCatalog(){
  if(window.swapioData?.readCatalog) return window.swapioData.readCatalog('recycle', [{id: recyclePriceRecordId, prices: recycleMemoryPrices, pricePerGb: defaultRecyclePricePerGb, type: 'global'}]);
  return JSON.parse(localStorage.getItem('swapioRecycleCatalog') || '[]');
}
function saveRecycleCatalog(items){
  if(window.swapioData?.saveCatalog) return window.swapioData.saveCatalog('recycle', items);
  localStorage.setItem('swapioRecycleCatalog', JSON.stringify(items));
}
function renderRecycleCatalog(){
  const form = document.getElementById('recycleCatalogForm');
  if(!form) return;
  const priceRecord = readRecycleCatalog().find(item => item.id === recyclePriceRecordId || item.type === 'global');
  const prices = priceRecord?.prices || Object.fromEntries(Object.entries(recycleMemoryPrices).map(([memory, price]) => [memory, Math.round(Number(priceRecord?.pricePerGb ?? defaultRecyclePricePerGb) * Number.parseFloat(memory))]));
  form.elements.price32.value = prices['32 GB'];
  form.elements.price64.value = prices['64 GB'];
  form.elements.price128.value = prices['128 GB'];
  form.elements.price256.value = prices['256 GB'];
  form.elements.price512.value = prices['512 GB'];
}
function setupRecycleCatalogManagement(){
  const form = document.getElementById('recycleCatalogForm');
  if(!form) return;
  form.addEventListener('submit', event => { event.preventDefault(); const prices = {'32 GB':Number(form.elements.price32.value), '64 GB':Number(form.elements.price64.value), '128 GB':Number(form.elements.price128.value), '256 GB':Number(form.elements.price256.value), '512 GB':Number(form.elements.price512.value)}; const items = readRecycleCatalog().filter(item => item.id !== recyclePriceRecordId && item.type !== 'global'); items.unshift({id: recyclePriceRecordId, type: 'global', prices, domain: 'recycle', updatedAt: Date.now()}); Promise.resolve(saveRecycleCatalog(items)).catch(error => console.warn('Recycle pricing cloud sync failed.', error)); renderRecycleCatalog(); });
  renderRecycleCatalog();
}

// ========== BRAND-AWARE PHONE CATALOG (still used to feed brand pages / Other Brands on the public site) ==========
function readPhoneCatalog(){
  return JSON.parse(localStorage.getItem(catalogKey) || '[]');
}
function savePhoneCatalog(phones){
  localStorage.setItem(catalogKey, JSON.stringify(phones));
}
function getPhonesByBrand(brand){
  const all = readPhoneCatalog();
  return all.filter(phone => (phone.brand || '').toLowerCase() === (brand || '').toLowerCase());
}
function getOtherBrandPhones(){
  const all = readPhoneCatalog();
  const mainBrands = ['apple', 'samsung', 'xiaomi', 'vivo', 'oneplus', 'poco', 'motorola', 'oppo', 'nokia'];
  return all.filter(phone => !mainBrands.includes((phone.brand || '').toLowerCase()));
}
function readReturns(){
  return window.swapioData ? window.swapioData.readReturns() : JSON.parse(localStorage.getItem(returnsKey) || '[]');
}
function saveReturns(items){
  if (window.swapioData && typeof window.swapioData.saveReturns === 'function') {
    return window.swapioData.saveReturns(items);
  }
  localStorage.setItem(returnsKey, JSON.stringify(items));
}
function saleIsLocked(item){
  if(item.status !== 'sold' || !item.saleDate) return false;
  return Date.now() - new Date(`${item.saleDate}T00:00:00`).getTime() >= 48 * 60 * 60 * 1000;
}
function seedInventory(){
  if(localStorage.getItem(inventoryKey) !== null) return;
  const today = new Date().toISOString().slice(0, 10);
  const sellStock = defaultSellModels.map((model, index) => ({model:model.name, imei:`DEMO-${String(index + 1).padStart(3, '0')}`, purchasePrice:Math.round(Number(model.price) * 0.72), purchaseDate:today, seller:'Demo seller', status:'in-stock', salePrice:'', paymentMethod:'', saleDate:'', buyer:''}));
  const demoSold = [
    {model:'Galaxy S21 FE', imei:'DEMO-SOLD-01', purchasePrice:'14500', purchaseDate:today, seller:'Demo seller', status:'sold', salePrice:'21499', paymentMethod:'online', saleDate:today, buyer:'Demo buyer'},
    {model:'iPhone SE (2022)', imei:'DEMO-SOLD-02', purchasePrice:'12000', purchaseDate:today, seller:'Demo seller', status:'sold', salePrice:'18499', paymentMethod:'cash', saleDate:today, buyer:'Demo buyer'}
  ];
  saveInventory([...sellStock, ...demoSold]);
}
function csvValue(value){ return `"${String(value ?? '').replace(/"/g, '""')}"`; }
function inventoryCsv(items){
  const columns = ['model','imei','purchasePrice','purchaseDate','seller','status','salePrice','paymentMethod','saleDate','buyer'];
  return [columns.join(','), ...items.map(item => columns.map(column => csvValue(item[column])).join(','))].join('\n');
}
function returnsCsv(items){
  const columns = ['model','customer','buyDate','returnDate','reason','notes'];
  return [columns.join(','), ...items.map(item => columns.map(column => csvValue(item[column])).join(','))].join('\n');
}
function downloadInventoryCsv(){
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([inventoryCsv(readInventory())], {type:'text/csv'}));
  link.download = 'swapio-inventory.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}
function downloadReturnsCsv(){
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([returnsCsv(readReturns())], {type:'text/csv'}));
  link.download = 'swapio-returns.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}
function parseCsvLine(line){
  const values = []; let value = ''; let quoted = false;
  for(let index = 0; index < line.length; index++){
    const character = line[index];
    if(character === '"' && line[index + 1] === '"'){ value += '"'; index++; }
    else if(character === '"') quoted = !quoted;
    else if(character === ',' && !quoted){ values.push(value); value = ''; }
    else value += character;
  }
  values.push(value); return values;
}
function formatCurrency(value){
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}
function numberToIndianWords(value){
  const num = Math.abs(Number(value || 0));
  if (num === 0) return 'Zero';
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const teens = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const scales = ['', 'thousand', 'lakh', 'crore'];

  function belowHundred(n){
    if (n < 10) return ones[n];
    if (n < 20) return teens[n - 10];
    const t = Math.floor(n / 10);
    const r = n % 10;
    return (r === 0 ? tens[t] : `${tens[t]} ${ones[r]}`);
  }

  function belowThousand(n){
    if (n < 100) return belowHundred(n);
    const h = Math.floor(n / 100);
    const r = n % 100;
    return r === 0 ? `${ones[h]} hundred` : `${ones[h]} hundred ${belowHundred(r)}`;
  }

  let result = '';
  let index = 0;
  let remaining = num;
  while (remaining > 0) {
    const chunk = remaining % 1000;
    if (chunk > 0) {
      const chunkText = belowThousand(chunk);
      const scale = scales[index];
      result = chunkText + (scale ? ` ${scale}` : '') + (result ? ` ${result}` : '')
    }
    remaining = Math.floor(remaining / 1000);
    index += 1;
  }

  return result.charAt(0).toUpperCase() + result.slice(1);
}
function getInventoryStatus(item){
  return String(item.status || 'in-stock').toLowerCase();
}
function getInventoryByStatus(statusList){
  const items = readInventory();
  return items.filter(item => statusList.includes(getInventoryStatus(item)));
}
function renderInventory(){
  const items = readInventory();
  const currentItems = getInventoryByStatus(['in-stock', 'reserved']);
  const soldItems = getInventoryByStatus(['sold']);
  const counts = items.reduce((result, item) => { result[item.status] = (result[item.status] || 0) + 1; return result; }, {});
  const stockTable = currentItems.length ? `<table class="inventory-table"><thead><tr><th>Model</th><th>Buy date</th><th>Seller</th><th>Status</th><th>Sale details</th><th></th></tr></thead><tbody>${currentItems.map((item, index) => { const originalIndex = items.findIndex(entry => entry === item); const locked = saleIsLocked(item); const paymentTag = paymentLabel(item.paymentMethod); const actionButtons = [
      `<button class="btn btn-ghost" data-edit-inventory="${originalIndex}">Edit</button>`,
      locked && item.status === 'sold' ? `<button class="btn btn-ghost" data-return-inventory="${originalIndex}">Mark return</button>` : '',
      `<button class="btn btn-ghost" data-delete-inventory="${originalIndex}">Remove</button>`
    ].filter(Boolean).join('');
    return `<tr class="${locked ? 'inventory-locked' : ''}"><td><strong>${item.model}</strong><small>${item.imei || 'No IMEI'}</small></td><td>₹${Number(item.purchasePrice || 0).toLocaleString('en-IN')}<small>${item.purchaseDate || '-'}</small></td><td>${item.seller || '-'}</td><td><span class="pill pill-${item.status === 'sold' ? 'green' : 'gold'}">${item.status}</span>${locked ? '<small>Locked after 48h</small>' : ''}</td><td>${item.salePrice ? `₹${Number(item.salePrice).toLocaleString('en-IN')}${paymentTag ? ` · <span class="pill pill-${item.paymentMethod === 'cash' ? 'gold' : 'green'}">${paymentTag}</span>` : ''}` : '-'}<small>${item.buyer || item.saleDate || ''}</small></td><td>${actionButtons}</td></tr>`; }).join('')}</tbody></table>` : '<p class="admin-empty">No current stock available.</p>';

  const soldTable = soldItems.length ? `<table class="inventory-table"><thead><tr><th>Model</th><th>Buy date</th><th>Seller</th><th>Sell date</th><th>Sale price</th><th>Buyer</th></tr></thead><tbody>${soldItems.map(item => `<tr><td><strong>${item.model}</strong><small>${item.imei || 'No IMEI'}</small></td><td>${item.purchaseDate || '-'}<small>₹${Number(item.purchasePrice || 0).toLocaleString('en-IN')}</small></td><td>${item.seller || '-'}</td><td>${item.saleDate || '-'}</td><td>${item.salePrice ? `₹${Number(item.salePrice).toLocaleString('en-IN')}` : '-'}</td><td>${item.buyer || '-'}</td></tr>`).join('')}</tbody></table>` : '<p class="admin-empty">No sold phones recorded yet.</p>';

  document.getElementById('inventorySummary').textContent = `Total: ${items.length} · In stock: ${counts['in-stock'] || 0} · Sold: ${counts.sold || 0} · In repair: ${counts.repair || 0}`;
  document.getElementById('inventoryList').innerHTML = `
    <div class="inventory-ledger-block">
      <h3 class="inventory-ledger-title">Current stock</h3>
      ${stockTable}
    </div>
    <div class="inventory-ledger-block" style="margin-top:20px;">
      <h3 class="inventory-ledger-title">Sold phones</h3>
      ${soldTable}
    </div>
  `;
}
function renderFinanceDashboard(){
  const items = readInventory();
  const soldItems = items.filter(item => getInventoryStatus(item) === 'sold');
  const availableItems = items.filter(item => ['in-stock', 'reserved'].includes(getInventoryStatus(item)));
  const totalPurchaseValue = items.reduce((sum, item) => sum + Number(item.purchasePrice || 0), 0);
  const totalSaleValue = soldItems.reduce((sum, item) => sum + Number(item.salePrice || 0), 0);
  const totalCostOfSold = soldItems.reduce((sum, item) => sum + Number(item.purchasePrice || 0), 0);
  const totalProfit = totalSaleValue - totalCostOfSold;
  const totalAvailableUnits = availableItems.length;
  const totalAvailableValue = availableItems.reduce((sum, item) => sum + Number(item.purchasePrice || 0), 0);
  const monthlyMap = new Map();

  items.forEach(item => {
    const month = (item.saleDate || item.purchaseDate || new Date().toISOString().slice(0, 10)).slice(0, 7);
    if (!monthlyMap.has(month)) {
      monthlyMap.set(month, { month, bought: 0, sold: 0, soldUnits: 0, boughtUnits: 0, profit: 0, available: 0 });
    }
    const bucket = monthlyMap.get(month);
    const purchase = Number(item.purchasePrice || 0);
    const sale = Number(item.salePrice || 0);

    if (item.purchaseDate && item.purchaseDate.startsWith(month)) {
      bucket.bought += purchase;
      bucket.boughtUnits += 1;
    }

    if (getInventoryStatus(item) === 'sold' && item.saleDate && item.saleDate.startsWith(month)) {
      bucket.sold += sale;
      bucket.soldUnits += 1;
      bucket.profit += (sale - purchase);
    }

    if (['in-stock', 'reserved'].includes(getInventoryStatus(item))) {
      bucket.available += 1;
    }
  });

  const monthlyRows = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  const financeSummary = document.getElementById('financeSummary');
  const financeOverview = document.getElementById('financeOverview');
  const financeMonthlyReport = document.getElementById('financeMonthlyReport');
  const financeList = document.getElementById('financeList');

  if (financeSummary) {
    financeSummary.textContent = `Bought: ${items.length} mobile(s) · Sold: ${soldItems.length} · Available: ${totalAvailableUnits} · Profit: ${formatCurrency(totalProfit)}`;
  }

  if (financeOverview) {
    financeOverview.innerHTML = `
      <div class="admin-model-item"><div class="admin-model-detail"><p>Total buy amount</p><h3>${formatCurrency(totalPurchaseValue)}</h3></div></div>
      <div class="admin-model-item"><div class="admin-model-detail"><p>Total sold amount</p><h3>${formatCurrency(totalSaleValue)}</h3></div></div>
      <div class="admin-model-item"><div class="admin-model-detail"><p>Net profit</p><h3>${formatCurrency(totalProfit)}</h3></div></div>
      <div class="admin-model-item"><div class="admin-model-detail"><p>Available stock value</p><h3>${formatCurrency(totalAvailableValue)}</h3></div></div>
    `;
  }

  if (financeMonthlyReport) {
    financeMonthlyReport.innerHTML = monthlyRows.length
      ? `<table class="inventory-table"><thead><tr><th>Month</th><th>Buy value</th><th>Sold value</th><th>Sold units</th><th>Profit</th><th>Available</th></tr></thead><tbody>${monthlyRows.map(row => `
          <tr>
            <td><strong>${row.month}</strong></td>
            <td>${formatCurrency(row.bought)}</td>
            <td>${formatCurrency(row.sold)}</td>
            <td>${row.soldUnits}</td>
            <td>${formatCurrency(row.profit)}</td>
            <td>${row.available}</td>
          </tr>`).join('')}</tbody></table>`
      : '<p class="admin-empty">No monthly activity yet.</p>';
  }

  if (financeList) {
    financeList.innerHTML = items.length
      ? `<table class="inventory-table"><thead><tr><th>Model</th><th>Buy date</th><th>Sell date</th><th>Buy price</th><th>Sell price</th><th>Status</th></tr></thead><tbody>${items.map(item => `
          <tr>
            <td><strong>${item.model || '-'}</strong><small>${item.imei || 'No IMEI'}</small></td>
            <td>${item.purchaseDate || '-'}</td>
            <td>${item.saleDate || '-'}</td>
            <td>${formatCurrency(item.purchasePrice)}</td>
            <td>${item.salePrice ? formatCurrency(item.salePrice) : '-'}</td>
            <td><span class="pill pill-${getInventoryStatus(item) === 'sold' ? 'green' : 'gold'}">${item.status || 'in-stock'}</span></td>
          </tr>`).join('')}</tbody></table>`
      : '<p class="admin-empty">No inventory rows available.</p>';
  }
}
function paymentLabel(method){
  if(method === 'cash') return 'Cash';
  if(method === 'online') return 'Online';
  return '';
}
function readPhoneCatalog(){
  if (window.swapioData && typeof window.swapioData.readPhoneCatalog === 'function') {
    return window.swapioData.readPhoneCatalog();
  }
  return JSON.parse(localStorage.getItem(catalogKey) || '[]');
}
function savePhoneCatalog(phones){
  if (window.swapioData && typeof window.swapioData.savePhoneCatalog === 'function') {
    return window.swapioData.savePhoneCatalog(phones);
  }
  localStorage.setItem(catalogKey, JSON.stringify(phones));
}
function renderReturns(){
  const list = document.getElementById('returnList');
  const items = readReturns();
  list.innerHTML = items.length ? `<table class="inventory-table"><thead><tr><th>Model</th><th>Customer</th><th>Buy date</th><th>Return date</th><th>Reason</th><th>Notes</th><th></th></tr></thead><tbody>${items.map((item, index) => `<tr><td><strong>${item.model}</strong></td><td>${item.customer || '-'}</td><td>${item.buyDate || '-'}</td><td>${item.returnDate}</td><td>${item.reason}</td><td>${item.notes || '-'}</td><td><button class="btn btn-ghost" data-delete-return="${index}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<p class="admin-empty">No returns recorded yet.</p>';
}
function generateBillHtml(bill, saveState = {}) {
  const singleItem = {
    description: bill.model || 'Phone',
    hsn: bill.hsn || '85171300',
    qty: Number(bill.quantity || 1),
    rate: Number(bill.salePrice || 0),
    amount: Number(bill.salePrice || 0),
    imei: bill.imei || ''
  };
  const invoiceItems = Array.isArray(bill.items) && bill.items.length ? bill.items : [singleItem];
  const invoiceLines = invoiceItems.map(item => {
    const qty = Number(item.qty || 1);
    const amount = Number(item.amount || item.rate * qty || 0);
    const rate = Number(item.rate || (qty ? amount / qty : amount));
    return { item, qty, rate, amount };
  });
  const totalQty = invoiceLines.reduce((sum, line) => sum + line.qty, 0);
  const totalAmount = invoiceLines.reduce((sum, line) => sum + line.amount, 0);
  const invoiceNumberRaw = String(bill.billNumber || '0000').replace(/^BILL[-\s]*/i, '').replace(/[^\d]/g, '');
  const invoiceNumber = invoiceNumberRaw ? String(Number(invoiceNumberRaw)).padStart(3, '0') : '001';
  const amountInWords = numberToIndianWords(Math.round(totalAmount));
  const saleDateParts = String(bill.saleDate || '').split('-');
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const saleDate = saleDateParts.length === 3
    ? `${saleDateParts[2]}-${monthNames[Number(saleDateParts[1]) - 1] || saleDateParts[1]}-${String(saleDateParts[0]).slice(-2)}`
    : String(bill.saleDate || '');
  const firebaseSaved = saveState.firebase !== false;
  const localSaved = saveState.local !== false;
  const driveSaved = !!saveState.drive;

  return `
    <style>
      @page { size: A4; margin: 0; }
      .bill-actions { display: flex; gap: 10px; margin-bottom: 12px; }
      .bill-action-btn { border: 1px solid #222; background: #fff; color: #111; border-radius: 4px; padding: 8px 12px; font-size: 13px; font-weight: 700; cursor: pointer; }
      .bill-action-btn.primary { background: #ef6a38; border-color: #ef6a38; color: #fff; }
      .tax-sheet { box-sizing: border-box; width: 100%; max-width: 820px; margin: 0 auto; background: #fff; color: #111; font-family: Arial, sans-serif; font-size: 10px; border: 1px solid #111; }
      .tax-title { text-align: center; font-size: 16px; font-weight: 800; padding: 7px 0 6px; }
      .tax-grid { display: grid; grid-template-columns: 50% 25% 25%; }
      .tax-grid.meta-grid { grid-template-columns: 50% 25% 25%; }
      .tax-cell { box-sizing: border-box; border-top: 1px solid #111; border-right: 1px solid #111; padding: 5px 7px; min-height: 24px; line-height: 1.25; }
      .tax-cell:last-child { border-right: 0; }
      .tax-cell.head { font-weight: 700; }
      .tax-cell.party { min-height: 68px; }
      .tax-cell.party-name { font-weight: 700; }
      .items-grid { width: 100%; border-collapse: collapse; table-layout: fixed; border-top: 1px solid #111; }
      .items-grid th, .items-grid td { border-right: 1px solid #111; border-bottom: 1px solid #111; padding: 5px 4px; vertical-align: top; }
      .items-grid th { text-align: center; font-size: 9px; }
      .items-grid td { height: 26px; }
      .items-grid th:last-child, .items-grid td:last-child { border-right: 0; }
      .items-grid tr:last-child td { border-bottom: 0; }
      .items-grid .c1 { width: 5%; text-align: center; }
      .items-grid .c2 { width: 43%; }
      .items-grid .c3 { width: 10%; text-align: center; }
      .items-grid .c4 { width: 11%; text-align: center; }
      .items-grid .c5 { width: 10%; text-align: right; }
      .items-grid .c6 { width: 7%; text-align: center; }
      .items-grid .c7 { width: 7%; text-align: center; }
      .items-grid .c8 { width: 7%; text-align: right; }
      .items-body { height: 190px; }
      .total-row td { height: 38px; border-top: 1px solid #111; vertical-align: middle; }
      .words-grid { display: grid; grid-template-columns: 66% 34%; border-top: 1px solid #111; }
      .words-cell { border-right: 1px solid #111; padding: 5px 7px; min-height: 56px; }
      .words-cell:last-child { border-right: 0; }
      .taxable-table { border-collapse: collapse; width: 100%; }
      .taxable-table td { padding: 4px 6px; border-bottom: 1px solid #111; }
      .taxable-table tr:last-child td { border-bottom: 0; font-weight: 800; }
      .bottom-grid { display: grid; grid-template-columns: 50% 50%; border-top: 1px solid #111; min-height: 116px; }
      .bottom-left { border-right: 1px solid #111; padding: 7px; }
      .bottom-right { padding: 0; }
      .bank-table { width: 100%; border-collapse: collapse; }
      .bank-table td { padding: 4px 6px; vertical-align: top; }
      .signature { height: 64px; border-top: 1px solid #111; text-align: right; padding: 6px 7px; }
      .footer { text-align: center; font-size: 9px; padding: 6px; border-top: 1px solid #111; }
      .save-row { display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; margin-top: 12px; }
      .save-tag { border: 1px solid #d1d5db; border-radius: 999px; padding: 7px 10px; font-size: 11px; font-weight: 700; }
      @media print {
        @page { size: A4; margin: 0; }
        html, body { margin: 0 !important; background: #fff !important; }
        body * { visibility: hidden !important; }
        #billingPrintPreview, #billingPrintPreview * { visibility: visible !important; }
        #billingPrintPreview { position: absolute; left: 0; top: 0; width: 210mm; padding: 5mm; margin: 0; border: 0; }
        .bill-actions, .save-row { display: none !important; }
        .tax-sheet { max-width: none; width: 200mm; }
        .items-body { height: 165px; }
      }
    </style>
    <div class="bill-actions">
      <button class="bill-action-btn" type="button" onclick="window.print()">Print</button>
      <button class="bill-action-btn" type="button" onclick="saveCurrentBillAsPdf()">Save as PDF</button>
      <button class="bill-action-btn primary" type="button" onclick="shareCurrentBill()">Share</button>
    </div>
    <div class="tax-sheet">
      <div class="tax-title">TAX INVOICE</div>
      <div class="tax-grid">
        <div class="tax-cell party" style="grid-row:span 2">
          <strong>SmartSwap.Store</strong><br>
          B 1, Shop No. 3, Duggal Colony, Gate No. 1,<br>
          Deoli Road, New Delhi - 110080<br>
          GSTIN/UIN: 07ABCD1234F1Z5<br>
          State Name: Delhi, Code: 07<br>
          Contact: 8800477859<br>
          Email: smartswap.store@gmail.com
        </div>
        <div class="tax-cell head">Invoice No.<br><strong class="bill-no">${invoiceNumber}</strong></div>
        <div class="tax-cell head">Dated<br><strong>${saleDate || '-'}</strong></div>
        <div class="tax-cell">Delivery Note<br>${bill.deliveryNote || ''}</div>
        <div class="tax-cell">Mode/Terms of Payment<br>${String(bill.paymentMethod || '').toUpperCase()}</div>
      </div>
      <div class="tax-grid">
        <div class="tax-cell party" style="grid-column:1/-1">Consignee (Ship to)<br><strong class="party-name">${bill.customerName || 'Cash'}</strong><br>${bill.customerAddress || ''}<br>State Name: Delhi, Code: 07</div>
      </div>
      <div class="tax-grid" style="grid-template-columns:75% 25%">
        <div class="tax-cell party">Buyer (Bill to)<br><strong class="party-name">${bill.customerName || 'Cash'}</strong><br>${bill.customerAddress || ''}<br>GSTIN: ${bill.customerGSTIN || '-'}<br>State Name: Delhi, Code: 07</div>
        <div class="tax-cell">Destination<br>${bill.destination || ''}</div>
      </div>
      <table class="items-grid">
        <thead>
          <tr>
            <th class="c1">Sl.<br>No.</th>
            <th class="c2">Description of Goods</th>
            <th class="c3">HSN/SAC</th>
            <th class="c4">Quantity</th>
            <th class="c5">Rate</th>
            <th class="c6">per</th>
            <th class="c7">Disc.<br>%</th>
            <th class="c8">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${invoiceLines.map((line, index) => `
            <tr>
              <td class="c1">${index + 1}</td>
              <td class="c2"><strong>${line.item.description || line.item.model || 'Phone'}</strong>${line.item.imei ? `<br>IMEI: ${line.item.imei}` : ''}</td>
              <td class="c3">${line.item.hsn || bill.hsn || '85171300'}</td>
              <td class="c4">${line.qty} PCS</td>
              <td class="c5">${formatCurrency(line.rate).replace('₹', '')}</td>
              <td class="c6">PCS</td>
              <td class="c7"></td>
              <td class="c8">${formatCurrency(line.amount).replace('₹', '')}</td>
            </tr>
          `).join('')}
          <tr class="items-body"><td colspan="8"></td></tr>
          <tr class="total-row">
            <td colspan="3"></td>
            <td style="text-align:center"><strong>Total</strong></td>
            <td colspan="2"></td>
            <td style="text-align:center"><strong>${totalQty} PCS</strong></td>
            <td style="text-align:right"><strong>₹ ${totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</strong></td>
          </tr>
        </tbody>
      </table>
      <div class="words-grid">
        <div class="words-cell"><strong>Amount Chargeable (in words)</strong><br><strong>${amountInWords} Rupees Only</strong></div>
        <div class="words-cell" style="text-align:right"><strong>E. &amp; O.E</strong><table class="taxable-table"><tr><td>Taxable Value</td></tr><tr><td>${totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td></tr><tr><td>Total: ${totalAmount.toLocaleString('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td></tr></table></div>
      </div>
      <div class="tax-cell" style="border-right:0">Tax Amount (in words): NIL</div>
      <div class="bottom-grid">
        <div class="bottom-left"><strong>Declaration</strong><br>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</div>
        <div class="bottom-right">
          <table class="bank-table">
            <tr><td colspan="2"><strong>Company's Bank Details</strong></td></tr>
            <tr><td>A/c Holder's Name</td><td>: SmartSwap.Store</td></tr>
            <tr><td>Bank Name</td><td>: SVC CO-OPERATIVE BANK LTD</td></tr>
            <tr><td>A/c No.</td><td>: 125004180000224</td></tr>
            <tr><td>Branch &amp; IFSC Code</td><td>: NEHRU PLACE, NEW DELHI &amp; SVCB0000050</td></tr>
          </table>
          <div class="signature"><strong>for SmartSwap.Store</strong><br><br>Authorised Signatory</div>
        </div>
      </div>
      <div class="footer"><strong>SUBJECT TO DELHI JURISDICTION</strong><br>This is a Computer Generated Invoice</div>
    </div>
    <div class="save-row">
      <span class="save-tag">${firebaseSaved ? '✓ Saved to Firebase' : '⚠ Firebase save failed'}</span>
      <span class="save-tag">${localSaved ? '✓ Backed up on PC' : '⚠ PC backup failed'}</span>
      <span class="save-tag">${driveSaved ? '✓ Copied to Drive' : '⏳ Drive + Gmail pending'}</span>
    </div>
    <div class="save-row">
      <span class="save-tag ${firebaseSaved ? 'success' : 'warning'}">${firebaseSaved ? '✓ Saved to Firebase' : '⚠ Firebase save failed'}</span>
      <span class="save-tag ${localSaved ? 'success' : 'warning'}">${localSaved ? '✓ Backed up on PC' : '⚠ PC backup failed'}</span>
      <span class="save-tag ${driveSaved ? 'success' : 'pending'}">${driveSaved ? '✓ Copied to Drive + emailed to admin' : '⏳ Drive + Gmail pending'}</span>
    </div>
  `;
}
function showBillPreview(bill){
  const preview = document.getElementById('billingPrintPreview');
  if (!preview) return;
  preview.innerHTML = generateBillHtml(bill, bill.saveStatus || { firebase: true, local: true, drive: false });
  preview.style.display = 'block';
}
function printCurrentBill(){
  const preview = document.getElementById('billingPrintPreview');
  if (!preview || !preview.innerHTML.trim()) return;
  const previousTitle = document.title;
  document.title = '';
  window.print();
  setTimeout(() => { document.title = previousTitle; }, 300);
}
function saveCurrentBillAsPdf(){
  const preview = document.getElementById('billingPrintPreview');
  if (!preview || !preview.innerHTML.trim()) return;
  const previousTitle = document.title;
  document.title = `SmartSwap_${String(preview.querySelector('.bill-no')?.textContent || 'invoice').trim()}_invoice`;
  window.print();
  setTimeout(() => { document.title = previousTitle; }, 300);
}

async function shareCurrentBill(){
  const preview = document.getElementById('billingPrintPreview');
  if (!preview || !preview.innerHTML.trim()) {
    window.alert('Save or open a bill before sharing.');
    return;
  }
  const billNo = preview.querySelector('.bill-no')?.textContent?.trim() || 'invoice';
  const customer = preview.querySelector('.party-name')?.textContent?.trim() || 'Customer';
  const amountCell = preview.querySelector('.total-row td:last-child')?.textContent?.trim() || '';
  const amount = amountCell || preview.textContent.match(/Total:\s*([0-9,.]+)/)?.[1] || '';
  const shareText = `SmartSwap.Store Invoice ${billNo}\nBuyer: ${customer}\nAmount: ${amount}`;

  try {
    const invoice = preview.cloneNode(true);
    invoice.querySelector('.bill-actions')?.remove();
    invoice.querySelector('.save-row')?.remove();
    const printableHtml = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>SmartSwap Invoice ${billNo}</title></head><body>${invoice.innerHTML}</body></html>`;
    const file = new File([printableHtml], `SmartSwap_${billNo}_invoice.html`, { type: 'text/html' });
    const canShareFiles = navigator.canShare ? navigator.canShare({ files: [file] }) : false;

    if (navigator.share && canShareFiles) {
      await navigator.share({
        title: `SmartSwap Invoice ${billNo}`,
        text: shareText,
        files: [file]
      });
      return;
    }
    if (navigator.share) {
      await navigator.share({
        title: `SmartSwap Invoice ${billNo}`,
        text: shareText
      });
      return;
    }
  } catch (error) {
    if (error && error.name === 'AbortError') return;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareText);
    }
  } catch (error) {
    console.error('Could not copy bill details', error);
  }

  window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText}\n\nTo attach the invoice, use Save as PDF first and add the PDF in WhatsApp.`)}`, '_blank', 'noopener,noreferrer');
}
function downloadBillBackup(){
  const bills = readBills();
  const currentBill = bills[0] || {};
  const billCode = String(currentBill.billNumber || 'BILL-0000').replace(/\s+/g, '-');
  const blob = new Blob([JSON.stringify(bills, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `SmartSwap_${billCode}_backup.json`;
  link.click();
  URL.revokeObjectURL(url);
}
function renderBillingLedger(){
  const list = document.getElementById('billingList');
  const bills = readBills();
  if (!list) return;
  list.innerHTML = bills.length ? `<table class="inventory-table"><thead><tr><th>Bill</th><th>Customer</th><th>Model</th><th>Sale date</th><th>Price</th><th>Payment</th><th>Notes</th><th>Action</th></tr></thead><tbody>${bills.map((bill, index) => `<tr><td><strong>${bill.billNumber || `#${index + 1}`}</strong></td><td>${bill.customerName || '-'}<small>${bill.customerPhone || ''}</small></td><td>${bill.model || '-'}</td><td>${bill.saleDate || '-'}</td><td>${bill.salePrice ? formatCurrency(bill.salePrice) : '-'}</td><td>${bill.paymentMethod || '-'}</td><td>${bill.notes || '-'}</td><td><button class="btn btn-ghost" data-view-bill="${index}">Print</button> <button class="btn btn-ghost" data-edit-bill="${index}">Edit</button> <button class="btn btn-ghost" data-delete-bill="${index}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<p class="admin-empty">No sales bills recorded yet.</p>';
}
function setupInventory(){
  const form = document.getElementById('inventoryForm');
  if(!form) return;
  const fields = form.elements;
  const saveStatus = document.getElementById('inventorySaveStatus');
  const announceInventorySave = synced => {
    if (!saveStatus) return;
    saveStatus.hidden = false;
    saveStatus.className = `inventory-save-status ${synced ? 'ok' : 'err'}`;
    saveStatus.textContent = synced
      ? 'Inventory saved to the website and this browser.'
      : 'Inventory saved only in this browser because website sync is unavailable.';
  };
  const persistInventory = async items => {
    try {
      const synced = await saveInventory(items) === true;
      announceInventorySave(synced);
      window.dispatchEvent(new Event('swapio:inventory-updated'));
      return synced;
    } catch (error) {
      console.error('Inventory cloud sync failed', error);
      if (saveStatus) {
        saveStatus.hidden = false;
        saveStatus.className = 'inventory-save-status err';
        saveStatus.textContent = 'Inventory save failed. Check browser storage, your connection, and Firebase permissions.';
      }
      window.dispatchEvent(new Event('swapio:inventory-updated'));
      return false;
    }
  };
  const reset = () => { form.reset(); fields.inventoryIndex.value = ''; form.querySelector('button[type="submit"]').textContent = 'Add inventory'; document.getElementById('cancelInventoryEdit').hidden = true; };
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const index = data.inventoryIndex;
    delete data.inventoryIndex;
    const items = readInventory();
    if(index === '') items.unshift(data);
    else items[Number(index)] = data;
    await persistInventory(items);
    reset();
    renderInventory();
    renderFinanceDashboard();
  });
  document.getElementById('cancelInventoryEdit').addEventListener('click', reset);
  document.getElementById('inventoryList').addEventListener('click', async event => {
    const edit = event.target.closest('[data-edit-inventory]');
    const returned = event.target.closest('[data-return-inventory]');
    const remove = event.target.closest('[data-delete-inventory]');
    const items = readInventory();
    if(edit){ const item = items[Number(edit.dataset.editInventory)]; Object.keys(item).forEach(key => { if(fields[key]) fields[key].value = item[key]; }); fields.inventoryIndex.value = edit.dataset.editInventory; form.querySelector('button[type="submit"]').textContent = 'Update inventory'; document.getElementById('cancelInventoryEdit').hidden = false; form.scrollIntoView({behavior:'smooth', block:'center'}); }
    if(returned){ const item = items[Number(returned.dataset.returnInventory)]; const reason = window.prompt('Return reason?'); if(!reason) return; const returnDate = new Date().toISOString().slice(0, 10); item.status = 'returned'; await persistInventory(items); const returns = readReturns(); returns.unshift({model:item.model, customer:item.buyer || '', buyDate:item.purchaseDate || '', returnDate, reason, notes:'Linked from inventory'}); saveReturns(returns); renderInventory(); renderReturns(); renderFinanceDashboard(); }
    if(remove){ const index = Number(remove.dataset.deleteInventory); if(!window.confirm(`Remove "${items[index].model}" from inventory?`)) return; items.splice(index, 1); await persistInventory(items); renderInventory(); renderFinanceDashboard(); }
  });
  document.getElementById('exportInventory').addEventListener('click', downloadInventoryCsv);
  document.getElementById('exportReturns').addEventListener('click', downloadReturnsCsv);
  document.getElementById('importInventory').addEventListener('change', event => {
    const file = event.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const lines = String(reader.result || '').trim().split(/\r?\n/);
        const columns = parseCsvLine(lines.shift() || '');
        if (!columns.includes('model')) throw new Error('The CSV must include a model column.');
        const imported = lines.filter(Boolean).map(line => Object.fromEntries(parseCsvLine(line).map((value, index) => [columns[index], value])));
        await persistInventory([...imported, ...readInventory()]);
        renderInventory();
        renderFinanceDashboard();
        event.target.value = '';
      } catch (error) {
        console.error('Inventory CSV import failed', error);
        if (saveStatus) {
          saveStatus.hidden = false;
          saveStatus.className = 'inventory-save-status err';
          saveStatus.textContent = `Could not import inventory CSV: ${error.message}`;
        }
      }
    };
    reader.onerror = () => {
      console.error('Could not read selected inventory CSV', reader.error);
      if (saveStatus) {
        saveStatus.hidden = false;
        saveStatus.className = 'inventory-save-status err';
        saveStatus.textContent = 'Could not read the selected CSV file.';
      }
    };
    reader.readAsText(file);
  });
  seedInventory();
  renderInventory();
  renderReturns();
  renderBillingLedger();
  renderFinanceDashboard();
}

function renderAdminProducts(){
  const list = document.getElementById('adminProducts');
  if(!list) return;
  const products = readProducts();
  list.innerHTML = products.length ? products.map((product, index) => `
    <article class="admin-item">
      ${(product.frontImage || product.photos?.[0]) ? `<div class="admin-thumb-stack"><img src="${product.frontImage || product.photos[0]}" alt="${product.name} front">${product.backImage ? `<img src="${product.backImage}" alt="${product.name} back">` : ''}</div>` : '<div class="admin-thumb">PHONE</div>'}
      <div><h4>${product.name}</h4><p>${product.brand} · ₹${Number(product.price).toLocaleString('en-IN')} · ${product.visible ? 'Visible' : 'Hidden'}</p><small>${product.details || 'No extra details'}</small></div>
      <button class="btn btn-ghost" data-edit-product="${index}">Edit</button>
      <button class="btn btn-ghost" data-toggle-product="${index}">${product.visible ? 'Hide' : 'Show'}</button>
      <button class="btn btn-ghost" data-delete-product="${index}">Delete</button>
    </article>`).join('') : '<p class="admin-empty">No admin products added yet.</p>';
}

let adminRequestType = 'all';
let adminRequestStatus = 'all';
let adminRequestDate = 'all';
let adminSubmissionsCache = [];

function submissionType(item){
  const type = String(item.type || '').toLowerCase();
  return ['buy', 'sell', 'repair', 'recycle'].includes(type) ? type : 'sell';
}

function submissionStatus(item){
  return String(item.status || 'new').toLowerCase().replace(/\s+/g, '-');
}

function submissionRequestNumber(item){
  if (item.requestNumber) return item.requestNumber;
  const prefix = submissionType(item) === 'buy' ? 'BUY' : submissionType(item).toUpperCase();
  return `${prefix}-${String(item.id || 'PENDING').slice(-4).toUpperCase()}`;
}

function submissionDisplayValue(value){
  if (value === null || value === undefined || value === '') return '-';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

function submissionDateTime(value){
  const date = new Date(Number(value) || value);
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

function submissionDateKey(value){
  const date = new Date(Number(value) || value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function adminDateKey(offset = 0){
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function requestAnswerRows(title, labels, answers, yesMeaning, noMeaning, problemWhen){
  if (!Array.isArray(answers) || !answers.length) return '';
  return `<section class="request-answer-section"><h4>${title}</h4><div class="request-answer-list">${labels.map((label, index) => {
    const answer = String(answers[index] || 'Not answered');
    const isProblem = problemWhen(answer, index);
    const meaning = answer === 'Yes' ? yesMeaning : answer === 'No' ? noMeaning : answer;
    return `<div class="request-answer-row ${isProblem ? 'is-problem' : 'is-ok'}"><span>${label}</span><strong>${meaning}</strong></div>`;
  }).join('')}</div></section>`;
}

function requestDetailMarkup(item){
  const problemLabels = ['Front Camera', 'Back Camera', 'Volume Button', 'Finger Touch', 'WiFi', 'Battery', 'Speaker', 'Power Button'];
  const screenBodyLabels = ['Broken / scratched screen', 'Dead spot / visible line / discoloration', 'Scratch / dent on body', 'Panel missing / broken'];
  const conditionLabels = ['Calls', 'Touch screen', 'Original screen'];
  const accessoryLabels = ['Original charger', 'Original box with same IMEI', 'Original bill with IMEI'];
  const excluded = ['id', 'photos', 'problemAnswers', 'conditionAnswers', 'accessoryAnswers', 'createdAt'];
  const fields = Object.entries(item).filter(([key, value]) => !excluded.includes(key) && value !== '').map(([key, value]) => `<div class="request-detail-field"><strong>${key.replace(/([A-Z])/g, ' $1')}</strong><span>${submissionDisplayValue(value)}</span></div>`).join('');
  const screenBodySection = Array.isArray(item.screenBodyAnswers) && item.screenBodyAnswers.length
    ? requestAnswerRows('Screen / body condition', screenBodyLabels, item.screenBodyAnswers, 'Damage found', 'No damage', answer => answer === 'Yes')
    : '<section class="request-answer-section"><h4>Screen / body condition</h4><div class="request-not-collected">Not collected in this request.</div></section>';
  const usesWorkingStatus = item.problemAnswerMode === 'working-status-v1';
  const functionalYesMeaning = usesWorkingStatus ? 'Working' : 'Not working';
  const functionalNoMeaning = usesWorkingStatus ? 'Not working' : 'Working';
  const functionalProblemValue = usesWorkingStatus ? 'No' : 'Yes';
  return `<div class="request-detail-form"><div class="request-detail-field"><strong>Created time</strong><span>${submissionDateTime(item.createdAt)}</span></div>${fields}</div>${screenBodySection}${requestAnswerRows('Functional / physical problems', problemLabels, item.problemAnswers, functionalYesMeaning, functionalNoMeaning, answer => answer === functionalProblemValue)}${requestAnswerRows('Device condition', conditionLabels, item.conditionAnswers, 'Working / original', 'Problem / changed', answer => answer === 'No')}${requestAnswerRows('Accessories', accessoryLabels, item.accessoryAnswers, 'Available', 'Not available', answer => answer === 'No')}`;
}

function renderAdminSubmissionTabs(submissions){
  document.querySelectorAll('[data-request-type]').forEach(tab => {
    const type = tab.dataset.requestType;
    const count = type === 'all' ? submissions.length : submissions.filter(item => submissionType(item) === type).length;
    tab.querySelector('span').textContent = count;
    const active = type === adminRequestType;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
}

async function renderAdminSubmissions(){
  const list = document.getElementById('adminSubmissions');
  try {
    adminSubmissionsCache = (await readSubmissions()) || [];
    const dateInput = document.getElementById('requestDateInput');
    const dateStrip = document.getElementById('requestDateStrip');
    const recentDates = Array.from({length: 8}, (_, index) => adminDateKey(-index));
    if (dateStrip) dateStrip.innerHTML = `${recentDates.map((date, index) => `<button type="button" class="request-date-button ${adminRequestDate === date ? 'active' : ''}" data-request-date="${date}">${index === 0 ? 'Today' : date.slice(-2)}</button>`).join('')}<button type="button" class="request-date-button ${adminRequestDate === 'all' ? 'active' : ''}" data-request-date="all">All</button>`;
    if (dateInput) {
      dateInput.value = recentDates.includes(adminRequestDate) || adminRequestDate === 'all' ? '' : adminRequestDate;
    }
    renderAdminSubmissionTabs(adminSubmissionsCache);
    const selectedDate = adminRequestDate === 'today' ? adminDateKey() : adminRequestDate === 'yesterday' ? adminDateKey(-1) : adminRequestDate;
    const filtered = adminSubmissionsCache
      .filter(item => (adminRequestType === 'all' || submissionType(item) === adminRequestType) && (adminRequestStatus === 'all' || submissionStatus(item) === adminRequestStatus) && (selectedDate === 'all' || submissionDateKey(item.createdAt) === selectedDate))
      .sort((first, second) => (Number(second.createdAt) || new Date(second.createdAt).getTime() || 0) - (Number(first.createdAt) || new Date(first.createdAt).getTime() || 0));
    const summary = document.getElementById('requestSummary');
    if(summary) summary.textContent = `${adminRequestType === 'all' ? 'All requests' : adminRequestType.charAt(0).toUpperCase() + adminRequestType.slice(1) + ' queue'} · Total: ${filtered.length} · New: ${filtered.filter(item => submissionStatus(item) === 'new').length} · In progress: ${filtered.filter(item => submissionStatus(item) === 'in-progress').length} · Completed: ${filtered.filter(item => submissionStatus(item) === 'completed').length}`;
    list.innerHTML = filtered.length ? filtered.map(item => {
      const requestNumber = submissionRequestNumber(item);
      const details = Object.entries(item).filter(([key, value]) => !['type', 'name', 'phone', 'customerPhone', 'email', 'createdAt', 'photos', 'status', 'requestNumber', 'id'].includes(key) && value !== '').map(([key, value]) => `<span><strong>${key.replace(/([A-Z])/g, ' $1')}</strong>${typeof value === 'object' ? JSON.stringify(value) : value}</span>`).join('');
      const status = submissionStatus(item);
      return `<article class="submission-item request-row" data-request-id="${item.id || ''}"><div class="request-row-cell request-number-cell"><strong>${requestNumber}</strong><small>Request no.</small></div><div class="request-row-cell"><strong>${submissionType(item)}</strong><small>Category</small></div><div class="request-row-cell"><strong>${item.name || 'Customer'}</strong><small>Customer</small></div><div class="request-row-cell"><strong>${item.customerPhone || item.phone || item.email || 'No contact'}</strong><small>Mobile</small></div><div class="request-row-cell request-time-cell"><strong>${item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN', {dateStyle:'short', timeStyle:'short'}) : 'Unknown'}</strong><small>Created</small></div><small class="request-row-hint">Tap to view full request</small></article>`;
    }).join('') : '<p class="admin-empty">No requests in this queue.</p>';
  } catch (error) {
    list.innerHTML = `<p class="admin-empty">Could not load customer requests. ${error.message || 'Check Firebase permissions.'}</p>`;
  }
}

const adminCatalogViews = { buy: null, sell: null, buyOpen: true, sellOpen: true };

function catalogBrandLabel(model){
  if (/^poco\b/i.test(String(model.name || '').trim())) return 'Poco';
  const brand = normalizeBrandLabel(String(model.brand || '').trim()) || normalizeBrandLabel(String(model.spec || '').split('·').pop().trim());
  return brand || 'Other';
}

function catalogModelBrand(model){
  return normalizeBrandLabel(model.brand || String(model.spec || '').split('·').pop().trim());
}

function catalogVariantSummary(model){
  if(Array.isArray(model.storageVariants) && model.storageVariants.length){
    return model.storageVariants.map(item => `${item.storage}: ₹${Number(item.price || 0).toLocaleString('en-IN')}`).join(' · ');
  }
  return model.spec || 'No storage variant added';
}

function catalogModelSearchResults(type, query, scope, view = null){
  const models = type === 'buy' ? getCatalogBuyModels() : getCatalogSellModels();
  const needle = String(query || '').trim().toLowerCase();
  if(!needle) return [];
  return models.filter(model => {
    const brand = catalogBrandLabel(model).toLowerCase();
    const selected = String(view || '').toLowerCase();
    if(scope === 'brand' && selected && brand !== selected) return false;
    const name = String(model.name || '').toLowerCase();
    const spec = String(model.spec || '').toLowerCase();
    const text = `${brand} ${name} ${spec}`;
    return text.includes(needle);
  }).slice(0, 12);
}

function getCatalogBuyModels(){
  const buyModels = activeCatalogModels(readBuyModels()).map(model => ({...model, custom:false}));
  const customProducts = readProducts().map((product, index) => ({
    ...product,
    customIndex: index,
    custom: true,
    image: product.frontImage || product.photos?.[0] || '',
    spec: product.details || `${product.brand} · Added phone`,
    price: product.price,
    grade: product.grade || 'Superb',
    warranty: product.warranty || '30-day'
  })).filter(product => product.deleted !== true);
  return [...buyModels, ...customProducts].filter((model, index, all) => all.findIndex(candidate => modelIdentity(candidate.name, catalogModelBrand(candidate)) === modelIdentity(model.name, catalogModelBrand(model))) === index);
}

function getCatalogSellModels(){
  return activeCatalogModels(uniqueModels(readSellModels()));
}

function getCatalogBuyModelsForSearch(){
  const buyModels = activeCatalogModels(readBuyModels()).map(model => ({...model, custom:false}));
  const customProducts = readProducts().map((product, index) => ({
    ...product,
    customIndex: index,
    custom: true,
    image: product.frontImage || product.photos?.[0] || '',
    spec: product.details || `${product.brand} · Added phone`,
    price: product.price,
    grade: product.grade || 'Superb',
    warranty: product.warranty || '30-day'
  })).filter(product => product.deleted !== true);
  return [...buyModels, ...customProducts].filter((model, index, all) => all.findIndex(candidate => modelIdentity(candidate.name, catalogModelBrand(candidate)) === modelIdentity(model.name, catalogModelBrand(model))) === index);
}

function getCatalogSellModelsForSearch(){
  return activeCatalogModels(uniqueModels(readSellModels()));
}

function renderCatalogSearchResults(typeName, query, scope, view, results){
  const models = typeName === 'buy' ? getCatalogBuyModelsForSearch() : getCatalogSellModelsForSearch();
  const q = String(query || '').trim().toLowerCase();
  if(!q){
    results.innerHTML = '';
    results.classList.remove('open');
    return;
  }
  const filtered = models.filter(model => {
    const brand = catalogBrandLabel(model).toLowerCase();
    if(scope === 'brand' && view && view !== '__all__' && brand !== String(view).toLowerCase()) return false;
    const name = String(model.name || '').toLowerCase();
    const spec = String(model.spec || '').toLowerCase();
    return `${brand} ${name} ${spec}`.includes(q);
  }).slice(0, 12);
  if(!filtered.length){
    results.innerHTML = '<div class="admin-catalog-search-result">No matching model</div>';
  } else {
    results.innerHTML = filtered.map(model => {
      const brand = catalogBrandLabel(model);
      const brandKey = brand.toLowerCase();
      const isCustom = Boolean(model.custom);
      const modelIdentity = isCustom ? String(model.customIndex) : String(model.id || model.name);
      return `<div class="admin-catalog-search-result" data-catalog-search-result="true" data-catalog-brand="${brandKey}" data-catalog-type="${typeName}" data-catalog-custom="${isCustom}" data-catalog-id="${modelIdentity}"><span class="admin-catalog-search-brand">${brand}</span><span class="admin-catalog-search-model">${model.name}</span></div>`;
    }).join('');
  }
  results.classList.add('open');
}

function renderCatalogBrandPicker(list, models, type, title){
  const brands = [...new Map(models.map(model => {
    const label = catalogBrandLabel(model);
    return [label.toLowerCase(), label];
  })).entries()].sort((first, second) => first[1].localeCompare(second[1]));
  list.innerHTML = brands.length ? `
    <div class="admin-catalog-browser">
      <div class="admin-catalog-browser-head"><strong>Select ${title} brand</strong><span>${models.length} models</span></div>
      <div class="admin-catalog-search-wrap" data-catalog-search-wrap="${type}" data-catalog-search-scope="brands">
        <input class="admin-catalog-searchbox" type="search" autocomplete="off" placeholder="Search ${title} brand or model" data-catalog-search="${type}" data-catalog-scope="brands" data-catalog-view="__all__">
        <div class="admin-catalog-search-results" data-catalog-search-results="${type}"></div>
      </div>
      <div class="admin-brand-grid">${brands.map(([key, label]) => {
        const count = models.filter(model => catalogBrandLabel(model).toLowerCase() === key).length;
        return `<button class="admin-brand-card" type="button" data-catalog-brand="${key}" data-catalog-type="${type}"><strong>${label}</strong><span>${count} ${count === 1 ? 'model' : 'models'}</span></button>`;
      }).join('')}</div>
    </div>` : `<p class="admin-empty">No phones in ${type} catalog yet.</p>`;
}

function renderCatalogModels(list, models, type, view){
  const compareModelNames = (firstName, secondName) => {
    const first = String(firstName || ''), second = String(secondName || '');
    const firstNumber = first.match(/\d+/), secondNumber = second.match(/\d+/);
    if(firstNumber && secondNumber && Number(firstNumber[0]) !== Number(secondNumber[0])) return Number(firstNumber[0]) - Number(secondNumber[0]);
    if(firstNumber && !secondNumber) return -1;
    if(!firstNumber && secondNumber) return 1;
    return first.localeCompare(second, undefined, {numeric:true, sensitivity:'base'});
  };
  const filtered = (view === '__all__' ? models : models.filter(model => catalogBrandLabel(model).toLowerCase() === view))
    .sort((first, second) => compareModelNames(first.name, second.name));
  const rows = filtered.map(model => type === 'sell' ? `
    <article class="admin-item" data-sell-type="canonical" data-sell-ref="${model.id}" style="cursor:pointer;">
      ${model.image ? `<img src="${model.image}" alt="${model.name}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;">` : '<div class="admin-thumb">PHONE</div>'}
      <div><h4>${model.name}${model.hidden || model.deleted ? ' (Hidden)' : ''}</h4><p>${catalogVariantSummary(model)}</p></div>
      <button class="btn btn-ghost" type="button" data-sell-edit>Edit</button>
      <button class="btn btn-ghost" type="button" data-toggle-sell-canonical="${model.id}">${model.hidden || model.deleted ? 'Restore' : 'Hide'}</button><button class="btn btn-ghost" type="button" data-delete-sell-canonical="${model.id}">Delete</button>
    </article>` : `
    <article class="admin-item" data-buy-type="${model.custom ? 'custom' : 'buy'}" data-buy-ref="${model.custom ? model.customIndex : model.id}" style="cursor:pointer;">
      ${model.image ? `<img src="${model.image}" alt="${model.name}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;">` : '<div class="admin-thumb">PHONE</div>'}
      <div><h4>${model.name}${(model.custom && model.visible === false) || (!model.custom && (model.hidden || model.deleted)) ? ' (Hidden)' : ''}</h4><p>${catalogVariantSummary(model)}${model.grade ? ` · ${model.grade}` : ''}${model.warranty ? ` · ${model.warranty} warranty` : ''}</p></div>
      <button class="btn btn-ghost" type="button" data-buy-edit>Edit</button>
      ${model.custom ? `<button class="btn btn-ghost" type="button" data-toggle-product="${model.customIndex}">${model.visible ? 'Hide' : 'Show'}</button><button class="btn btn-ghost" type="button" data-delete-product="${model.customIndex}">Delete</button>` : `<button class="btn btn-ghost" type="button" data-toggle-buy-canonical="${model.id}">${model.hidden || model.deleted ? 'Restore' : 'Hide'}</button><button class="btn btn-ghost" type="button" data-delete-buy-canonical="${model.id}">Delete</button>`}
    </article>`).join('');
  const heading = view === '__all__' ? `All ${type} models` : (filtered.length ? catalogBrandLabel(filtered[0]) : view);
  const selectedBrand = String(view || '').trim().toLowerCase();
  const searchScope = view === '__all__' ? 'brands' : 'brand';
  list.innerHTML = `<div class="admin-catalog-browser-head"><button class="btn btn-ghost" type="button" data-catalog-back="${type}">Back to brands</button><strong>${heading}</strong><span>${filtered.length} models</span></div>
    <div class="admin-catalog-search-wrap" data-catalog-search-wrap="${type}" data-catalog-search-scope="${searchScope}">
      <input class="admin-catalog-searchbox" type="search" autocomplete="off" placeholder="Search ${heading} model" data-catalog-search="${type}" data-catalog-scope="${searchScope}" data-catalog-view="${selectedBrand || '__all__'}">
      <div class="admin-catalog-search-results" data-catalog-search-results="${type}"></div>
    </div>
    ${rows || '<p class="admin-empty">No models in this brand.</p>'}`;
}

function renderDeletedCatalogModels(list, models, type){
  const rows = models.map(model => {
    const ref = model.custom ? `${type}:custom:${model.customIndex}` : `${type}:${model.id}`;
    return `<article class="admin-item" data-deleted-catalog-type="${type}">
      ${model.image ? `<img src="${model.image}" alt="${model.name}" style="width:56px;height:56px;object-fit:cover;border-radius:8px;">` : '<div class="admin-thumb">PHONE</div>'}
      <div><h4>${model.name}</h4><p>${catalogBrandLabel(model)} · ${catalogVariantSummary(model)}</p></div>
      <button class="btn btn-ghost" type="button" data-restore-catalog="${ref}">Restore</button>
    </article>`;
  }).join('');
  list.innerHTML = rows || '<p class="admin-empty">No deleted models.</p>';
}

// Show all sell models through a brand-first browser.
function renderAdminSellModels(){
  const list = document.getElementById('adminSellModels');
  if(!list) return;
  if(!adminCatalogViews.sellOpen){
    list.innerHTML = '';
    return;
  }
  const models = uniqueModels(readSellModels());
  if(!models.length){
    list.innerHTML = '<p class="admin-empty">No phones in sell catalog yet. Use "Add sell phone" above.</p>';
    return;
  }
  if(adminCatalogViews.sell && adminCatalogViews.sell !== '__all__') {
    renderCatalogModels(list, models, 'sell', adminCatalogViews.sell);
  } else {
    renderCatalogBrandPicker(list, models, 'sell', 'sell phone');
  }
}

// Buy phone catalog: merges the fixed buy-model list with any custom phones
// added through the top "Add phone" form, and renders it as a clickable list
// (same pattern as the sell catalog) so tapping a row loads it into the form
// above for editing. No more "View Buy page" redirect — everything happens here.
function renderAdminBuyModels(){
  const list = document.getElementById('adminBuyModels');
  if(!list) return;
  if(!adminCatalogViews.buyOpen){
    list.innerHTML = '';
    return;
  }
  const buyModels = readBuyModels().map(model => ({...model, custom:false}));
  const customProducts = readProducts().map((product, index) => ({
    ...product,
    customIndex: index,
    custom: true,
    image: product.frontImage || product.photos?.[0] || '',
    spec: product.details || `${product.brand} · Added phone`,
    price: product.price,
    grade: product.grade || 'Superb',
    warranty: product.warranty || '30-day'
  })).filter(product => product.deleted !== true);
  const models = [...buyModels, ...customProducts].filter((model, index, all) => all.findIndex(candidate => modelIdentity(candidate.name, catalogModelBrand(candidate)) === modelIdentity(model.name, catalogModelBrand(model))) === index);
  if(!models.length){
    list.innerHTML = '<p class="admin-empty">No phones in buy catalog yet. Use "Add phone" above.</p>';
    return;
  }
  if(adminCatalogViews.buy && adminCatalogViews.buy !== '__all__') {
    renderCatalogModels(list, models, 'buy', adminCatalogViews.buy);
  } else {
    renderCatalogBrandPicker(list, models, 'buy', 'buy phone');
  }
}

function renderAdminBuyDeletedModels(){
  const list = document.getElementById('adminBuyDeletedModels');
  if(!list) return;
  const canonical = deletedCatalogModels(readBuyModels()).map(model => ({...model, custom:false}));
  const custom = readProducts().map((product, index) => ({
    ...product,
    customIndex: index,
    custom: true,
    image: product.frontImage || product.photos?.[0] || '',
    spec: product.details || `${product.brand} · Added phone`
  })).filter(product => product.deleted === true);
  renderDeletedCatalogModels(list, [...canonical, ...custom], 'buy');
}

function renderAdminSellDeletedModels(){
  const list = document.getElementById('adminSellDeletedModels');
  if(!list) return;
  renderDeletedCatalogModels(list, deletedCatalogModels(uniqueModels(readSellModels())), 'sell');
}

function readPhoneCatalog(){
  if (window.swapioData && typeof window.swapioData.readPhoneCatalog === 'function') {
    return window.swapioData.readPhoneCatalog();
  }
  return JSON.parse(localStorage.getItem(catalogKey) || '[]');
}
function savePhoneCatalog(phones){
  if (window.swapioData && typeof window.swapioData.savePhoneCatalog === 'function') {
    return window.swapioData.savePhoneCatalog(phones);
  }
  localStorage.setItem(catalogKey, JSON.stringify(phones));
}

async function loadAllDataFromCloud() {
  const cloudProducts = await loadProductsFromCloud();
  const cloudInventory = await loadInventoryFromCloud();
  const cloudReturns = await loadReturnsFromCloud();
  const cloudBuyCatalog = await window.swapioData?.loadBuyCatalogFromCloud?.();
  const cloudSellCatalog = await window.swapioData?.loadSellCatalogFromCloud?.();
  const cloudRepairCatalog = await window.swapioData?.loadRepairCatalogFromCloud?.();
  const cloudRecycleCatalog = await window.swapioData?.loadRecycleCatalogFromCloud?.();
  
  if (cloudProducts !== null) {
    localStorage.setItem(productStoreKey, JSON.stringify(cloudProducts));
  }
  if (cloudInventory !== null) {
    localStorage.setItem(inventoryKey, JSON.stringify(cloudInventory));
  }
  if (cloudReturns !== null) {
    localStorage.setItem(returnsKey, JSON.stringify(cloudReturns));
  }
  if (cloudBuyCatalog !== null && cloudBuyCatalog !== undefined) {
    localStorage.setItem('swapioBuyCatalog', JSON.stringify(cloudBuyCatalog));
    localStorage.setItem('swapioBuyModels', JSON.stringify(Object.fromEntries(cloudBuyCatalog.map(model => [model.id, model]))));
  }
  if (cloudSellCatalog !== null && cloudSellCatalog !== undefined) {
    localStorage.setItem(sellCatalogKey, JSON.stringify(cloudSellCatalog));
  }
  if (cloudRepairCatalog !== null && cloudRepairCatalog !== undefined) {
    localStorage.setItem(repairCatalogKey, JSON.stringify(cloudRepairCatalog));
    renderRepairCatalog();
  }
  if (cloudRecycleCatalog !== null && cloudRecycleCatalog !== undefined) {
    localStorage.setItem('swapioRecycleCatalog', JSON.stringify(cloudRecycleCatalog));
  }

  if (window.swapioData?.readCatalog && window.swapioData?.saveCatalog) {
    await Promise.all([
      window.swapioData.saveCatalog('buy', readBuyModels()),
      window.swapioData.saveCatalog('sell', readSellModels()),
      window.swapioData.saveCatalog('repair', [...readRepairCatalog().filter(item => !isRepairServiceRecord(item)), ...readRepairServices()]),
      window.swapioData.saveCatalog('recycle', readRecycleCatalog())
    ]);
  }
}

function setupAdmin(){
  // Force clear any old session data from demo password era
  sessionStorage.removeItem('swapioAdminLoggedIn');
  sessionStorage.removeItem('swapioAdminEmail');
  
  const login = document.getElementById('adminLogin');
  const dashboard = document.getElementById('adminDashboard');
  const loginForm = document.getElementById('adminLoginForm');
  const emailInput = document.getElementById('adminEmail');
  const passwordInput = document.getElementById('adminPassword');
  const auth = initializeFirebaseAuth();
  setupRepairCatalogManagement();
  setupRecycleCatalogManagement();

  const showDashboardFallback = async () => {
    sessionStorage.setItem('swapioAdminLoggedIn', 'true');
    login.hidden = true;
    dashboard.hidden = false;
    await loadAllDataFromCloud();
    renderAdminProducts();
    renderAdminBuyModels();
    renderAdminSellModels();
    renderAdminBuyDeletedModels();
    renderAdminSellDeletedModels();
    renderAdminSubmissions();
    renderInventory();
    renderReturns();
    renderFinanceDashboard();
  };

  if(auth){
    auth.onAuthStateChanged(async user => {
      if(!user){
        if(sessionStorage.getItem('swapioAdminLoggedIn') === 'true') sessionStorage.removeItem('swapioAdminLoggedIn');
        login.hidden = false;
        dashboard.hidden = true;
        return;
      }

      const token = await user.getIdTokenResult(true);
      const isAdmin = token.claims.admin === true || user.email?.toLowerCase() === ADMIN_EMAIL;

      if(!isAdmin){
        await auth.signOut();
        showAdminMessage('This account is not allowed to access the admin dashboard.');
        login.hidden = false;
        dashboard.hidden = true;
        return;
      }

      sessionStorage.setItem('swapioAdminLoggedIn', 'true');
      login.hidden = true; dashboard.hidden = false;
      
      // Load cloud data from Firestore
      await loadAllDataFromCloud();
      
      renderAdminProducts(); renderAdminBuyModels(); renderAdminSellModels(); renderAdminBuyDeletedModels(); renderAdminSellDeletedModels(); renderAdminSubmissions();
    });
  } else {
    login.hidden = false;
    dashboard.hidden = true;
    showAdminMessage('Firebase Auth is not configured. Configure Firebase before opening the admin dashboard.');
  }


  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    showAdminMessage('');

    if(!email || !password){
      showAdminMessage('Please enter the admin email and password.');
      return;
    }

    if(!auth){
      showAdminMessage('Firebase Auth is not configured. Please set up Firebase for admin login.');
      return;
    }

    try {
      const user = await signInAdminWithFirebase(email, password);
      sessionStorage.setItem('swapioAdminLoggedIn', 'true');
      sessionStorage.setItem('swapioAdminEmail', user.email || email);
      
      // Load cloud data from Firestore
      await loadAllDataFromCloud();
      
      login.hidden = true; dashboard.hidden = false; renderAdminProducts(); renderAdminBuyModels(); renderAdminSellModels(); renderAdminBuyDeletedModels(); renderAdminSellDeletedModels(); renderAdminSubmissions();
    } catch (error) {
      showAdminMessage(error.message || 'Admin login failed.');
    }
  });

  document.getElementById('adminLogout').addEventListener('click', async () => {
    if(auth){
      await auth.signOut();
    }
    sessionStorage.removeItem('swapioAdminLoggedIn');
    sessionStorage.removeItem('swapioAdminEmail');
    location.reload();
  });
  const productForm = document.getElementById('adminProductForm');
  const productFormTitle = document.getElementById('productFormTitle');
  const cancelEdit = document.getElementById('cancelEdit');
  const brandSelect = productForm.elements.brand;
  const otherBrandInput = document.getElementById('otherBrandName');

  // Show/hide "Other Brand" input based on brand selection
  function updateBrandInputVisibility(){
    otherBrandInput.style.display = brandSelect.value === 'OTHER' ? 'block' : 'none';
    if(brandSelect.value === 'OTHER'){
      otherBrandInput.required = true;
    } else {
      otherBrandInput.required = false;
      otherBrandInput.value = '';
    }
  }
  brandSelect.addEventListener('change', updateBrandInputVisibility);

  // Normalizes any stored brand value (case-insensitive, or a spec string like
  // "128GB · Apple") into the correct <option> in the brand dropdown, falling
  // back to "Other Brand" with the custom name filled in when there's no match.
  function setBrandSelectValue(brandRaw){
    const raw = String(brandRaw || '').trim();
    if(!raw){ brandSelect.value = ''; otherBrandInput.value = ''; updateBrandInputVisibility(); return; }
    const knownOptions = Array.from(brandSelect.options).map(opt => opt.value).filter(v => v && v !== 'OTHER');
    const match = knownOptions.find(opt => opt.toLowerCase() === raw.toLowerCase());
    if(match){ brandSelect.value = match; otherBrandInput.value = ''; }
    else { brandSelect.value = 'OTHER'; otherBrandInput.value = raw; }
    updateBrandInputVisibility();
  }

  // Pulls the brand out of a "storage · brand" spec string (used by preset
  // buy/sell models which don't store brand as its own field).
  function brandFromSpec(spec){
    const parts = String(spec || '').split('·').map(s => s.trim());
    return parts.length > 1 ? parts[parts.length - 1] : '';
  }

  function resetProductForm(){
    productForm.reset();
    productForm.querySelectorAll('.storage-price').forEach(input => { input.disabled = true; input.value = ''; });
    productForm.elements.editIndex.value = '';
    productFormTitle.textContent = 'Add phone';
    productForm.querySelector('button[type="submit"]').textContent = 'Add phone';
    cancelEdit.hidden = true;
    updateBrandInputVisibility();
  }

  productForm.querySelectorAll('input[name="storageVariant"]').forEach(checkbox => checkbox.addEventListener('change', () => {
    const priceInput = productForm.querySelector(`[data-storage-price="${checkbox.value}"]`);
    priceInput.disabled = !checkbox.checked;
    if(!checkbox.checked) priceInput.value = '';
  }));

  function formatMemoryValue(value){
    const clean = String(value || '').trim();
    return clean && /^\d+(?:\.\d+)?$/.test(clean) ? `${clean} GB` : clean;
  }

  function splitStorageVariant(variant){
    const ram = String(variant?.ram || '').trim();
    const memory = String(variant?.memory || '').trim();
    if(ram || memory) return {ram, memory};
    const parts = String(variant?.storage || '').split('/').map(value => value.trim());
    return parts.length > 1 ? {ram: parts[0], memory: parts.slice(1).join('/')} : {ram: '', memory: parts[0]};
  }

  function storageVariantKey(variant){
    const split = splitStorageVariant(variant);
    const clean = value => String(value || '').replace(/\s*GB\b/gi, '').trim();
    return `${clean(split.ram)}/${clean(split.memory)}`;
  }

  function getModelStorageVariants(model){
    if(Array.isArray(model.storageVariants) && model.storageVariants.length) return model.storageVariants;
    if(Array.isArray(model.storageOptions) && model.storageOptions.length){
      return model.storageOptions.map(storage => ({storage: String(storage).trim(), price: model.price || ''}));
    }
    const legacy = String(model.details || model.spec || '').split('·')[0].trim();
    const matches = legacy.match(/\d+\s*GB/gi) || [];
    return matches.map(storage => ({storage: storage.replace(/\s+/g, ' '), price: model.price || ''}));
  }

  function ensureCustomStorageRows(count){
    const list = productForm.querySelector('.storage-variant-list');
    const current = list.querySelectorAll('input[data-custom-storage="true"]').length;
    const requested = Math.min(Number(count) || 0, 6);
    for(let index = current + 1; index <= requested; index++){
      const key = `custom-${index}`;
      list.insertAdjacentHTML('beforeend', `<label class="storage-variant-row custom-storage-row"><input type="checkbox" name="storageVariant" value="${key}" data-custom-storage="true"><input class="storage-variant-name" data-storage-name="${key}" type="text" placeholder="e.g. 128 GB"><span class="storage-price-label">Custom variant price (₹)</span><input class="storage-price" data-storage-price="${key}" aria-label="Custom variant price" type="number" min="0" placeholder="Enter price" disabled></label>`);
      const checkbox = list.querySelector(`input[value="${key}"]`);
      checkbox.addEventListener('change', () => {
        const priceInput = list.querySelector(`[data-storage-price="${key}"]`);
        priceInput.disabled = !checkbox.checked;
        if(!checkbox.checked) priceInput.value = '';
      });
    }
  }

  function fillStorageVariants(model){
    const variants = getModelStorageVariants(model);
    const fixedValues = new Set(['2/32', '4/64', '6/128', '6/256', '8/256', '8/512']);
    const customVariants = variants.filter(item => !fixedValues.has(storageVariantKey(item)));
    ensureCustomStorageRows(customVariants.length);
    let customIndex = 0;
    productForm.querySelectorAll('input[name="storageVariant"]').forEach(checkbox => {
      const customName = checkbox.dataset.customStorage === 'true' ? productForm.querySelector(`[data-storage-name="${checkbox.value}"]`) : null;
      const ramInput = productForm.querySelector(`[data-storage-ram="${checkbox.value}"]`);
      const memoryInput = productForm.querySelector(`[data-storage-memory="${checkbox.value}"]`);
      const stored = checkbox.dataset.customStorage === 'true'
        ? customVariants[customIndex++]
        : variants.find(item => storageVariantKey(item) === checkbox.value);
      checkbox.checked = Boolean(stored);
      const priceInput = productForm.querySelector(`[data-storage-price="${checkbox.value}"]`);
      priceInput.disabled = !stored;
      priceInput.value = stored ? stored.price : '';
      if(customName) customName.value = stored ? stored.storage : '';
      if(ramInput || memoryInput){
        const split = splitStorageVariant(stored || {storage: ''});
        if(ramInput) ramInput.value = split.ram;
        if(memoryInput) memoryInput.value = split.memory;
      }
    });
  }

  function openBuyModelIntoForm(model){
    if(model.custom){
      productForm.elements.name.value = model.name;
      productForm.elements.grade.value = model.grade || '';
      productForm.elements.warranty.value = model.warranty || '';
      fillStorageVariants(model);
      productForm.elements.editIndex.value = `custom:${model.customIndex}`;
      setBrandSelectValue(model.brand);
      productForm.elements.frontPhoto.value = '';
      productForm.elements.backPhoto.value = '';
      productFormTitle.textContent = 'Edit phone';
      productForm.querySelector('button[type="submit"]').textContent = 'Update phone';
      cancelEdit.hidden = false;
      productForm.scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
    productForm.elements.name.value = model.name;
    setBrandSelectValue(model.brand || brandFromSpec(model.spec));
    fillStorageVariants(model);
    productForm.elements.grade.value = model.grade || '';
    productForm.elements.warranty.value = model.warranty || '';
    productForm.elements.editIndex.value = `buy:${model.id}`;
    productForm.elements.frontPhoto.value = '';
    productForm.elements.backPhoto.value = '';
    productFormTitle.textContent = 'Edit buy phone';
    productForm.querySelector('button[type="submit"]').textContent = 'Update buy phone';
    cancelEdit.hidden = false;
    productForm.scrollIntoView({behavior:'smooth', block:'center'});
  }

  function openSellModelIntoForm(model){
    productForm.elements.name.value = model.name;
    setBrandSelectValue(model.brand || brandFromSpec(model.spec));
    productForm.elements.grade.value = model.grade || '';
    productForm.elements.warranty.value = model.warranty || '';
    fillStorageVariants(model);
    productForm.elements.frontPhoto.value = '';
    productForm.elements.backPhoto.value = '';
    productForm.elements.editIndex.value = `sell:${model.id}`;
    productFormTitle.textContent = 'Edit sell phone';
    productForm.querySelector('button[type="submit"]').textContent = 'Update sell phone';
    cancelEdit.hidden = false;
    productForm.scrollIntoView({behavior:'smooth', block:'center'});
  }

  cancelEdit.addEventListener('click', resetProductForm);

  productForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    data.updatedAt = Date.now();
    
    // Handle "Other Brand" custom name
    if(data.brand === 'OTHER'){
      data.brand = data.otherBrandName || 'Other';
    }
    data.brand = normalizeBrandLabel(data.brand || '');
    data.name = stripBrandPrefixFromName(data.name, data.brand);
    delete data.otherBrandName;
    const storageVariants = Array.from(productForm.querySelectorAll('input[name="storageVariant"]:checked')).map(checkbox => {
      const priceInput = productForm.querySelector(`[data-storage-price="${checkbox.value}"]`);
      const nameInput = checkbox.dataset.customStorage === 'true' ? productForm.querySelector(`[data-storage-name="${checkbox.value}"]`) : null;
      const ramInput = productForm.querySelector(`[data-storage-ram="${checkbox.value}"]`);
      const memoryInput = productForm.querySelector(`[data-storage-memory="${checkbox.value}"]`);
      const ram = ramInput ? formatMemoryValue(ramInput.value) : '';
      const memory = memoryInput ? formatMemoryValue(memoryInput.value) : '';
      const storageFromValue = String(checkbox.value || '').trim();
      let storage = nameInput ? nameInput.value.trim() : '';
      if(!storage) {
        const split = splitStorageVariant({ storage: storageFromValue, ram, memory });
        storage = [split.ram, split.memory].filter(Boolean).join(' / ');
      }
      if(!storage) {
        storage = storageFromValue;
      }
      return {storage, ram, memory, price: priceInput.value};
    });
    if(!storageVariants.length || storageVariants.some(item => !item.storage || item.price === '')){
      window.alert('Select at least one variant, add its memory (or custom name), and enter its price.');
      return;
    }
    data.storageVariants = storageVariants;
    data.details = storageVariants.map(item => item.storage).join(', ');
    data.price = storageVariants[0].price;
    delete data.storageVariant;
    
    const readImage = file => file ? new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => {
        const image = new Image();
        image.onload = () => {
          const canvas = document.createElement('canvas');
          const targetWidth = 1200;
          const targetHeight = 900;
          const targetRatio = targetWidth / targetHeight;
          const imageRatio = image.width / image.height;
          const context = canvas.getContext('2d');
          canvas.width = targetWidth;
          canvas.height = targetHeight;
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, targetWidth, targetHeight);

          let sx = 0;
          let sy = 0;
          let sw = image.width;
          let sh = image.height;
          if (imageRatio > targetRatio) {
            sw = image.height * targetRatio;
            sx = (image.width - sw) / 2;
          } else {
            sh = image.width / targetRatio;
            sy = (image.height - sh) / 2;
          }

          context.drawImage(image, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        image.src = reader.result;
      };
      reader.readAsDataURL(file);
    }) : Promise.resolve('');

    const frontFile = form.elements.frontPhoto.files[0];
    const backFile = form.elements.backPhoto.files[0];
    const frontImage = await readImage(frontFile);
    const backImage = await readImage(backFile);
    const products = readProducts();
    if(editIndex.startsWith('custom:')){
      const productIndex = Number(editIndex.slice(7));
      const product = products[productIndex];
      if(products.some((existing, index) => index !== productIndex && hasDuplicateModel(products, {...data, id: existing.id}, existing.id))){
        window.alert('This model already exists in the Buy catalog.');
        return;
      }
      data.id = product.id || `product-${Date.now()}`;
      data.frontImage = frontImage || product.frontImage || product.photos?.[0] || '';
      data.backImage = backImage || product.backImage || '';
      data.visible = product.visible;
      products[productIndex] = data;
      if(!await persistProducts(products)) return;
    } else if(editIndex.startsWith('buy:')){
      const buyModels = readBuyModels();
      const buyId = editIndex.slice(4);
      const buyModel = buyModels.find(model => model.id === buyId);
      if(!buyModel){ window.alert('This catalog record changed in another browser. The latest catalog has been loaded; please open the model again.'); renderAdminBuyModels(); return; }
      if(hasDuplicateModel(buyModels, data, buyId)){
        window.alert('This model already exists in the Buy catalog.');
        return;
      }
      buyModel.name = data.name;
      buyModel.brand = data.brand;
      buyModel.spec = data.details || data.brand;
      buyModel.storageVariants = storageVariants;
      buyModel.price = data.price;
      buyModel.oldPrice = data.oldPrice;
      buyModel.grade = data.grade;
      buyModel.warranty = data.warranty;
      buyModel.updatedAt = data.updatedAt;
      buyModel.image = frontImage || buyModel.image || '';
      buyModel.backImage = backImage || buyModel.backImage || '';
      saveBuyModels(buyModels);
        } else if(editIndex.startsWith('sell:')){
      const sellModels = readSellModels();
      const sellId = editIndex.slice(5);
      const sellModel = sellModels.find(model => model.id === sellId);
      if(!sellModel){ window.alert('This catalog record changed in another browser. The latest catalog has been loaded; please open the model again.'); renderAdminSellModels(); return; }
      if(hasDuplicateModel(sellModels, data, sellId)){
        window.alert('This model already exists in the Sell catalog.');
        return;
      }
      sellModel.name = data.name;
      sellModel.brand = data.brand;
      sellModel.spec = data.details || data.brand;
      sellModel.storageVariants = storageVariants;
      sellModel.price = data.price;
      sellModel.image = frontImage || sellModel.image || '';
      sellModel.backImage = backImage || sellModel.backImage || '';
      sellModel.updatedAt = data.updatedAt;
      saveSellModels(sellModels);
    } else if(editIndex.startsWith('sellcat:')){
      const catalog = readSellCatalog();
      const raw = editIndex.slice(8);
      const entry = {
        id: `sell-${Date.now()}`,
        name: data.name,
        brand: (data.brand || '').toLowerCase(),
        spec: data.details || '',
        storageVariants,
        grade: data.grade || '',
        warranty: data.warranty || '',
        price: data.price,
        updatedAt: data.updatedAt,
        image: frontImage || '',
        hidden: false
      };
      if(raw === 'new'){
        const existingModels = readSellModels();
        const existingIndex = existingModels.findIndex(model => modelIdentity(model.name, model.brand) === modelIdentity(entry.name, entry.brand));
        if(existingIndex >= 0){
          const existing = existingModels[existingIndex];
          existingModels[existingIndex] = {...existing, ...entry, id: existing.id, image: frontImage || existing.image || '', hidden: existing.hidden === true ? existing.hidden : false};
          saveSellModels(existingModels);
          resetProductForm(); renderAdminSellModels();
          return;
        }
        catalog.unshift(entry);
      } else {
        const idx = Number(raw);
        if(hasDuplicateModel([...readSellModels(), ...catalog], entry, catalog[idx].id)){
          window.alert('This model already exists in the Sell catalog.');
          return;
        }
        entry.id = catalog[idx].id;
        entry.image = frontImage || catalog[idx].image || '';
        entry.hidden = catalog[idx].hidden;
        catalog[idx] = entry;
      }
      saveSellCatalog(catalog);
      resetProductForm(); renderAdminSellModels();
      return;
    } else if(editIndex !== ''){
      const oldProduct = products[Number(editIndex)];
      data.frontImage = frontImage || oldProduct.frontImage || oldProduct.photos?.[0] || '';
      data.backImage = backImage || oldProduct.backImage || '';
      data.visible = oldProduct.visible;
      products[Number(editIndex)] = data;
    } else {
      if(hasDuplicateModel([...readBuyModels(), ...products], data)){
        window.alert('This model already exists in the Buy catalog.');
        return;
      }
      data.id = `product-${Date.now()}`;
      data.frontImage = frontImage;
      data.backImage = backImage;
      data.visible = true;
      products.unshift(data);
    }
    if(!await persistProducts(products)) return;
    resetProductForm(); renderAdminProducts(); renderAdminBuyModels(); renderAdminSellModels(); renderAdminBuyDeletedModels(); renderAdminSellDeletedModels();
  });
  document.getElementById('addBuyPhoneBtn').addEventListener('click', () => {
    resetProductForm();
    productFormTitle.textContent = 'Add phone';
    productForm.querySelector('button[type="submit"]').textContent = 'Add phone';
    cancelEdit.hidden = true;
    productForm.scrollIntoView({behavior:'smooth', block:'center'});
  });
  document.getElementById('adminBuyModels').addEventListener('click', event => {
    const toggle = event.target.closest('[data-toggle-product]');
    const remove = event.target.closest('[data-delete-product]');
    const canonicalToggle = event.target.closest('[data-toggle-buy-canonical]');
    const canonicalRemove = event.target.closest('[data-delete-buy-canonical]');
    const presetRemove = event.target.closest('[data-delete-buy-preset]');
    if(canonicalToggle || canonicalRemove){
      const id = (canonicalToggle || canonicalRemove).dataset.toggleBuyCanonical || (canonicalToggle || canonicalRemove).dataset.deleteBuyCanonical;
      const models = readBuyModels();
      const model = models.find(entry => entry.id === id);
      if(!model) return;
      if(canonicalToggle){ model.hidden = !(model.hidden || model.deleted); model.deleted = false; }
      if(canonicalRemove){
        if(!window.confirm(`Remove "${model.name}"?`)) return;
        model.hidden = true;
        model.deleted = true;
      }
      saveBuyModels(models);
      renderAdminBuyModels();
      renderAdminBuyDeletedModels();
      return;
    }
    if(presetRemove){
      const id = presetRemove.dataset.deleteBuyPreset;
      if(!window.confirm('Remove this Buy catalog model?')) return;
      const model = readBuyModels().find(entry => entry.id === id);
      const overrides = JSON.parse(localStorage.getItem('swapioBuyModels') || '{}');
      overrides[id] = {...(overrides[id] || {}), hidden:true};
      localStorage.setItem('swapioBuyModels', JSON.stringify(overrides));
      if (model) saveBuyModels([...readBuyModels(), {...model, hidden:true}]);
      renderAdminBuyModels();
      renderAdminBuyDeletedModels();
      return;
    }
    if(toggle || remove){
      const products = readProducts();
      if(toggle) products[Number(toggle.dataset.toggleProduct)].visible = !products[Number(toggle.dataset.toggleProduct)].visible;
      if(remove){
        const product = products[Number(remove.dataset.deleteProduct)];
        if(!window.confirm(`Remove "${product?.name || 'this phone'}"?`)) return;
        product.deleted = true;
        product.deletedAt = Date.now();
      }
      persistProducts(products);
      renderAdminBuyModels();
      renderAdminBuyDeletedModels();
      return;
    }
    const row = event.target.closest('[data-buy-type]');
    if(!row) return;
    const type = row.dataset.buyType;
    const ref = row.dataset.buyRef;
    if(type === 'custom'){
      const product = readProducts()[Number(ref)];
      if(!product) return;
      loadCatalogModelIntoForm('buy', product, `custom:${ref}`, 'Edit phone');
    } else {
      const model = readBuyModels().find(entry => entry.id === ref);
      if(!model) return;
      loadCatalogModelIntoForm('buy', model, `buy:${model.id}`, 'Edit buy phone');
    }
  });
        document.getElementById('adminSellModels').addEventListener('click', event => {
    const toggle = event.target.closest('[data-toggle-sell-canonical]');
    const remove = event.target.closest('[data-delete-sell-canonical]');
    if(toggle || remove){
      const id = (toggle || remove).dataset.toggleSellCanonical || (toggle || remove).dataset.deleteSellCanonical;
      const models = readSellModels();
      const model = models.find(entry => entry.id === id);
      if(!model) return;
      if(toggle){ model.hidden = !(model.hidden || model.deleted); model.deleted = false; }
      if(remove){
        if(!window.confirm(`Remove "${model.name}"?`)) return;
        model.hidden = true;
        model.deleted = true;
      }
      saveSellModels(models);
      renderAdminSellModels();
      renderAdminSellDeletedModels();
      return;
    }
    const row = event.target.closest('[data-sell-type]');
    if(!row) return;
    const model = readSellModels().find(entry => entry.id === row.dataset.sellRef);
    if(!model) return;
    loadCatalogModelIntoForm('sell', model, `sell:${model.id}`, 'Edit sell phone');
  });
  document.getElementById('adminBuyDeletedModels').addEventListener('click', event => {
    const restore = event.target.closest('[data-restore-catalog^="buy:"]');
    if(!restore) return;
    const ref = restore.dataset.restoreCatalog.slice(4);
    if(ref.startsWith('custom:')){
      const products = readProducts();
      const product = products[Number(ref.slice(7))];
      if(!product) return;
      product.deleted = false;
      delete product.deletedAt;
      product.visible = true;
      persistProducts(products);
    } else {
      restoreCatalogModel('buy', ref);
    }
    renderAdminBuyDeletedModels();
    renderAdminBuyModels();
  });
  document.getElementById('adminSellDeletedModels').addEventListener('click', event => {
    const restore = event.target.closest('[data-restore-catalog^="sell:"]');
    if(!restore) return;
    restoreCatalogModel('sell', restore.dataset.restoreCatalog.slice(5));
    renderAdminSellDeletedModels();
    renderAdminSellModels();
  });
    document.getElementById('addSellPhoneBtn').addEventListener('click', () => {
    resetProductForm();
    productForm.elements.editIndex.value = 'sellcat:new';
    productFormTitle.textContent = 'Add sell phone';
    productForm.querySelector('button[type="submit"]').textContent = 'Add sell phone';
    cancelEdit.hidden = false;
    productForm.scrollIntoView({behavior:'smooth', block:'center'});
  });
  document.getElementById('viewBuyListBtn').addEventListener('click', () => {
    const list = document.getElementById('adminBuyModels');
    if(adminCatalogViews.buyOpen && adminCatalogViews.buy === '__all__'){
      adminCatalogViews.buy = null;
      adminCatalogViews.buyOpen = false;
      list.innerHTML = '';
      return;
    }
    if(adminCatalogViews.buy && adminCatalogViews.buy !== '__all__'){
      adminCatalogViews.buy = '__all__';
      adminCatalogViews.buyOpen = true;
      renderAdminBuyModels();
      list.scrollIntoView({behavior:'smooth', block:'start'});
      return;
    }
    adminCatalogViews.buy = '__all__';
    adminCatalogViews.buyOpen = true;
    renderAdminBuyModels();
    list.scrollIntoView({behavior:'smooth', block:'start'});
  });
  document.getElementById('viewSellListBtn').addEventListener('click', () => {
    const list = document.getElementById('adminSellModels');
    if(adminCatalogViews.sellOpen && adminCatalogViews.sell === '__all__'){
      adminCatalogViews.sell = null;
      adminCatalogViews.sellOpen = false;
      list.innerHTML = '';
      return;
    }
    if(adminCatalogViews.sell && adminCatalogViews.sell !== '__all__'){
      adminCatalogViews.sell = '__all__';
      adminCatalogViews.sellOpen = true;
      renderAdminSellModels();
      list.scrollIntoView({behavior:'smooth', block:'start'});
      return;
    }
    adminCatalogViews.sell = '__all__';
    adminCatalogViews.sellOpen = true;
    renderAdminSellModels();
    list.scrollIntoView({behavior:'smooth', block:'start'});
  });
  document.getElementById('adminBuyModels').addEventListener('click', event => {
    const searchResult = event.target.closest('[data-catalog-search-result]');
    const brand = event.target.closest('[data-catalog-brand]');
    const back = event.target.closest('[data-catalog-back="buy"]');
    if(searchResult){
      const model = getCatalogBuyModelsForSearch().find(entry => String(entry.custom ? entry.customIndex : entry.id) === String(searchResult.dataset.catalogId) && Boolean(entry.custom) === (searchResult.dataset.catalogCustom === 'true'));
      if(model){
        openBuyModelIntoForm(model);
        return;
      }
      adminCatalogViews.buy = searchResult.dataset.catalogBrand;
      adminCatalogViews.buyOpen = true;
      renderAdminBuyModels();
      return;
    }
    if(brand){
      if(adminCatalogViews.buy === brand.dataset.catalogBrand){
        adminCatalogViews.buy = null;
        adminCatalogViews.buyOpen = false;
        document.getElementById('adminBuyModels').innerHTML = '';
      } else {
        adminCatalogViews.buy = brand.dataset.catalogBrand;
        adminCatalogViews.buyOpen = true;
        renderAdminBuyModels();
      }
      return;
    }
    if(back){ adminCatalogViews.buy = null; adminCatalogViews.buyOpen = true; renderAdminBuyModels(); }
  });
  document.getElementById('adminBuyModels').addEventListener('input', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(!results) return;
    renderCatalogSearchResults(input.dataset.catalogSearch, input.value, input.dataset.catalogScope, input.dataset.catalogView, results);
  });
  document.getElementById('adminBuyModels').addEventListener('focusin', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input || !input.value.trim()) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(results) results.classList.add('open');
  });
  document.getElementById('adminBuyModels').addEventListener('focusout', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(results) setTimeout(() => results.classList.remove('open'), 150);
  });
  document.getElementById('adminSellModels').addEventListener('click', event => {
    const searchResult = event.target.closest('[data-catalog-search-result]');
    const brand = event.target.closest('[data-catalog-brand]');
    const back = event.target.closest('[data-catalog-back="sell"]');
    if(searchResult){
      const model = getCatalogSellModelsForSearch().find(entry => String(entry.id) === String(searchResult.dataset.catalogId));
      if(model){
        openSellModelIntoForm(model);
        return;
      }
      adminCatalogViews.sell = searchResult.dataset.catalogBrand;
      adminCatalogViews.sellOpen = true;
      renderAdminSellModels();
      return;
    }
    if(brand){
      if(adminCatalogViews.sell === brand.dataset.catalogBrand){
        adminCatalogViews.sell = null;
        adminCatalogViews.sellOpen = false;
        document.getElementById('adminSellModels').innerHTML = '';
      } else {
        adminCatalogViews.sell = brand.dataset.catalogBrand;
        adminCatalogViews.sellOpen = true;
        renderAdminSellModels();
      }
      return;
    }
    if(back){ adminCatalogViews.sell = null; adminCatalogViews.sellOpen = true; renderAdminSellModels(); }
  });
  document.getElementById('adminSellModels').addEventListener('input', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(!results) return;
    renderCatalogSearchResults(input.dataset.catalogSearch, input.value, input.dataset.catalogScope, input.dataset.catalogView, results);
  });
  document.getElementById('adminSellModels').addEventListener('focusin', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input || !input.value.trim()) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(results) results.classList.add('open');
  });
  document.getElementById('adminSellModels').addEventListener('focusout', event => {
    const input = event.target.closest('[data-catalog-search]');
    if(!input) return;
    const wrap = input.closest('[data-catalog-search-wrap]');
    const results = wrap ? wrap.querySelector('[data-catalog-search-results]') : null;
    if(results) setTimeout(() => results.classList.remove('open'), 150);
  });
  document.getElementById('refreshSubmissions').addEventListener('click', renderAdminSubmissions);
  document.getElementById('adminSubmissions').addEventListener('click', event => {
    const row = event.target.closest('[data-request-id]');
    const panel = document.getElementById('requestDetailPanel');
    if (!row || !panel) return;
    const item = adminSubmissionsCache.find(entry => entry.id === row.dataset.requestId);
    if (!item) return;
    panel.innerHTML = `<div class="request-detail-head"><div><div class="eyebrow">${submissionType(item)} request</div><h3>${submissionRequestNumber(item)}</h3></div><button type="button" class="btn btn-ghost" data-close-request-detail>Close</button></div>${requestDetailMarkup(item)}`;
    panel.hidden = false;
    panel.scrollIntoView({behavior:'smooth', block:'center'});
  });
  document.getElementById('requestDetailPanel').addEventListener('click', event => { if (event.target.closest('[data-close-request-detail]')) event.currentTarget.hidden = true; });
  document.getElementById('requestStatusFilter').addEventListener('change', event => { adminRequestStatus = event.target.value; renderAdminSubmissions(); });
  document.getElementById('requestDateStrip').addEventListener('click', event => { const button = event.target.closest('[data-request-date]'); if (button) { adminRequestDate = button.dataset.requestDate; document.getElementById('requestDateInput').value = ''; renderAdminSubmissions(); } });
  document.getElementById('requestDateInput').addEventListener('change', event => { adminRequestDate = event.target.value || 'all'; renderAdminSubmissions(); });
  document.querySelectorAll('[data-request-type]').forEach(tab => tab.addEventListener('click', () => { adminRequestType = tab.dataset.requestType; renderAdminSubmissions(); }));
  
  document.querySelectorAll('[data-admin-tab]').forEach(tab => tab.addEventListener('click', () => { document.querySelectorAll('[data-admin-tab]').forEach(item => item.classList.remove('active')); tab.classList.add('active'); document.getElementById('adminCatalogTab').hidden = tab.dataset.adminTab !== 'catalog'; document.getElementById('adminRequestsTab').hidden = tab.dataset.adminTab !== 'requests'; document.getElementById('adminRepairTab').hidden = tab.dataset.adminTab !== 'repair'; document.getElementById('adminRecycleTab').hidden = tab.dataset.adminTab !== 'recycle'; document.getElementById('adminInventoryTab').hidden = tab.dataset.adminTab !== 'inventory'; document.getElementById('adminBillingTab').hidden = tab.dataset.adminTab !== 'billing'; document.getElementById('adminReturnsTab').hidden = tab.dataset.adminTab !== 'returns'; document.getElementById('adminFinanceTab').hidden = tab.dataset.adminTab !== 'finance'; if (tab.dataset.adminTab === 'finance') renderFinanceDashboard(); if (tab.dataset.adminTab === 'requests') renderAdminSubmissions(); }));
  const billingForm = document.getElementById('billingForm');
  const billingItemsList = document.getElementById('billingItemsList');
  const billingEditIndex = { value: '' };
  const billingDraftItems = [];
  function normalizeModelName(value){
    return String(value || '').trim().replace(/\s+/g, ' ');
  }
  function findAvailableBillingItem(model, imei, excludedIndexes = []){
    const normalizedModel = normalizeModelName(model);
    const normalizedImei = String(imei || '').trim().toLowerCase();
    const inventory = readInventory();
    return inventory.findIndex((entry, index) =>
      !excludedIndexes.includes(index) &&
      normalizeModelName(entry.model) === normalizedModel &&
      String(entry.status || 'in-stock').toLowerCase() === 'in-stock' &&
      (!normalizedImei || !entry.imei || String(entry.imei).trim().toLowerCase() === normalizedImei)
    );
  }
  function readDraftBillingItemFromForm(){
    const model = normalizeModelName(billingForm.model.value);
    const quantity = Number(billingForm.quantity.value || 1);
    const salePrice = Number(billingForm.salePrice.value || 0);
    const imei = String(billingForm.imei.value || '').trim();
    if (!model || !imei || quantity !== 1 || !Number.isFinite(salePrice) || salePrice <= 0) {
      return null;
    }
    const excludedIndexes = billingDraftItems.map(item => item.inventoryIndex).filter(Number.isInteger);
    const inventoryIndex = findAvailableBillingItem(model, imei, excludedIndexes);
    if (inventoryIndex < 0) return null;
    return {
      model,
      imei,
      qty: quantity,
      rate: salePrice,
      amount: salePrice * quantity,
      inventoryIndex,
      hsn: String(billingForm.hsn?.value || '85171300').trim()
    };
  }
  function renderBillingDraftItems(){
    if (!billingItemsList) return;
    if (!billingDraftItems.length) {
      billingItemsList.innerHTML = '<p class="admin-empty">No items added yet. Select a model and press “Add item”.</p>';
      return;
    }
    billingItemsList.innerHTML = `
      <table class="inventory-table">
        <thead><tr><th>Model</th><th>IMEI</th><th>Qty</th><th>Unit price</th><th>Total</th><th>Action</th></tr></thead>
        <tbody>
          ${billingDraftItems.map((item, index) => `
            <tr>
              <td>${item.model}</td>
              <td>${item.imei}</td>
              <td>${item.qty}</td>
              <td>${formatCurrency(item.rate)}</td>
              <td>${formatCurrency(item.amount)}</td>
              <td><button class="btn btn-ghost" type="button" data-remove-billing-item="${index}">Remove</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }
  function formatInvoiceNumberDisplay(value){
    const digits = String(value || '').replace(/^BILL[-\s]*/i, '').replace(/[^\d]/g, '');
    return digits ? String(Number(digits)).padStart(3, '0') : '001';
  }
  async function generateNextBillNumber(){
    if (window.swapioData && typeof window.swapioData.getNextBillNumber === 'function') {
      return window.swapioData.getNextBillNumber();
    }

    const bills = readBills();
    let highest = 0;
    bills.forEach(bill => {
      const raw = String(bill.billNumber || '').replace(/[^0-9]/g, '');
      const numeric = Number(raw || 0);
      if (numeric > highest) highest = numeric;
    });
    return `BILL-${String(highest + 1).padStart(4, '0')}`;
  }
  async function reserveNextBillNumber(){
    if (window.swapioData && typeof window.swapioData.reserveNextBillNumber === 'function') {
      return window.swapioData.reserveNextBillNumber();
    }
    return generateNextBillNumber();
  }
  function populateBillingModelOptions(){
    const inventory = readInventory();
    const modelNames = [...new Set(
      inventory
        .filter(item => item.model && String(item.status || 'in-stock').toLowerCase() === 'in-stock')
        .map(item => String(item.model).trim())
        .filter(Boolean)
    )].sort();
    const select = document.getElementById('billingModelInput');
    if (!select) return;
    const selectedModel = select.value;
    select.innerHTML = '<option value="">Select in-stock inventory phone</option>' + modelNames.map(model => `<option value="${model}">${model}</option>`).join('');
    if (modelNames.includes(selectedModel)) select.value = selectedModel;
    if (!modelNames.length) select.innerHTML = '<option value="">No phones currently in stock</option>';
    const billNumberField = document.getElementById('billingBillNumber');
    if (billNumberField && !billNumberField.value) {
      generateNextBillNumber().then(next => {
        if (billNumberField && !billNumberField.value) billNumberField.value = formatInvoiceNumberDisplay(next);
      });
    }
  }
  window.addEventListener('swapio:inventory-updated', populateBillingModelOptions);
  document.getElementById('billingModelInput').addEventListener('change', event => {
    const model = normalizeModelName(event.currentTarget.value);
    if (!model) return;
    const excludedIndexes = billingDraftItems.map(item => item.inventoryIndex).filter(Number.isInteger);
    const inventoryIndex = findAvailableBillingItem(model, '', excludedIndexes);
    const item = inventoryIndex >= 0 ? readInventory()[inventoryIndex] : null;
    billingForm.imei.value = item?.imei || '';
  });
  document.getElementById('addBillingItem').addEventListener('click', () => {
    const item = readDraftBillingItemFromForm();
    if (!item) {
      window.alert('Select an in-stock inventory phone, use its recorded IMEI, and enter quantity 1 and a valid sold price.');
      return;
    }
    billingDraftItems.push(item);
    renderBillingDraftItems();
    billingForm.model.value = '';
    billingForm.imei.value = '';
    billingForm.quantity.value = 1;
    billingForm.salePrice.value = '';
  });

  document.getElementById('clearBillingItems').addEventListener('click', () => {
    billingDraftItems.length = 0;
    renderBillingDraftItems();
  });

  document.getElementById('billingItemsList').addEventListener('click', event => {
    const removeBtn = event.target.closest('[data-remove-billing-item]');
    if (!removeBtn) return;
    const index = Number(removeBtn.dataset.removeBillingItem);
    if (Number.isFinite(index) && index >= 0 && index < billingDraftItems.length) {
      billingDraftItems.splice(index, 1);
      renderBillingDraftItems();
    }
  });

  const saveBillingDraft = async () => {
    const form = billingForm;
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.customerName || !data.saleDate || !data.paymentMethod) {
      window.alert('Please fill buyer name, sale date, and payment method before saving the bill.');
      return;
    }

    const draftItems = billingDraftItems.length ? [...billingDraftItems] : [readDraftBillingItemFromForm()].filter(Boolean);
    if (!draftItems.length) {
      window.alert('Please add at least one item to the bill before saving.');
      return;
    }

    const inventory = readInventory();
    const bills = readBills();
    const editedBill = billingEditIndex.value !== '' ? bills[Number(billingEditIndex.value)] : null;
    const editingBillNumber = editedBill?.billNumber || '';
    const resolvedInventoryIndexes = [];
    for (const item of draftItems) {
      if (Number(item.qty) !== 1) {
        window.alert('Each inventory phone is billed as one unit. Add each phone as a separate item.');
        return;
      }
      const normalizedImei = String(item.imei || '').trim().toLowerCase();
      const index = inventory.findIndex((entry, entryIndex) =>
        !resolvedInventoryIndexes.includes(entryIndex) &&
        normalizeModelName(entry.model) === normalizeModelName(item.model) &&
        (
          String(entry.status || 'in-stock').toLowerCase() === 'in-stock' ||
          (editingBillNumber && String(entry.status || '').toLowerCase() === 'sold' && entry.billNumber === editingBillNumber)
        ) &&
        (!entry.imei || String(entry.imei).trim().toLowerCase() === normalizedImei)
      );
      if (index < 0) {
        window.alert(`"${item.model}" with this IMEI is not available in inventory. Only in-stock inventory phones can be billed.`);
        return;
      }
      resolvedInventoryIndexes.push(index);
    }
    const nextNumber = await generateNextBillNumber();
    const normalized = {
      billNumber: billingEditIndex.value !== '' ? (bills[Number(billingEditIndex.value)]?.billNumber || nextNumber) : nextNumber,
      customerName: data.customerName,
      customerPhone: data.customerPhone || '',
      customerAddress: data.customerAddress || '',
      customerGSTIN: data.customerGSTIN || '',
      hsn: data.hsn || '85171300',
      deliveryNote: data.deliveryNote || '',
      destination: data.destination || '',
      paymentMethod: data.paymentMethod,
      saleDate: data.saleDate,
      notes: data.notes || '',
      taxInclusive: true,
      createdAt: new Date().toISOString(),
      items: draftItems.map(item => ({
        model: item.model,
        imei: item.imei,
        qty: item.qty,
        rate: item.rate,
        amount: item.amount,
        hsn: item.hsn || data.hsn || '85171300',
        description: item.model
      })),
      model: draftItems[0].model,
      imei: draftItems[0].imei,
      quantity: draftItems.reduce((sum, item) => sum + Number(item.qty || 1), 0),
      salePrice: draftItems.reduce((sum, item) => sum + Number(item.amount || 0), 0),
      purchasePrice: 0,
      saveStatus: { firebase: true, local: true, drive: false }
    };

    if (editingBillNumber) {
      inventory.forEach((entry, index) => {
        if (entry.billNumber === editingBillNumber && !resolvedInventoryIndexes.includes(index)) {
          entry.status = 'in-stock';
          entry.salePrice = '';
          entry.paymentMethod = '';
          entry.saleDate = '';
          entry.buyer = '';
          entry.buyerPhone = '';
          entry.billNumber = '';
        }
      });
    }
    draftItems.forEach((item, index) => {
      const targetItem = inventory[resolvedInventoryIndexes[index]];
      targetItem.status = 'sold';
      targetItem.salePrice = item.rate;
      targetItem.paymentMethod = data.paymentMethod;
      targetItem.saleDate = data.saleDate;
      targetItem.buyer = data.customerName;
      targetItem.buyerPhone = data.customerPhone || '';
      targetItem.billNumber = normalized.billNumber;
      targetItem.imei = item.imei;
      targetItem.quantity = item.qty;
      normalized.purchasePrice += Number(targetItem.purchasePrice || 0) * Number(item.qty || 1);
    });

    if (billingEditIndex.value !== '') {
      bills[Number(billingEditIndex.value)] = normalized;
    } else {
      bills.unshift(normalized);
    }

    let billSaved = false;
    try {
      billSaved = await saveBills(bills) === true;
    } catch (error) {
      console.error('Bill save failed to Firebase/local storage', error);
    }

    let inventorySaved = false;
    try {
      inventorySaved = await saveInventory(inventory) === true;
    } catch (error) {
      console.error('Inventory save failed after billing', error);
    }

    const firebaseSaved = billSaved && inventorySaved;
    normalized.saveStatus = { firebase: firebaseSaved, local: true, drive: false };
    if (!firebaseSaved) {
      try {
        await saveBills(bills);
      } catch (error) {
        console.error('Could not sync bill save status to Firebase', error);
      }
    }

    renderBillingLedger();
    renderInventory();
    renderFinanceDashboard();
    showBillPreview(normalized);

    billingDraftItems.length = 0;
    renderBillingDraftItems();
    form.reset();
    billingEditIndex.value = '';
    document.getElementById('cancelBillingEdit').hidden = true;
    const nextBill = await generateNextBillNumber();
    document.getElementById('billingBillNumber').value = formatInvoiceNumberDisplay(nextBill);
    populateBillingModelOptions();
  };

  document.getElementById('saveBillingButton').addEventListener('click', saveBillingDraft);
  document.getElementById('cancelBillingEdit').addEventListener('click', async () => {
    billingForm.reset();
    billingEditIndex.value = '';
    document.getElementById('cancelBillingEdit').hidden = true;
    document.getElementById('billingBillNumber').value = formatInvoiceNumberDisplay(await generateNextBillNumber());
    populateBillingModelOptions();
  });
  document.getElementById('downloadBillBackup').addEventListener('click', downloadBillBackup);
  document.getElementById('billingList').addEventListener('click', event => {
    const view = event.target.closest('[data-view-bill]');
    const edit = event.target.closest('[data-edit-bill]');
    const remove = event.target.closest('[data-delete-bill]');
    const bills = readBills();
    if (view) {
      const bill = bills[Number(view.dataset.viewBill)];
      if (bill) showBillPreview(bill);
      printCurrentBill();
      return;
    }
    if (edit) {
      const bill = bills[Number(edit.dataset.editBill)];
      document.getElementById('billingBillNumber').value = formatInvoiceNumberDisplay(bill.billNumber || '');
      billingForm.customerName.value = bill.customerName || '';
      billingForm.customerPhone.value = bill.customerPhone || '';
      if (billingForm.customerAddress) billingForm.customerAddress.value = bill.customerAddress || '';
      if (billingForm.customerGSTIN) billingForm.customerGSTIN.value = bill.customerGSTIN || '';
      if (billingForm.hsn) billingForm.hsn.value = bill.hsn || bill.items?.[0]?.hsn || '85171300';
      if (billingForm.deliveryNote) billingForm.deliveryNote.value = bill.deliveryNote || '';
      if (billingForm.destination) billingForm.destination.value = bill.destination || '';
      if (billingForm.deliveryAddress) billingForm.deliveryAddress.value = '';
      billingForm.paymentMethod.value = bill.paymentMethod || '';
      billingForm.saleDate.value = bill.saleDate || '';
      billingForm.model.value = bill.model || '';
      billingForm.imei.value = bill.imei || '';
      billingForm.quantity.value = bill.quantity || 1;
      billingForm.salePrice.value = bill.salePrice || '';
      billingForm.notes.value = bill.notes || '';
      billingDraftItems.length = 0;
      const editItems = Array.isArray(bill.items) && bill.items.length ? bill.items : [{
        model: bill.model || '',
        imei: bill.imei || '',
        qty: bill.quantity || 1,
        rate: bill.salePrice || 0,
        amount: bill.salePrice || 0,
        hsn: bill.hsn || '85171300'
      }];
      editItems.forEach(item => billingDraftItems.push({
        model: item.model || bill.model || '',
        imei: item.imei || bill.imei || '',
        qty: Number(item.qty || 1),
        rate: Number(item.rate || item.amount || 0),
        amount: Number(item.amount || (item.rate || 0) * (item.qty || 1)),
        hsn: item.hsn || bill.hsn || '85171300'
      }));
      renderBillingDraftItems();
      billingEditIndex.value = String(edit.dataset.editBill);
      document.getElementById('cancelBillingEdit').hidden = false;
      billingForm.scrollIntoView({behavior:'smooth', block:'center'});
      return;
    }
    if (remove) {
      const billToDelete = bills[Number(remove.dataset.deleteBill)];
      const inventory = readInventory();
      if (billToDelete) {
        const billItems = Array.isArray(billToDelete.items) && billToDelete.items.length
          ? billToDelete.items
          : [{ model: billToDelete.model, imei: billToDelete.imei }];
        const restoredItems = inventory.filter(entry =>
          String(entry.status || '').toLowerCase() === 'sold' &&
          (
            (billToDelete.billNumber && entry.billNumber === billToDelete.billNumber) ||
            billItems.some(item =>
              normalizeModelName(entry.model) === normalizeModelName(item.model) &&
              (entry.buyer || '') === (billToDelete.customerName || '') &&
              (!item.imei || String(entry.imei || '').trim() === String(item.imei).trim())
            )
          )
        );
        restoredItems.forEach(item => {
          item.status = 'in-stock';
          item.salePrice = '';
          item.paymentMethod = '';
          item.saleDate = '';
          item.buyer = '';
          item.buyerPhone = '';
          item.buyerAddress = '';
          item.billNumber = '';
        });
        if (restoredItems.length) saveInventory(inventory);
      }
      bills.splice(Number(remove.dataset.deleteBill), 1);
      saveBills(bills);
      renderBillingLedger();
      renderInventory();
      renderFinanceDashboard();
    }
  });
  const returnForm = document.getElementById('returnForm');
  const returnReason = document.getElementById('returnReason');
  const customReturnReason = document.getElementById('customReturnReason');
  returnReason.addEventListener('change', () => { customReturnReason.hidden = returnReason.value !== 'other'; customReturnReason.required = returnReason.value === 'other'; if(returnReason.value !== 'other') customReturnReason.value = ''; });
  returnForm.addEventListener('submit', event => { event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget).entries()); if(data.reason === 'other') data.reason = data.customReason; delete data.customReason; const returns = readReturns(); returns.unshift(data); saveReturns(returns); renderReturns(); event.currentTarget.reset(); customReturnReason.hidden = true; customReturnReason.required = false; });
  document.getElementById('returnList').addEventListener('click', event => { const remove = event.target.closest('[data-delete-return]'); if(!remove) return; const returns = readReturns(); returns.splice(Number(remove.dataset.deleteReturn), 1); saveReturns(returns); renderReturns(); });
  if (billingForm && billingForm.saleDate && !billingForm.saleDate.value) {
    billingForm.saleDate.value = new Date().toISOString().slice(0, 10);
  }
  populateBillingModelOptions();
  setupInventory();
}

document.addEventListener('DOMContentLoaded', setupAdmin);