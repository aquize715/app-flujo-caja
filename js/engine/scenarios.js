/**
 * js/engine/scenarios.js
 * Función central del motor de cálculo.
 *
 * generateScenarios(params) → window.cashFlowResult (resultData estandarizado)
 *
 * params: {
 *   rawData     : object  — salida de window.getTableData()
 *   method      : string  — 'manual' | 'lineal' | 'exponencial' | 'holtwinters' | 'porcentaje'
 *   type        : string  — tipo de uso (domestico, comercial, etc.)
 *   period      : number  — días proyectados (30, 60, 90, ...)
 *   monthsCount : number  — nº de meses históricos en la tabla
 *   // Para método porcentaje:
 *   baseIncome  : number
 *   baseExpense : number
 *   baseBalance : number
 *   growthRate  : number
 * }
 */

function generateScenarios(params) {
  const { rawData, method, type, period, monthsCount } = params;
  const projPeriods = Math.round(period / 30);   // días → meses a proyectar

  let historical  = [];
  let neutral     = [];
  let optimistic  = [];
  let pessimistic = [];

  // ── Delegar al engine correspondiente ──────────────────────────────────────
  if (method === 'manual') {
    const r = runManualEngine(rawData, monthsCount);
    historical  = r.historical;
    neutral     = r.neutral;
    optimistic  = r.optimistic;
    pessimistic = r.pessimistic;

  } else if (method === 'lineal') {
    const r = runLinearEngine(rawData, monthsCount, projPeriods);
    historical  = r.historical;
    neutral     = r.neutral;
    optimistic  = r.optimistic;
    pessimistic = r.pessimistic;

  } else if (method === 'exponencial') {
    const r = runExponentialEngine(rawData, monthsCount, projPeriods);
    historical  = r.historical;
    neutral     = r.neutral;
    optimistic  = r.optimistic;
    pessimistic = r.pessimistic;

  } else if (method === 'holtwinters') {
    const r = runHoltWintersEngine(rawData, monthsCount, projPeriods);
    historical  = r.historical;
    neutral     = r.neutral;
    optimistic  = r.optimistic;
    pessimistic = r.pessimistic;

  } else if (method === 'porcentaje') {
    const { baseIncome, baseExpense, growthRate } = params;
    const r = runPercentageEngine(baseIncome, baseExpense, growthRate, projPeriods);
    historical  = r.historical;
    neutral     = r.neutral;
    optimistic  = r.optimistic;
    pessimistic = r.pessimistic;
  }

  // Filtrar filas donde income o expense sean NaN o nulos (Bug 1)
  const cleanData = (arr) => arr.filter(row => 
    !isNaN(row.income) && 
    !isNaN(row.expense) && 
    row.income !== null && 
    row.expense !== null
  );

  historical  = cleanData(historical);
  neutral     = cleanData(neutral);
  optimistic  = cleanData(optimistic);
  pessimistic = cleanData(pessimistic);

  // ── Calcular KPIs sobre el escenario neutro ─────────────────────────────────
  const balances = neutral.map(m => m.balance);
  const avgMonthlyBalance     = balances.length ? Math.round(balances.reduce((a, b) => a + b, 0) / balances.length) : 0;
  const totalProjectedIncome  = neutral.reduce((a, m) => a + m.income,  0);
  const totalProjectedExpense = neutral.reduce((a, m) => a + m.expense, 0);

  // minBalance y maxBalance del escenario pesimista (rango de riesgo real)
  const pessBalances = pessimistic.map(m => m.balance);
  const minBalance   = pessBalances.length ? Math.min(...pessBalances) : 0;
  const maxBalance   = optimistic.length  ? Math.max(...optimistic.map(m => m.balance)) : 0;
  const riskAlert    = pessBalances.some(b => b < 0);

  // ── Construir objeto resultData ─────────────────────────────────────────────
  const resultData = {
    metadata: {
      type,
      period,
      months:      projPeriods,
      method,
      generatedAt: new Date().toISOString().split('T')[0]
    },
    historical,
    scenarios: {
      optimistic,
      neutral,
      pessimistic
    },
    kpis: {
      avgMonthlyBalance,
      minBalance,
      maxBalance,
      totalProjectedIncome,
      totalProjectedExpense,
      riskAlert
    }
  };

  return resultData;
}
