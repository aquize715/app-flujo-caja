/**
 * js/charts/charts.js
 * Funciones de Chart.js para los 5 dashboards del Paso 5.
 * Todas las instancias se guardan en window._charts para poder destruirlas
 * al re-renderizar.
 */

const CHART_COLORS = {
  optimistic:  '#22C55E',
  neutral:     '#EAB308',
  pessimistic: '#EF4444',
  historical:  '#94A3B8',
  income:      '#22C55E',
  expense:     '#EF4444',
  donut: [
    '#22C55E', '#EAB308', '#3B82F6', '#F97316',
    '#8B5CF6', '#EC4899', '#14B8A6', '#F59E0B',
    '#6366F1', '#10B981', '#FB923C', '#A855F7'
  ]
};

const CHART_DEFAULTS = {
  font:   { family: 'Inter, system-ui, sans-serif', size: 12 },
  color:  '#909090',
  grid:   'rgba(255,255,255,0.06)',
  tick:   '#707070'
};

// Almacén de instancias activas
window._charts = {};

function destroyChart(id) {
  if (window._charts[id]) {
    window._charts[id].destroy();
    delete window._charts[id];
  }
}

function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false
    },
    plugins: {
      legend: {
        labels: {
          color: '#CBD5E1',
          font: { size: 12, family: 'Inter' },
          usePointStyle: true,
          pointStyleWidth: 8,
          padding: 20
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15,15,20,0.95)',
        borderColor:     'rgba(192,168,130,0.3)',
        borderWidth:     1,
        titleColor:      '#C0A882',
        bodyColor:       '#CBD5E1',
        padding:         12,
        cornerRadius:    8,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('es-BO')}`
        }
      }
    },
    scales: {
      x: {
        grid:  { color: 'rgba(255,255,255,0.04)', drawBorder: false },
        ticks: { color: '#64748B', font: { size: 11 } }
      },
      y: {
        grid:  { color: 'rgba(255,255,255,0.04)', drawBorder: false },
        ticks: {
          color: '#64748B',
          font:  { size: 11 },
          callback: (v) => Number(v).toLocaleString('es-BO')
        }
      }
    }
  };
}

/* ── Dashboard 2: Flujo proyectado (Line Chart) ──────────────────────────── */
window.renderLineChart = function(result) {
  destroyChart('line');
  const ctx = document.getElementById('chart-line');
  if (!ctx) return;

  const hist   = result.historical   || [];
  const opt    = result.scenarios?.optimistic  || [];
  const neu    = result.scenarios?.neutral     || [];
  const pess   = result.scenarios?.pessimistic || [];

  const histLabels = hist.map(m => m.month + ' (hist.)');
  const projLabels = neu.map(m => m.month);
  const allLabels  = [...histLabels, ...projLabels];

  // Pad histórico para alinearlo: nulos en el futuro
  const histSeries = [...hist.map(m => m.balance), ...Array(projLabels.length).fill(null)];
  const shift = hist.length;
  const makeProj = (arr) => [...Array(shift).fill(null), ...arr.map(m => m.balance)];

  window._charts['line'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label:            'Histórico',
          data:             histSeries,
          borderColor:      CHART_COLORS.historical,
          backgroundColor:  'transparent',
          borderDash:       [4, 4],
          borderWidth:      1.5,
          pointRadius:      2,
          tension:          0.2,
          spanGaps:         false
        },
        {
          label:            'Optimista',
          data:             makeProj(opt),
          borderColor:      CHART_COLORS.optimistic,
          backgroundColor:  'transparent',
          borderWidth:      2.5,
          pointRadius:      3,
          pointHoverRadius: 6,
          tension:          0.3,
          spanGaps:         false
        },
        {
          label:            'Neutro',
          data:             makeProj(neu),
          borderColor:      CHART_COLORS.neutral,
          backgroundColor:  'transparent',
          borderWidth:      2.5,
          pointRadius:      3,
          pointHoverRadius: 6,
          tension:          0.3,
          spanGaps:         false
        },
        {
          label:            'Pesimista',
          data:             makeProj(pess),
          borderColor:      CHART_COLORS.pessimistic,
          backgroundColor:  'transparent',
          borderDash:       [5, 3],
          borderWidth:      2,
          pointRadius:      3,
          pointHoverRadius: 6,
          tension:          0.3,
          spanGaps:         false
        }
      ]
    },
    options: {
      ...chartDefaults(),
      plugins: {
        ...chartDefaults().plugins,
        title: { display: false }
      }
    }
  });
};

/* ── Dashboard 3: Ingresos vs Egresos (Bar Chart) ────────────────────────── */
window.renderBarChart = function(result, scenarioKey = 'neutral') {
  destroyChart('bar');
  const ctx = document.getElementById('chart-bar');
  if (!ctx) return;

  const data   = result.scenarios?.[scenarioKey] || [];
  const labels = data.map(m => m.month);

  window._charts['bar'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label:              'Ingresos',
          data:               data.map(m => m.income),
          backgroundColor:    CHART_COLORS.income + 'CC',
          borderColor:        CHART_COLORS.income,
          borderWidth:        1,
          borderRadius:       6,
          borderSkipped:      false,
          barPercentage:      0.7,
          categoryPercentage: 0.8
        },
        {
          label:              'Egresos',
          data:               data.map(m => m.expense),
          backgroundColor:    CHART_COLORS.expense + 'CC',
          borderColor:        CHART_COLORS.expense,
          borderWidth:        1,
          borderRadius:       6,
          borderSkipped:      false,
          barPercentage:      0.7,
          categoryPercentage: 0.8
        }
      ]
    },
    options: chartDefaults()
  });
};

/* ── Dashboard 4: Saldo acumulado (Area Chart) ───────────────────────────── */
window.renderAreaChart = function(result) {
  destroyChart('area');
  const ctx = document.getElementById('chart-area');
  if (!ctx) return;

  const opt  = result.scenarios?.optimistic  || [];
  const neu  = result.scenarios?.neutral     || [];
  const pess = result.scenarios?.pessimistic || [];

  // Acumular saldos mes a mes
  const cumulate = (arr) => {
    let acc = 0;
    return arr.map(m => { acc += m.balance; return acc; });
  };

  const labels = neu.map(m => m.month);

  window._charts['area'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label:           'Optimista',
          data:            cumulate(opt),
          borderColor:     CHART_COLORS.optimistic,
          backgroundColor: 'rgba(34,197,94,0.15)',
          fill:            true,
          tension:         0.3,
          pointRadius:     3
        },
        {
          label:           'Neutro',
          data:            cumulate(neu),
          borderColor:     CHART_COLORS.neutral,
          backgroundColor: 'rgba(234,179,8,0.12)',
          fill:            true,
          tension:         0.3,
          pointRadius:     3
        },
        {
          label:           'Pesimista',
          data:            cumulate(pess),
          borderColor:     CHART_COLORS.pessimistic,
          backgroundColor: 'rgba(239,68,68,0.10)',
          fill:            true,
          tension:         0.3,
          pointRadius:     3
        }
      ]
    },
    options: chartDefaults()
  });
};

/* ── Dashboard 5: Composición Donut ─────────────────────────────────────── */
window.renderDonutCharts = function(result) {
  destroyChart('donut-income');
  destroyChart('donut-expense');

  const ctxI = document.getElementById('chart-donut-income');
  const ctxE = document.getElementById('chart-donut-expense');
  if (!ctxI || !ctxE) return;

  const donutOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color:           '#CBD5E1',
          font:            { size: 11, family: 'Inter' },
          padding:         12,
          usePointStyle:   true,
          pointStyleWidth: 8,
          boxWidth:        8
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15,15,20,0.95)',
        borderColor:     'rgba(192,168,130,0.3)',
        borderWidth:     1,
        titleColor:      '#C0A882',
        bodyColor:       '#CBD5E1',
        padding:         12,
        cornerRadius:    8,
        callbacks: {
          label: function(context) {
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const pct   = ((context.parsed / total) * 100).toFixed(1);
            return ` ${context.label}: ${pct}%`;
          }
        }
      }
    }
  };

  // Intentar usar datos históricos desglosados
  const rawData = window.getTableData ? window.getTableData() : {};
  const incomeKeys  = Object.keys(rawData).filter(k => k.startsWith('ingreso-'));
  const expenseKeys = Object.keys(rawData).filter(k => k.startsWith('egreso-'));

  const sumSeries = (keys) =>
    keys.map(k => rawData[k].reduce((a, v) => a + (parseFloat(v) || 0), 0));
  const labelFor  = (keys, prefix) => keys.map(k => k.replace(prefix, ''));

  let incomeLabels, incomeData, expenseLabels, expenseData;

  if (incomeKeys.length > 0) {
    incomeLabels = labelFor(incomeKeys, 'ingreso-');
    incomeData   = sumSeries(incomeKeys);
  } else {
    const neu = result.scenarios?.neutral || [];
    incomeLabels = ['Ingresos totales'];
    incomeData   = [neu.reduce((a, m) => a + m.income, 0)];
  }

  if (expenseKeys.length > 0) {
    expenseLabels = labelFor(expenseKeys, 'egreso-');
    expenseData   = sumSeries(expenseKeys);
  } else {
    const neu = result.scenarios?.neutral || [];
    expenseLabels = ['Egresos totales'];
    expenseData   = [neu.reduce((a, m) => a + m.expense, 0)];
  }

  // Filtrar categorías con valor 0
  const filterZero = (labels, data) => {
    const out = { labels: [], data: [] };
    labels.forEach((l, i) => {
      if (data[i] > 0) { out.labels.push(l); out.data.push(data[i]); }
    });
    return out;
  };

  const fi = filterZero(incomeLabels, incomeData);
  const fe = filterZero(expenseLabels, expenseData);

  window._charts['donut-income'] = new Chart(ctxI, {
    type: 'doughnut',
    data: {
      labels:   fi.labels.length ? fi.labels : ['Sin datos'],
      datasets: [{
        data:            fi.data.length ? fi.data : [1],
        backgroundColor: CHART_COLORS.donut.slice(0, Math.max(fi.labels.length, 1)),
        borderColor:     '#1A1A1A',
        borderWidth:     2,
        hoverOffset:     8
      }]
    },
    options: donutOpts
  });

  window._charts['donut-expense'] = new Chart(ctxE, {
    type: 'doughnut',
    data: {
      labels:   fe.labels.length ? fe.labels : ['Sin datos'],
      datasets: [{
        data:            fe.data.length ? fe.data : [1],
        backgroundColor: CHART_COLORS.donut.slice(0, Math.max(fe.labels.length, 1)),
        borderColor:     '#1A1A1A',
        borderWidth:     2,
        hoverOffset:     8
      }]
    },
    options: donutOpts
  });
};
