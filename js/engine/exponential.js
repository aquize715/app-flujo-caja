/**
 * js/engine/exponential.js
 * Motor de Suavizado Exponencial Simple (SES).
 * Proyecta ingresos y egresos por separado usando el nivel suavizado.
 *
 * Multiplicadores de escenario sobre la proyección neutral:
 *   Optimista  → × 1.10
 *   Neutro     → base
 *   Pesimista  → × 0.90
 */

function projectExponential(data, periods, alpha = 0.3) {
  if (data.length === 0) return Array(periods).fill(0);
  let smoothed = data[0];
  for (let i = 1; i < data.length; i++) {
    smoothed = alpha * data[i] + (1 - alpha) * smoothed;
  }
  return Array(periods).fill(Math.max(0, smoothed));
}

/**
 * runExponentialEngine
 * @param {object} rawData     — salida de window.getTableData()
 * @param {number} monthsCount — nº de meses históricos
 * @param {number} projPeriods — nº de meses a proyectar
 * @returns {{ historical, neutral, optimistic, pessimistic }}
 */
function runExponentialEngine(rawData, monthsCount, projPeriods) {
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

  const historical = histIncome.map((inc, i) => ({
    month:   getMonthName(i),
    income:  Math.round(inc),
    expense: Math.round(histExpense[i]),
    balance: Math.round(inc - histExpense[i])
  }));

  const projIncome  = projectExponential(histIncome,  projPeriods);
  const projExpense = projectExponential(histExpense, projPeriods);
  const offset = monthsCount;

  const neutral    = [];
  const optimistic = [];
  const pessimistic = [];

  for (let i = 0; i < projPeriods; i++) {
    const inc  = projIncome[i];
    const exp  = projExpense[i];
    const label = getMonthName(offset + i);

    neutral.push({
      month:   label,
      income:  Math.round(inc),
      expense: Math.round(exp),
      balance: Math.round(inc - exp)
    });

    const oInc = inc * 1.10;
    optimistic.push({
      month:   label,
      income:  Math.round(oInc),
      expense: Math.round(exp),
      balance: Math.round(oInc - exp)
    });

    const pInc = inc * 0.90;
    pessimistic.push({
      month:   label,
      income:  Math.round(pInc),
      expense: Math.round(exp),
      balance: Math.round(pInc - exp)
    });
  }

  return { historical, neutral, optimistic, pessimistic };
}
