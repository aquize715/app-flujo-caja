/**
 * js/engine/linear.js
 * Motor de Regresión Lineal (mínimos cuadrados).
 * Proyecta ingresos y egresos por separado usando la tendencia histórica.
 *
 * Multiplicadores de escenario sobre la proyección neutral:
 *   Optimista  → × 1.12
 *   Neutro     → base
 *   Pesimista  → × 0.88
 */

function linearRegression(data) {
  const n    = data.length;
  const sumX = data.reduce((acc, _, i) => acc + i, 0);
  const sumY = data.reduce((acc, v)    => acc + v, 0);
  const sumXY= data.reduce((acc, v, i) => acc + i * v, 0);
  const sumX2= data.reduce((acc, _, i) => acc + i * i, 0);
  const denom = (n * sumX2 - sumX * sumX);
  const m = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const b = (sumY - m * sumX) / n;
  return { m, b };
}

function projectLinear(data, periods) {
  const { m, b } = linearRegression(data);
  const n = data.length;
  return Array.from({ length: periods }, (_, i) => Math.max(0, m * (n + i) + b));
}

/**
 * runLinearEngine
 * @param {object} rawData   — salida de window.getTableData()
 * @param {number} monthsCount — nº de meses históricos ingresados
 * @param {number} projPeriods — nº de meses a proyectar
 * @returns {{ historical, neutral, optimistic, pessimistic }}
 */
function runLinearEngine(rawData, monthsCount, projPeriods) {
  // Separar series históricas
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

  // Histórico para el objeto resultData
  const historical = histIncome.map((inc, i) => ({
    month:   getMonthName(i),
    income:  Math.round(inc),
    expense: Math.round(histExpense[i]),
    balance: Math.round(inc - histExpense[i])
  }));

  // Proyectar con regresión lineal
  const projIncome  = projectLinear(histIncome,  projPeriods);
  const projExpense = projectLinear(histExpense, projPeriods);

  const offset = monthsCount; // índice para los nombres de meses proyectados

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

    const oInc = inc * 1.12, oExp = exp * 1.12;
    optimistic.push({
      month:   label,
      income:  Math.round(oInc),
      expense: Math.round(oExp / 1.12),   // escenario optimista: mismos costos, mayores ingresos
      balance: Math.round(oInc - exp)
    });

    const pInc = inc * 0.88;
    pessimistic.push({
      month:   label,
      income:  Math.round(pInc),
      expense: Math.round(exp),
      balance: Math.round(pInc - exp)
    });
  }

  return { historical, neutral, optimistic, pessimistic };
}
