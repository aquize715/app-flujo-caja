/**
 * js/charts/dashboard.js
 * Lógica de navegación del carrusel y renderizado de contenido (Paso 5)
 */

let currentSlide = 0;
const totalSlides = 5;
let isInitialized = false;
let activeScenario = 'neutral';

/* ── Utilidades ── */
function safeGetScenario(scenario) {
  if (!scenario || !Array.isArray(scenario) || scenario.length === 0) {
    return [];
  }
  return scenario.filter(item => item && item.month !== undefined);
}

function formatCurrency(value) {
  return 'Bs ' + Math.abs(value).toLocaleString('es-BO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });
}
function fmtSign(value) {
  const prefix = value < 0 ? '-' : '';
  return prefix + formatCurrency(value);
}

/* ── Render HTML de Slides ── */

function renderSlide1(result) {
  const kpis = result.kpis || {};
  let alertHtml = '';
  if (kpis.riskAlert) {
    alertHtml = `<div class="risk-alert" style="margin-top:20px;">⚠️ Atención: en el escenario pesimista su flujo de caja podría ser negativo en algunos periodos.</div>`;
  }

  return `
    <div class="slide-header">
      <h2 class="slide-title">¿Cómo estará tu flujo de caja?</h2>
      <p class="slide-sub">Indicadores clave de tu proyección</p>
    </div>
    <div class="kpi-grid-large">
      <div class="kpi-card-large" style="border-top-color:#D4A843; background:#2A2000;">
        <span class="kpi-icon">💰</span>
        <span class="kpi-value" style="color:#D4A843;">${fmtSign(kpis.avgMonthlyBalance || 0)}</span>
        <span class="kpi-label">Saldo promedio proyectado</span>
      </div>
      <div class="kpi-card-large" style="border-top-color:#4ADE80; background:#0A1F10;">
        <span class="kpi-icon">📈</span>
        <span class="kpi-value" style="color:#4ADE80;">${formatCurrency(kpis.totalProjectedIncome || 0)}</span>
        <span class="kpi-label">Total ingresos proyectados</span>
      </div>
      <div class="kpi-card-large" style="border-top-color:#F87171; background:#1F0A0A;">
        <span class="kpi-icon">📉</span>
        <span class="kpi-value" style="color:#F87171;">${formatCurrency(kpis.totalProjectedExpense || 0)}</span>
        <span class="kpi-label">Total egresos proyectados</span>
      </div>
      <div class="kpi-card-large" style="border-top-color:#8A8A8A; background:#1A1A1A;">
        <span class="kpi-icon">⚠️</span>
        <span class="kpi-value" style="color:#A0A0A0;">${fmtSign(kpis.minBalance || 0)}</span>
        <span class="kpi-label">Saldo mínimo esperado (pesimista)</span>
      </div>
    </div>
    ${alertHtml}
  `;
}

function renderSlide2(result) {
  const neu = safeGetScenario(result.scenarios?.neutral);
  
  if (neu.length === 0) {
    return `
      <div class="slide-header">
        <h2 class="slide-title">¿Hacia dónde va tu flujo de caja?</h2>
        <p class="slide-sub">Tendencia proyectada en los 3 escenarios</p>
      </div>
      <div style="display:flex; flex:1; align-items:center; justify-content:center; color:#707070;">Sin datos para este escenario</div>
    `;
  }

  let trendText = "Estable →";
  let trendColor = "#94A3B8";
  
  if (neu.length > 1) {
    const diff = neu[neu.length - 1].balance - neu[0].balance;
    if (diff > 0) { trendText = "Al alza ↑"; trendColor = "#4ADE80"; }
    else if (diff < 0) { trendText = "A la baja ↓"; trendColor = "#F87171"; }
  }

  const balances = neu.map(m => m.balance);
  const bestMonth = balances.length ? neu[balances.indexOf(Math.max(...balances))].month : '—';
  const worstMonth = balances.length ? neu[balances.indexOf(Math.min(...balances))].month : '—';

  return `
    <div class="slide-header">
      <h2 class="slide-title">¿Hacia dónde va tu flujo de caja?</h2>
      <p class="slide-sub">Tendencia proyectada en los 3 escenarios</p>
    </div>
    <div style="height: 65%; min-height: 0; position: relative;">
      <canvas id="chart-line"></canvas>
    </div>
    <div class="slide-indicators" style="margin-top: 20px;">
      <div class="indicator">
        <span class="ind-val" style="color: ${trendColor}">${trendText}</span>
        <span class="ind-lbl">Tendencia general</span>
      </div>
      <div class="indicator">
        <span class="ind-val">${bestMonth}</span>
        <span class="ind-lbl">Mejor mes proyectado</span>
      </div>
      <div class="indicator">
        <span class="ind-val">${worstMonth}</span>
        <span class="ind-lbl">Peor mes proyectado</span>
      </div>
    </div>
  `;
}

function renderSlide3(result) {
  const scenarioLabel = activeScenario === 'optimistic' ? 'Optimista' : 
                        activeScenario === 'pessimistic' ? 'Pesimista' : 'Neutro';
  
  const data = safeGetScenario(result.scenarios?.[activeScenario]);
  
  if (data.length === 0) {
    return `
      <div class="slide-header">
        <h2 class="slide-title">¿De dónde viene y a dónde va tu dinero?</h2>
        <p class="slide-sub">Comparación mensual de ingresos y egresos (${scenarioLabel})</p>
      </div>
      <div style="display:flex; flex:1; align-items:center; justify-content:center; color:#707070;">Sin datos para este escenario</div>
    `;
  }

  const incomes = data.map(m => m.income);
  const expenses = data.map(m => m.expense);
  
  const maxIncMonth = incomes.length ? data[incomes.indexOf(Math.max(...incomes))].month : '—';
  const maxExpMonth = expenses.length ? data[expenses.indexOf(Math.max(...expenses))].month : '—';
  
  const totalInc = incomes.reduce((a,b)=>a+b,0);
  const totalExp = expenses.reduce((a,b)=>a+b,0);
  const ratio = totalExp > 0 ? (totalInc / totalExp).toFixed(1) + 'x' : '—';

  return `
    <div class="slide-header">
      <h2 class="slide-title">¿De dónde viene y a dónde va tu dinero?</h2>
      <p class="slide-sub">Comparación mensual de ingresos y egresos (${scenarioLabel})</p>
    </div>
    <div style="height: 60%; min-height: 0; position: relative;">
      <canvas id="chart-bar"></canvas>
    </div>
    <div class="slide-indicators" style="margin-top: 20px;">
      <div class="indicator">
        <span class="ind-val">${maxIncMonth}</span>
        <span class="ind-lbl">Mes de mayor ingreso proyectado</span>
      </div>
      <div class="indicator">
        <span class="ind-val">${maxExpMonth}</span>
        <span class="ind-lbl">Mes de mayor egreso proyectado</span>
      </div>
      <div class="indicator">
        <span class="ind-val">${ratio}</span>
        <span class="ind-lbl">Ratio ingresos / egresos</span>
      </div>
    </div>
  `;
}

function renderSlide4(result) {
  const opt = safeGetScenario(result.scenarios?.optimistic);
  const neu = safeGetScenario(result.scenarios?.neutral);
  const pess = safeGetScenario(result.scenarios?.pessimistic);
  
  if (neu.length === 0) {
    return `
      <div class="slide-header">
        <h2 class="slide-title">¿Tendrás suficiente liquidez?</h2>
        <p class="slide-sub">Evolución del saldo acumulado en el tiempo</p>
      </div>
      <div style="display:flex; flex:1; align-items:center; justify-content:center; color:#707070;">Sin datos para este escenario</div>
    `;
  }

  const sum = arr => arr.reduce((acc, m) => acc + m.balance, 0);
  
  const finalOpt = opt.length ? sum(opt) : 0;
  const finalNeu = neu.length ? sum(neu) : 0;
  const finalPess = pess.length ? sum(pess) : 0;

  return `
    <div class="slide-header">
      <h2 class="slide-title">¿Tendrás suficiente liquidez?</h2>
      <p class="slide-sub">Evolución del saldo acumulado en el tiempo</p>
    </div>
    <div style="height: 60%; min-height: 0; position: relative;">
      <canvas id="chart-area"></canvas>
    </div>
    <div class="slide-indicators" style="margin-top: 20px;">
      <div class="indicator">
        <span class="ind-val" style="color: #4ADE80;">${fmtSign(finalOpt)}</span>
        <span class="ind-lbl">Saldo final optimista</span>
      </div>
      <div class="indicator">
        <span class="ind-val" style="color: #D4A843;">${fmtSign(finalNeu)}</span>
        <span class="ind-lbl">Saldo final neutro</span>
      </div>
      <div class="indicator">
        <span class="ind-val" style="color: #F87171;">${fmtSign(finalPess)}</span>
        <span class="ind-lbl">Saldo final pesimista</span>
      </div>
    </div>
  `;
}

function renderSlide5(result) {
  const rawData = window.getTableData ? window.getTableData() : {};
  const incKeys = Object.keys(rawData).filter(k => k.startsWith('ingreso-'));
  const expKeys = Object.keys(rawData).filter(k => k.startsWith('egreso-'));

  let topInc = 'Ingresos totales', topExp = 'Egresos totales';
  
  if (incKeys.length > 0) {
    const sums = incKeys.map(k => ({ label: k.replace('ingreso-',''), val: rawData[k].reduce((a,v)=>a+(parseFloat(v)||0),0) }));
    sums.sort((a,b) => b.val - a.val);
    if(sums[0]) topInc = sums[0].label;
  }
  if (expKeys.length > 0) {
    const sums = expKeys.map(k => ({ label: k.replace('egreso-',''), val: rawData[k].reduce((a,v)=>a+(parseFloat(v)||0),0) }));
    sums.sort((a,b) => b.val - a.val);
    if(sums[0]) topExp = sums[0].label;
  }

  return `
    <div class="slide-header">
      <h2 class="slide-title">¿Qué mueve más tu flujo de caja?</h2>
      <p class="slide-sub">Distribución por categorías de ingresos y egresos</p>
    </div>
    <div class="donut-pair" style="height: 55%;">
      <div class="donut-col">
        <p class="donut-label">Ingresos</p>
        <div class="chart-wrapper-donut">
          <canvas id="chart-donut-income"></canvas>
        </div>
      </div>
      <div class="donut-col">
        <p class="donut-label">Egresos</p>
        <div class="chart-wrapper-donut">
          <canvas id="chart-donut-expense"></canvas>
        </div>
      </div>
    </div>
    <div class="slide-indicators" style="margin-top: 20px;">
      <div class="indicator">
        <span class="ind-val">${topInc}</span>
        <span class="ind-lbl">Categoría de mayor ingreso</span>
      </div>
      <div class="indicator">
        <span class="ind-val">${topExp}</span>
        <span class="ind-lbl">Categoría de mayor egreso</span>
      </div>
    </div>
  `;
}

/* ── Controladores ── */

function updateSlidesContent() {
  const result = window.cashFlowResult;
  if (!result) return;
  
  document.getElementById('slide-1').innerHTML = renderSlide1(result);
  document.getElementById('slide-2').innerHTML = renderSlide2(result);
  document.getElementById('slide-3').innerHTML = renderSlide3(result);
  document.getElementById('slide-4').innerHTML = renderSlide4(result);
  document.getElementById('slide-5').innerHTML = renderSlide5(result);
}

function updateCharts() {
  if (currentSlide === 1 && window.renderLineChart) window.renderLineChart(window.cashFlowResult);
  if (currentSlide === 2 && window.renderBarChart) window.renderBarChart(window.cashFlowResult, activeScenario);
  if (currentSlide === 3 && window.renderAreaChart) window.renderAreaChart(window.cashFlowResult);
  if (currentSlide === 4 && window.renderDonutCharts) window.renderDonutCharts(window.cashFlowResult);
}

function goToSlide(index) {
  currentSlide = index;
  const track = document.querySelector('.carousel-track');
  if (!track) return;
  track.style.transform = `translateX(-${index * 20}%)`;
  
  document.querySelectorAll('.dot').forEach((d, i) => {
    d.classList.toggle('active', i === index);
  });
  
  const arrowLeft = document.querySelector('.arrow-left');
  const arrowRight = document.querySelector('.arrow-right');
  
  if (arrowLeft) arrowLeft.style.opacity = index === 0 ? '0.3' : '1';
  if (arrowRight) arrowRight.style.opacity = index === 4 ? '0.3' : '1';

  // Renderizar gráfico correspondiente con un ligero delay para que el contenedor esté visible y Chart.js calcule bien su tamaño
  setTimeout(updateCharts, 50);
}

window.initDashboards = function() {
  const carousel = document.querySelector('.dashboard-carousel');
  if (!carousel) return;

  if (!window.cashFlowResult) {
    carousel.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center; height:100%; text-align:center; color:var(--color-text-muted);">
        <div>
          <div style="font-size:48px; margin-bottom:16px;">📊</div>
          <h3>No hay datos disponibles.</h3>
          <p>Por favor completa los pasos anteriores para generar la proyección.</p>
        </div>
      </div>
    `;
    return;
  }

  // Si no está inicializado, adjuntar eventos
  if (!isInitialized) {
    const arrowRight = document.querySelector('.arrow-right');
    const arrowLeft = document.querySelector('.arrow-left');
    
    if (arrowRight) {
      arrowRight.addEventListener('click', () => {
        if (currentSlide < totalSlides - 1) goToSlide(currentSlide + 1);
      });
    }
    
    if (arrowLeft) {
      arrowLeft.addEventListener('click', () => {
        if (currentSlide > 0) goToSlide(currentSlide - 1);
      });
    }
    
    document.querySelectorAll('.dot').forEach((dot, i) => {
      dot.addEventListener('click', () => goToSlide(i));
    });

    // Selector de escenarios
    document.querySelectorAll('.scenario-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        
        let label = e.target.textContent.toLowerCase();
        activeScenario = label.includes('optim') ? 'optimistic' : 
                         label.includes('pesi') ? 'pessimistic' : 'neutral';
        
        // Refrescar contenido de slide 3 con el nuevo escenario y re-renderizar gráficos activos
        document.getElementById('slide-3').innerHTML = renderSlide3(window.cashFlowResult);
        updateCharts();
      });
    });

    isInitialized = true;
  }

  // Generar HTML de slides
  updateSlidesContent();

  // Asegurar que comience en el primer slide
  goToSlide(0);
};
