/**
 * js/engine/holtwinters.js
 * Motor de Holt-Winters (suavizado doble: nivel + tendencia).
 * Proyecta ingresos y egresos por separado.
 *
 * Multiplicadores de escenario:
 *   Optimista  → proyección × 1.15
 *   Neutro     → proyección base
 *   Pesimista  → proyección × 0.85
 */

function holtWinters(data, alpha = 0.3, beta = 0.1) {
  if (data.length < 2) {
    return { level: data[0] || 0, trend: 0 };
  }
  let level = data[0];
  let trend = data[1] - data[0];
  for (let i = 1; i < data.length; i++) {
    const prevLevel = level;
    level = alpha * data[i] + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
  }
  return { level, trend };
}

function projectHoltWinters(data, periods, alpha = 0.3, beta = 0.1) {
  const { level, trend } = holtWinters(data, alpha, beta);
  return Array.from({ length: periods }, (_, i) => Math.max(0, level + (i + 1) * trend));
}

/**
 * runHoltWintersEngine
 * @param {object} rawData     — salida de window.getTableData()
 * @param {number} monthsCount — nº de meses históricos
 * @param {number} projPeriods — nº de meses a proyectar
 * @returns {{ historical, neutral, optimistic, pessimistic }}
 */
function runHoltWintersEngine(rawData, monthsCount, projPeriods) {
  const histIncome  = Array(monthsCount).fill(0);
  const histExpense = Array(monthsCount).fill(0);

  for (const [key, values] of Object.entries(rawData)) {
    const isIngreso = key.startsWith('ingreso-');
    values.forEach((val, idx) => {
      const num = parseFloat(val) || 0;
      if (isIngreso) histIncome[idx]  += num;
      else           histExpense[idx] += num;
    });
  }

  // Histórico
  const historical = histIncome.map((inc, i) => ({
    month:   getMonthName(i),
    income:  Math.round(inc),
    expense: Math.round(histExpense[i]),
    balance: Math.round(inc - histExpense[i])
  }));

  // Proyecciones base
  const projIncome  = projectHoltWinters(histIncome,  projPeriods);
  const projExpense = projectHoltWinters(histExpense, projPeriods);
  const offset = monthsCount;

  const neutral    = [];
  const optimistic = [];
  const pessimistic = [];

  for (let i = 0; i < projPeriods; i++) {
    const inc   = projIncome[i];
    const exp   = projExpense[i];
    const label = getMonthName(offset + i);

    neutral.push({
      month:   label,
      income:  Math.round(inc),
      expense: Math.round(exp),
      balance: Math.round(inc - exp)
    });

    // Optimista: ingresos × 1.15, egresos sin cambio (menor costo relativo)
    const oInc = inc * 1.15;
    optimistic.push({
      month:   label,
      income:  Math.round(oInc),
      expense: Math.round(exp),
      balance: Math.round(oInc - exp)
    });

    // Pesimista: ingresos × 0.85, egresos sin cambio
    const pInc = inc * 0.85;
    pessimistic.push({
      month:   label,
      income:  Math.round(pInc),
      expense: Math.round(exp),
      balance: Math.round(pInc - exp)
    });
  }

  return { historical, neutral, optimistic, pessimistic };
}
