/**
 * js/engine/percentage.js
 * Motor de Porcentaje Fijo.
 * El usuario define un porcentaje de crecimiento o caída mensual compuesto.
 *
 * Escenarios a partir del % ingresado por el usuario:
 *   Optimista  → % ingresado + 15
 *   Neutro     → % ingresado exacto
 *   Pesimista  → % ingresado − 15
 */

function projectPercentage(baseIncome, baseExpense, growthRate, periods) {
  const results = [];
  let income  = baseIncome;
  let expense = baseExpense;
  for (let i = 0; i < periods; i++) {
    income  = income  * (1 + growthRate / 100);
    expense = expense * (1 + growthRate / 100);
    results.push({ income, expense, balance: income - expense });
  }
  return results;
}

/**
 * runPercentageEngine
 * Wrapper que convierte la salida de projectPercentage en el formato
 * { historical, neutral, optimistic, pessimistic } esperado por scenarios.js
 *
 * @param {number} baseIncome
 * @param {number} baseExpense
 * @param {number} growthRate — % ingresado por el usuario
 * @param {number} projPeriods — meses a proyectar
 * @returns {{ historical, neutral, optimistic, pessimistic }}
 */
function runPercentageEngine(baseIncome, baseExpense, growthRate, projPeriods) {
  const toScenario = (gr) =>
    projectPercentage(baseIncome, baseExpense, gr, projPeriods).map((m, i) => ({
      month:   getMonthName(i),
      income:  Math.round(m.income),
      expense: Math.round(m.expense),
      balance: Math.round(m.balance)
    }));

  const historical = [{
    month:   'Actual',
    income:  Math.round(baseIncome),
    expense: Math.round(baseExpense),
    balance: Math.round(baseIncome - baseExpense)
  }];

  return {
    historical,
    neutral:    toScenario(growthRate),
    optimistic: toScenario(growthRate + 15),
    pessimistic:toScenario(growthRate - 15)
  };
}
