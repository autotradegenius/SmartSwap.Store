(function () {
  const steps = [...document.querySelectorAll('[data-repair-step]')];
  const brandGrid = document.getElementById('repairBrandGrid');
  const searchInput = document.getElementById('repairModelSearch');
  const searchResults = document.getElementById('repairSearchResults');
  const serviceOptions = document.getElementById('repairServiceOptions');
  const form = document.getElementById('repairRequestForm');
  const submitButton = document.getElementById('repairSubmitButton');
  const backButton = document.getElementById('repairBackButton');
  if (!steps.length || !form) return;

  const defaults = [
    { service: 'Screen Replacement', description: 'Original-grade display and touch panel replacement.', price: 1499, time: '45 min' },
    { service: 'Battery Replacement', description: 'Restore full-day battery life with a certified cell.', price: 999, time: '30 min' },
    { service: 'Camera Repair', description: 'Front or rear camera module diagnosis and replacement.', price: 1199, time: '40 min' },
    { service: 'Charging Port Fix', description: 'Loose or unresponsive charging port repair.', price: 799, time: '35 min' },
    { service: 'Water Damage Recovery', description: 'Full diagnostic clean and component-level repair.', price: 1999, time: 'Same day' },
    { service: 'Software & Performance', description: 'OS issues, slow performance, boot loops, and more.', price: 499, time: '20 min' }
  ];
  let repairCatalog = [];
  let services = defaults.map(item => ({ ...item, isService: true }));
  let models = [];
  let currentStep = 1;
  let selectedBrand = '';
  let selectedModel = null;
  let selectedCity = '';
  const selectedServices = new Map();

  function normalizeModelName(name, brand) {
    const value = String(name || '').trim();
    if (String(brand || '').trim().toLowerCase() !== 'apple') return value;
    return `Apple ${value.replace(/^apple\s+/i, '').trim()}`;
  }

  function addModels(values, preferExisting = false) {
    (Array.isArray(values) ? values : []).forEach(model => {
      if (!model?.name || !model?.brand || model.hidden || model.deleted) return;
      const brand = String(model.brand).trim();
      const name = normalizeModelName(model.name, brand);
      const key = `${brand.toLowerCase()}:${name.toLowerCase()}`;
      const normalizedModel = { ...model, brand, name, key };
      const existingIndex = models.findIndex(existing => existing.key === key);
      if (existingIndex < 0) models.push(normalizedModel);
      else if (preferExisting) models[existingIndex] = normalizedModel;
    });
  }
  function rebuildModels(sellValues) {
    models.length = 0;
    addModels(window.DEFAULT_MODELS);
    try { addModels(JSON.parse(localStorage.getItem('swapioPhoneCatalog') || '[]')); } catch (error) {}
    addModels(sellValues, true);
    models.sort((first, second) => String(first.name).localeCompare(String(second.name), undefined, { numeric: true, sensitivity: 'base' }));
  }
  let storedSellCatalog = [];
  try { storedSellCatalog = JSON.parse(localStorage.getItem('swapioSellCatalog') || '[]'); } catch (error) {}
  rebuildModels(storedSellCatalog);

  function escapeHtml(value) {
    return String(value || '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }
  function goTo(step) {
    currentStep = step;
    steps.forEach(item => { item.hidden = Number(item.dataset.repairStep) !== step; item.classList.toggle('active', Number(item.dataset.repairStep) === step); });
    if (backButton) backButton.setAttribute('aria-label', step === 1 ? 'Leave repair flow' : 'Go to previous repair step');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function brandList() {
    return [...new Map(models.map(model => [String(model.brand).toLowerCase(), String(model.brand).trim()])).values()].sort((a, b) => a.localeCompare(b));
  }
  function brandLogoUrl(brand) {
    const slug = String(brand || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    return slug === 'nokia' ? 'https://cdn.simpleicons.org/nokia/1246a0' : `https://cdn.simpleicons.org/${slug}`;
  }
  function brandFallbackLogoUrl(brand) {
    const slug = String(brand || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
    return `https://api.iconify.design/simple-icons:${slug}.svg`;
  }
  const textWordmarkBrands = new Set(['realme', 'poco', 'infinix', 'tecno', 'iqoo', 'nothing', 'nokia']);
  function modelImageUrl(model) {
    const source = String(model?.image || '').trim();
    return source || 'https://smartswap.store/assets/phones/phone-hero-1.png';
  }
  const fallbackModelImage = 'https://smartswap.store/assets/phones/phone-hero-1.png';
  function renderBrands() {
    const cards = brandList().map(brand => {
      const slug = String(brand).toLowerCase().replace(/[^a-z0-9]+/g, '');
      const logo = textWordmarkBrands.has(slug)
        ? `<strong class="wordmark-${slug}">${escapeHtml(brand)}</strong>`
        : `<img src="${brandLogoUrl(brand)}" alt="${escapeHtml(brand)} logo" loading="lazy" onerror="if(!this.dataset.fallback){this.dataset.fallback='true';this.src='${brandFallbackLogoUrl(brand)}';}else{this.hidden=true;this.nextElementSibling.hidden=false;}"><strong hidden>${escapeHtml(brand)}</strong>`;
      return `<button type="button" class="brand-logo-card repair-brand-option" data-brand="${escapeHtml(brand)}"><span class="brand-logo-mark">${logo}</span><span>${escapeHtml(brand)}</span></button>`;
    }).join('');
    brandGrid.innerHTML = `${cards}<a class="brand-logo-card recycle-phone-brand repair-recycle-card" href="damaged.html"><span class="brand-logo-mark"><strong aria-hidden="true">&#9851;</strong></span><span>Recycle old phones<br>For cash</span></a>`;
  }
  function renderSearchResults(query) {
    const needle = String(query || '').trim().toLowerCase();
    if (!needle) { searchResults.hidden = true; searchResults.innerHTML = ''; return; }
    const matches = models.filter(model => `${model.brand} ${model.name}`.toLowerCase().includes(needle)).slice(0, 12);
    searchResults.innerHTML = matches.length ? matches.map(model => `<button type="button" class="repair-search-result" data-model-key="${escapeHtml(model.key)}"><strong>${escapeHtml(model.name)}</strong><small>${escapeHtml(model.brand)}</small></button>`).join('') : '<p class="repair-search-empty">No mobile models found.</p>';
    searchResults.hidden = false;
  }
  function modelPrice(service) {
    const match = repairCatalog.find(item => String(item.service).toLowerCase() === service.toLowerCase() && String(item.brand).toLowerCase() === String(selectedModel.brand).toLowerCase() && String(item.model).toLowerCase() === String(selectedModel.name).toLowerCase());
    if (match && Number(match.price) > 0) return Number(match.price);
    const fallback = services.find(item => item.service === service);
    return Number(fallback?.price || 0);
  }
  function modelUnavailable() {
    return repairCatalog.some(item => item.unavailable === true && String(item.brand).trim().toLowerCase() === String(selectedModel?.brand).trim().toLowerCase() && String(item.model).trim().toLowerCase() === String(selectedModel?.name).trim().toLowerCase());
  }
  function renderServices() {
    if (modelUnavailable()) {
      serviceOptions.innerHTML = '<div class="repair-unavailable-message">We do not repair this model currently.</div>';
      updateTotal();
      return;
    }
    serviceOptions.innerHTML = services.map(service => {
      const chosen = selectedServices.has(service.service);
      return `<button type="button" class="repair-service-option ${chosen ? 'selected' : ''}" data-service="${escapeHtml(service.service)}"><strong>${escapeHtml(service.service)}</strong></button>`;
    }).join('');
    updateTotal();
  }
  function renderSelectedServices() {
    const list = document.getElementById('repairSelectedServices');
    if (!list) return;
    list.innerHTML = selectedServices.size
      ? [...selectedServices.values()].map(item => `<li><span>${escapeHtml(item.service)}</span><b>&#8377;${item.price.toLocaleString('en-IN')}</b></li>`).join('')
      : '<li>No service selected</li>';
  }
  function updateTotal() {
    const total = [...selectedServices.values()].reduce((sum, item) => sum + item.price, 0);
    document.getElementById('repairWizardTotal').textContent = `₹${total.toLocaleString('en-IN')}`;
    renderSelectedServices();
    form.elements.totalPrice.value = total;
    form.elements.issue.value = [...selectedServices.keys()].join(', ');
    document.getElementById('repairRequestTotal').value = total;
    updateSubmitState();
  }
  function updateSubmitState() {
    if (!submitButton) return;
    const nameReady = String(form.elements.name?.value || '').trim().length > 0;
    const phoneReady = String(form.elements.phone?.value || '').trim().length >= 7;
    submitButton.disabled = !selectedServices.size || !nameReady || !phoneReady;
  }
  function chooseModel(model) {
    selectedModel = model;
    selectedBrand = model.brand;
    document.getElementById('repairSelectedModel').textContent = model.name;
    document.getElementById('repairSelectedBrand').textContent = model.brand;
    const modelImage = document.getElementById('repairSelectedModelImage');
    if (modelImage) {
      modelImage.src = modelImageUrl(model);
      modelImage.alt = model.name;
      modelImage.onerror = () => { modelImage.onerror = null; modelImage.src = fallbackModelImage; };
    }
    document.getElementById('repairRequestBrand').value = model.brand;
    document.getElementById('repairRequestModel').value = model.name;
    searchInput.value = '';
    searchResults.hidden = true;
    goTo(3);
  }
  function selectCity(city) {
    selectedCity = city;
    document.getElementById('repairSelectedCity').textContent = city;
    document.getElementById('repairRequestCity').value = city;
    renderServices();
    goTo(4);
  }
  function isServiceRecord(item) {
    return item?.isService === true || (!item?.brand && !item?.model);
  }

  renderBrands();
  goTo(1);
  backButton?.addEventListener('click', () => {
    if (currentStep === 1) {
      if (window.history.length > 1) window.history.back();
      else window.location.href = 'index.html';
      return;
    }
    if (currentStep === 4) {
      goTo(3);
      return;
    }
    if (currentStep === 3) {
      goTo(2);
      return;
    }
    document.querySelector('[data-repair-step="2"] .repair-step-heading h2').textContent = 'Select your mobile brand';
    renderBrands();
    goTo(1);
  });
  document.querySelector('[data-device-type="mobile"]').addEventListener('click', () => goTo(2));
  brandGrid.addEventListener('click', event => {
    const button = event.target.closest('[data-brand]');
    if (!button) return;
    selectedBrand = button.dataset.brand;
    const firstMatch = models.find(model => String(model.brand).toLowerCase() === selectedBrand.toLowerCase());
    if (firstMatch) {
      searchInput.value = '';
      searchResults.hidden = true;
      brandGrid.innerHTML = models.filter(model => String(model.brand).toLowerCase() === selectedBrand.toLowerCase()).map(model => `<button type="button" class="repair-model-option" data-model-key="${escapeHtml(model.key)}"><span class="repair-model-image"><img src="${escapeHtml(modelImageUrl(model))}" alt="${escapeHtml(model.name)}" loading="lazy" onerror="this.onerror=null;this.src='${fallbackModelImage}'"></span><strong>${escapeHtml(model.name)}</strong></button>`).join('');
      document.querySelector('[data-repair-step="2"] .repair-step-heading h2').textContent = `${selectedBrand} models`;
    }
  });
  brandGrid.addEventListener('click', event => {
    const modelButton = event.target.closest('[data-model-key]');
    if (modelButton) chooseModel(models.find(model => model.key === modelButton.dataset.modelKey));
  });
  searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
  searchResults.addEventListener('click', event => {
    const button = event.target.closest('[data-model-key]');
    if (button) chooseModel(models.find(model => model.key === button.dataset.modelKey));
  });
  document.querySelector('[data-city="Delhi NCR"]').addEventListener('click', () => selectCity('Delhi NCR'));
  serviceOptions.addEventListener('click', event => {
    const button = event.target.closest('[data-service]');
    if (!button) return;
    const service = button.dataset.service;
    if (selectedServices.has(service)) selectedServices.delete(service);
    else selectedServices.set(service, { service, price: modelPrice(service) });
    renderServices();
  });
  document.querySelector('[data-repair-back="2"]').addEventListener('click', () => {
    selectedServices.clear();
    document.querySelector('[data-repair-step="2"] .repair-step-heading h2').textContent = 'Select your mobile brand';
    renderBrands();
    goTo(2);
  });
  form.addEventListener('submit', event => {
    updateSubmitState();
    if (!selectedModel || !selectedCity || !selectedServices.size || submitButton?.disabled) {
      event.preventDefault();
      const message = form.querySelector('.form-msg');
      message.textContent = modelUnavailable() ? 'We do not repair this model currently.' : 'Select your model and at least one repair service.';
      message.className = 'form-msg err';
    }
  });
  form.elements.name.addEventListener('input', updateSubmitState);
  form.elements.phone.addEventListener('input', updateSubmitState);
  updateSubmitState();

  try { repairCatalog = JSON.parse(localStorage.getItem('swapioRepairCatalog') || '[]'); } catch (error) { repairCatalog = []; }
  if (window.swapioData?.readCatalog) {
    const catalog = window.swapioData.readCatalog('repair', [...services, ...repairCatalog], false);
    services = catalog.filter(item => isServiceRecord(item) && !item.deleted).map(item => ({ ...item, service: item.service, description: item.description || item.desc || '', price: Number(item.price || 0) }));
    repairCatalog = catalog.filter(item => item.brand && item.model && !item.deleted);
    renderServices();
  }
  Promise.resolve(window.swapioData?.loadRepairCatalogFromCloud?.()).then(catalog => {
    if (!Array.isArray(catalog)) return;
    repairCatalog = catalog.filter(item => item.brand && item.model && !item.deleted);
    services = catalog.filter(item => isServiceRecord(item) && !item.deleted).map(item => ({ ...item, description: item.description || item.desc || '', price: Number(item.price || 0) }));
    renderServices();
  }).catch(() => {});
  Promise.resolve(window.swapioData?.loadSellCatalogFromCloud?.()).then(catalog => {
    if (!Array.isArray(catalog)) return;
    localStorage.setItem('swapioSellCatalog', JSON.stringify(catalog));
    rebuildModels(catalog);
    if (currentStep === 1) renderBrands();
  }).catch(() => {});
}());
