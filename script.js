// Conversor de Unidades — completo
// Suporta várias categorias, histórico, swap, precisão, e gerenciamento de taxas de câmbio.
// Persistência: localStorage (placar/taxas/histórico).

(() => {
  // DOM
  const categoryEl = document.getElementById('category');
  const fromUnitEl = document.getElementById('fromUnit');
  const toUnitEl = document.getElementById('toUnit');
  const valueInput = document.getElementById('valueInput');
  const swapBtn = document.getElementById('swapBtn');
  const convertBtn = document.getElementById('convertBtn');
  const resultBox = document.getElementById('resultBox');
  const explain = document.getElementById('explain');
  const precisionEl = document.getElementById('precision');
  const precLabel = document.getElementById('precLabel');
  const copyBtn = document.getElementById('copyBtn');
  const historyList = document.getElementById('historyList');
  const clearHistoryBtn = document.getElementById('clearHistory');
  const manageRatesBtn = document.getElementById('manageRates');
  const currencyNote = document.getElementById('currencyNote');
  const modal = document.getElementById('modal');
  const ratesList = document.getElementById('ratesList');
  const closeModalBtn = document.getElementById('closeModal');
  const saveRatesBtn = document.getElementById('saveRates');
  const resetRatesBtn = document.getElementById('resetRates');

  // categorias e unidades base/fatores
  // cada categoria define: units: { key: { name, factor } }  (factor em relação a uma "base")
  // para temperatura, usamos funções especiais (convertToBase, convertFromBase)
  const CATEGORIES = {
    comprimento: {
      label: 'Comprimento',
      base: 'm',
      units: {
        mm: { name: 'Milímetro (mm)', factor: 0.001 },
        cm: { name: 'Centímetro (cm)', factor: 0.01 },
        m:  { name: 'Metro (m)', factor: 1 },
        km: { name: 'Quilômetro (km)', factor: 1000 },
        in: { name: 'Polegada (in)', factor: 0.0254 },
        ft: { name: 'Pé (ft)', factor: 0.3048 },
        yd: { name: 'Jarda (yd)', factor: 0.9144 },
        mi: { name: 'Milha (mi)', factor: 1609.344 }
      }
    },

    massa: {
      label: 'Massa',
      base: 'kg',
      units: {
        mg: { name: 'Miligrama (mg)', factor: 1e-6 },
        g:  { name: 'Grama (g)', factor: 0.001 },
        kg: { name: 'Quilograma (kg)', factor: 1 },
        t:  { name: 'Tonelada (t)', factor: 1000 },
        lb: { name: 'Libra (lb)', factor: 0.45359237 },
        oz: { name: 'Onça (oz)', factor: 0.028349523125 }
      }
    },

    temperatura: {
      label: 'Temperatura',
      base: 'C',
      temp: true, // sinaliza necessidade de funções especializadas
      units: {
        C: { name: 'Celsius (°C)' },
        F: { name: 'Fahrenheit (°F)' },
        K: { name: 'Kelvin (K)' }
      }
    },

    area: {
      label: 'Área',
      base: 'm2',
      units: {
        mm2: { name: 'Milímetro²', factor: 1e-6 },
        cm2: { name: 'Centímetro²', factor: 1e-4 },
        m2: { name: 'Metro²', factor: 1 },
        km2: { name: 'Quilômetro²', factor: 1e6 },
        in2: { name: 'Polegada²', factor: 0.00064516 },
        ft2: { name: 'Pé²', factor: 0.09290304 },
        acre: { name: 'Acre', factor: 4046.8564224 }
      }
    },

    volume: {
      label: 'Volume',
      base: 'm3',
      units: {
        ml: { name: 'Mililitro (mL)', factor: 1e-6 },
        l:  { name: 'Litro (L)', factor: 0.001 },
        m3: { name: 'Metro³ (m³)', factor: 1 },
        in3: { name: 'Polegada³', factor: 1.6387064e-5 },
        ft3: { name: 'Pé³', factor: 0.028316846592 },
        gal: { name: 'Galão (US)', factor: 0.003785411784 }
      }
    },

    velocidade: {
      label: 'Velocidade',
      base: 'm/s',
      units: {
        mps: { name: 'm/s', factor: 1 },
        kmh: { name: 'km/h', factor: 1000/3600 },
        mph: { name: 'mph', factor: 1609.344/3600 },
        kts: { name: 'Nós (kn)', factor: 1852/3600 }
      }
    },

    tempo: {
      label: 'Tempo',
      base: 's',
      units: {
        ms: { name: 'Milissegundo', factor: 0.001 },
        s:  { name: 'Segundo', factor: 1 },
        min:{ name: 'Minuto', factor: 60 },
        h:  { name: 'Hora', factor: 3600 },
        d:  { name: 'Dia', factor: 86400 }
      }
    },

    dados: {
      label: 'Dados',
      base: 'B',
      units: {
        B:  { name: 'Byte (B)', factor: 1 },
        KB: { name: 'Kilobyte (KB)', factor: 1024 },
        MB: { name: 'Megabyte (MB)', factor: 1024**2 },
        GB: { name: 'Gigabyte (GB)', factor: 1024**3 },
        TB: { name: 'Terabyte (TB)', factor: 1024**4 },
        bit:{ name: 'bit', factor: 1/8 }
      }
    },

    pressao: {
      label: 'Pressão',
      base: 'Pa',
      units: {
        Pa: { name: 'Pascal (Pa)', factor: 1 },
        kPa:{ name: 'kPa', factor: 1000 },
        bar:{ name: 'Bar', factor: 100000 },
        atm:{ name: 'Atmosfera (atm)', factor: 101325 },
        psi:{ name: 'PSI', factor: 6894.757293168 }
      }
    },

    angulo: {
      label: 'Ângulo',
      base: 'rad',
      units: {
        deg: { name: 'Grau (°)', factor: Math.PI/180 },
        rad: { name: 'Radian (rad)', factor: 1 }
      }
    },

    energia: {
      label: 'Energia',
      base: 'J',
      units: {
        J: { name: 'Joule (J)', factor: 1 },
        kJ:{ name: 'kJ', factor: 1000 },
        cal:{ name: 'Caloria (cal)', factor: 4.184 },
        kcal:{ name: 'Kilocaloria (kcal)', factor: 4184 },
        Wh:{ name: 'Watt-hora (Wh)', factor: 3600 },
        kWh:{ name: 'kWh', factor: 3600000 }
      }
    },

    moeda: {
      label: 'Câmbio (moeda)',
      base: 'BRL', // você pode mudar a base
      currency: true,
      units: {
        BRL: { name: 'Real (BRL)' },
        USD: { name: 'Dólar (USD)' },
        EUR: { name: 'Euro (EUR)' },
        GBP: { name: 'Libra (GBP)' },
        JPY: { name: 'Iene (JPY)' }
      }
    }
  };

  // taxas de câmbio padrão (base BRL: 1 BRL = rate * X CUR)
  const DEFAULT_RATES = {
    BRL: 1,
    USD: 0.19,
    EUR: 0.17,
    GBP: 0.14,
    JPY: 27.0
  };

  // ---------- estado local e persistência ----------
  const LS_KEYS = {
    RATES: 'uconv_rates_v1',
    HISTORY: 'uconv_history_v1',
    PREC: 'uconv_prec_v1'
  };

  let rates = loadRates();
  let history = loadHistory();
  let precision = loadPrecision();

  // ---------- init UI ----------
  function populateCategories(){
    categoryEl.innerHTML = '';
    for (const key of Object.keys(CATEGORIES)){
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = CATEGORIES[key].label;
      categoryEl.appendChild(opt);
    }
  }

  function populateUnitsForCategory(catKey){
    const cat = CATEGORIES[catKey];
    fromUnitEl.innerHTML = '';
    toUnitEl.innerHTML = '';
    for (const u of Object.keys(cat.units)){
      const name = cat.units[u].name;
      const o1 = document.createElement('option');
      o1.value = u; o1.textContent = name + ' ('+u+')';
      const o2 = o1.cloneNode(true);
      fromUnitEl.appendChild(o1);
      toUnitEl.appendChild(o2);
    }

    // se moeda, mostrar nota para gerenciar taxas
    if (cat.currency) currencyNote.hidden = false;
    else currencyNote.hidden = true;
  }

  function initUI(){
    populateCategories();
    categoryEl.addEventListener('change', onCategoryChange);
    swapBtn.addEventListener('click', onSwap);
    convertBtn.addEventListener('click', onConvert);
    copyBtn.addEventListener('click', onCopy);
    precisionEl.addEventListener('input', onPrecisionChange);
    clearHistoryBtn.addEventListener('click', onClearHistory);
    manageRatesBtn.addEventListener('click', openRatesModal);
    closeModalBtn.addEventListener('click', closeRatesModal);
    saveRatesBtn.addEventListener('click', saveRatesFromModal);
    resetRatesBtn.addEventListener('click', resetRates);

    // inicial
    categoryEl.value = 'comprimento';
    populateUnitsForCategory('comprimento');
    fromUnitEl.value = Object.keys(CATEGORIES['comprimento'].units)[0];
    toUnitEl.value = Object.keys(CATEGORIES['comprimento'].units)[2] || fromUnitEl.value;
    precisionEl.value = precision;
    precLabel.textContent = precision;
    renderHistory();
  }

  // ---------- conversion core ----------
  function convert(value, catKey, from, to){
    if (value === '' || value == null || isNaN(Number(value))) return null;
    const v = Number(value);
    const cat = CATEGORIES[catKey];

    // temperatura (tratamento especial)
    if (cat.temp){
      const toC = tempToC(v, from); // converte para Celsius (base)
      const out = tempFromC(toC, to);
      return { value: out, explain: `${v} ${from} → ${out} ${to}` };
    }

    // moeda (usar rates)
    if (cat.currency){
      // converte via base (BRL)
      // strategy: first convert "from" to base BRL, then to "to" using rates
      const rateFrom = getRate(from);
      const rateTo = getRate(to);
      // value_in_brl = v / rateFrom (since rate is relative to 1 BRL = rate * CUR)
      // but our DEFAULT_RATES define roughly 1 BRL ≈ rate CUR, so:
      // 1 CUR = 1 / rate CUR in BRL. Safer to treat rates as: BRL -> CUR: multiply by rate
      // we'll use: value_in_BRL = v / rateFrom; value_in_to = value_in_BRL * rateTo
      const valueInBRL = v / rateFrom;
      const out = valueInBRL * rateTo;
      return { value: out, explain: `${v} ${from} → ${out} ${to}` };
    }

    // demais categorias: fator para base e de base para destino
    const fromFactor = cat.units[from].factor;
    const toFactor = cat.units[to].factor;
    // converte valor para a unidade base: value * fromFactor
    const valueInBase = v * fromFactor;
    // converte da base para destino: valueInBase / toFactor
    const result = valueInBase / toFactor;
    return { value: result, explain: `${v} ${from} → ${result} ${to}` };
  }

  // temperatura helper
  function tempToC(value, unit){
    switch(unit){
      case 'C': return value;
      case 'F': return (value - 32) * 5/9;
      case 'K': return value - 273.15;
      default: return value;
    }
  }
  function tempFromC(cVal, unit){
    switch(unit){
      case 'C': return cVal;
      case 'F': return (cVal * 9/5) + 32;
      case 'K': return cVal + 273.15;
      default: return cVal;
    }
  }

  // ---------- rates ----------
  function loadRates(){
    try {
      const raw = localStorage.getItem(LS_KEYS.RATES);
      if (!raw) return Object.assign({}, DEFAULT_RATES);
      const parsed = JSON.parse(raw);
      // merge defaults with saved
      return Object.assign({}, DEFAULT_RATES, parsed);
    } catch(e){
      return Object.assign({}, DEFAULT_RATES);
    }
  }

  function getRate(currency){
    rates = rates || loadRates();
    return rates[currency] || 1;
  }

  function saveRatesObj(obj){
    rates = Object.assign({}, rates, obj);
    localStorage.setItem(LS_KEYS.RATES, JSON.stringify(rates));
  }

  function resetRates(){
    rates = Object.assign({}, DEFAULT_RATES);
    localStorage.setItem(LS_KEYS.RATES, JSON.stringify(rates));
    alert('Taxas de câmbio restauradas para os valores padrão.');
  }

  // ---------- history ----------
  function loadHistory(){
    try {
      const raw = localStorage.getItem(LS_KEYS.HISTORY);
      if (!raw) return [];
      return JSON.parse(raw);
    } catch(e){
      return [];
    }
  }

  function saveHistory(){
    try {
      localStorage.setItem(LS_KEYS.HISTORY, JSON.stringify(history));
    } catch(e){}
  }

  function addToHistory(item){
    history.unshift(item);
    if (history.length > 50) history.pop(); // manter limite
    saveHistory();
    renderHistory();
  }

  function renderHistory(){
    historyList.innerHTML = '';
    if (!history.length){
      historyList.innerHTML = '<li style="opacity:.7">Sem histórico ainda.</li>';
      return;
    }
    for (const h of history){
      const li = document.createElement('li');
      const left = document.createElement('div');
      left.innerHTML = `<strong>${h.out}</strong><div style="color:var(--muted);font-size:12px">${h.inp} → ${h.cat}</div>`;
      const right = document.createElement('div');
      right.style.opacity = '0.9';
      right.style.fontSize = '12px';
      right.textContent = new Date(h.ts).toLocaleString();
      li.appendChild(left);
      li.appendChild(right);
      historyList.appendChild(li);
    }
  }

  // ---------- precision ----------
  function loadPrecision(){
    try {
      const raw = localStorage.getItem(LS_KEYS.PREC);
      if (!raw) return 4;
      return Number(raw) || 4;
    } catch(e){
      return 4;
    }
  }
  function savePrecision(p){
    localStorage.setItem(LS_KEYS.PREC, String(p));
  }

  // ---------- UI events ----------
  function onCategoryChange(){
    const key = categoryEl.value;
    populateUnitsForCategory(key);
  }

  function onSwap(){
    const a = fromUnitEl.value;
    fromUnitEl.value = toUnitEl.value;
    toUnitEl.value = a;
  }

  function onPrecisionChange(){
    precision = Number(precisionEl.value);
    precLabel.textContent = precision;
    savePrecision(precision);
  }

  function onConvert(){
    const cat = categoryEl.value;
    const from = fromUnitEl.value;
    const to = toUnitEl.value;
    const val = valueInput.value;

    const res = convert(val, cat, from, to);
    if (res === null){
      resultBox.textContent = 'Digite um valor válido';
      explain.textContent = '';
      return;
    }
    const formatted = formatNumber(res.value, precision);
    resultBox.textContent = `${formatted} ${to}`;
    explain.textContent = explainText(cat, val, from, to, res.value);
    // salvar no histórico
    addToHistory({
      ts: Date.now(),
      cat: CATEGORIES[cat].label,
      inp: `${val} ${from}`,
      out: `${formatted} ${to}`
    });
  }

  function onCopy(){
    const txt = resultBox.textContent || '';
    if (!txt || txt === '—' || txt.includes('válido')) return;
    navigator.clipboard?.writeText(txt).then(()=>{
      copyBtn.textContent = 'Copiado!';
      setTimeout(()=> copyBtn.textContent = 'Copiar', 1000);
    }).catch(()=> alert('Não foi possível copiar'));
  }

  function onClearHistory(){
    if (!confirm('Limpar todo o histórico?')) return;
    history = [];
    saveHistory();
    renderHistory();
  }

  // ---------- explain text ----------
  function explainText(catKey, inputVal, from, to, rawOut){
    const cat = CATEGORIES[catKey];
    if (cat.temp) {
      return `Temperatura convertida. Fórmula aplicada automaticamente.`;
    }
    if (cat.currency){
      return `Taxas usadas: 1 BRL → ${getRate('USD')} USD (exemplo). Taxas editáveis. Resultado bruto: ${rawOut}`;
    }
    return `Conversão direta via unidade base (${cat.base}). Resultado bruto: ${rawOut}`;
  }

  // ---------- number formatting (digit-by-digit careful) ----------
  function formatNumber(n, decimals){
    if (!isFinite(n)) return String(n);
    // usar toFixed com cuidados: para evitar erros de arredondamento, usar rounding matemático
    const factor = Math.pow(10, decimals);
    const rounded = Math.round((Number(n) + Number.EPSILON) * factor) / factor;
    // garantir representação com casas decimais se decimals > 0
    return decimals > 0 ? rounded.toFixed(decimals) : String(Math.trunc(rounded));
  }

  // ---------- modal de taxas ----------
  function openRatesModal(){
    // listar moedas da categoria
    ratesList.innerHTML = '';
    const cat = CATEGORIES['moeda'];
    for (const key of Object.keys(cat.units)){
      const row = document.createElement('div');
      row.className = 'rate-row';
      const label = document.createElement('label');
      label.textContent = `${key} (${cat.units[key].name})`;
      const input = document.createElement('input');
      input.type = 'number';
      input.step = 'any';
      input.min = '0';
      input.dataset.code = key;
      input.value = getRate(key) || '';
      row.appendChild(label);
      row.appendChild(input);
      ratesList.appendChild(row);
    }
    modal.setAttribute('aria-hidden', 'false');
  }

  function closeRatesModal(){
    modal.setAttribute('aria-hidden', 'true');
  }

  function saveRatesFromModal(){
    const inputs = ratesList.querySelectorAll('input');
    const obj = {};
    for (const inp of inputs){
      const k = inp.dataset.code;
      const v = Number(inp.value);
      if (isFinite(v) && v > 0) obj[k] = v;
    }
    saveRatesObj(obj);
    closeRatesModal();
    alert('Taxas salvas.');
  }

  // ---------- rates modal initial save on first load ----------
  (function ensureRatesSaved(){
    try {
      if (!localStorage.getItem(LS_KEYS.RATES)) {
        localStorage.setItem(LS_KEYS.RATES, JSON.stringify(DEFAULT_RATES));
        rates = Object.assign({}, DEFAULT_RATES);
      }
    } catch(e){}
  })();

  // ---------- reset to defaults ----------
  function resetAll(){
    history = [];
    saveHistory();
    rates = Object.assign({}, DEFAULT_RATES);
    localStorage.setItem(LS_KEYS.RATES, JSON.stringify(rates));
    precision = 4;
    savePrecision(precision);
    precisionEl.value = precision;
    precLabel.textContent = precision;
    renderHistory();
  }

  // ---------- render inicial e helpers ----------
  function populateUnitsForCategory(key){
    const cat = CATEGORIES[key];
    fromUnitEl.innerHTML = '';
    toUnitEl.innerHTML = '';
    for (const u of Object.keys(cat.units)){
      const opt1 = document.createElement('option');
      opt1.value = u;
      opt1.textContent = cat.units[u].name + ` (${u})`;
      const opt2 = opt1.cloneNode(true);
      fromUnitEl.appendChild(opt1);
      toUnitEl.appendChild(opt2);
    }
    // preferências inteligentes
    fromUnitEl.selectedIndex = 0;
    toUnitEl.selectedIndex = Math.min(2, toUnitEl.length - 1);
    currencyNote.hidden = !cat.currency;
  }

  // ---------- boot ----------
  populateCategories();
  initUI();

  // Inicialmente renderizar histórico salvo
  renderHistory();

  // Atalhos úteis
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') onConvert();
    if (e.key === 'r' || e.key === 'R') {
      if (confirm('Resetar tudo (histórico e taxas)?')) resetAll();
    }
  });

  // Expor para debug
  window._uconv = {
    convertRaw: convert,
    getRates: () => rates,
    setRate: saveRatesObj,
    resetRates,
    resetAll
  };

})();
