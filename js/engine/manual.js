/**
 * js/engine/manual.js
 * Motor para el método "Ingreso manual".
 * Recibe los datos leídos de la tabla (objeto rawData) y el número de meses,
 * y devuelve un array de datos históricos ya separados por mes con los 3 escenarios.
 *
 * Multiplicadores:
 *   Optimista  → ingresos × 1.10, egresos × 0.95
 *   Neutro     → valores tal cual ingresados
 *   Pesimista  → ingresos × 0.90, egresos × 1.10
 */

function runManualEngine(rawData, monthsCount) {
  // rawData es el objeto que devuelve window.getTableData():
  // { "ingreso-Salario principal": ["1000","1200","1100"], "egreso-Alquiler": ["600","600","600"], ... }

  // Suma ingresos y egresos por cada mes
  const monthlyIncome  = Array(monthsCount).fill(0);
  const monthlyExpense = Array(monthsCount).fill(0);

  for (const [key, values] of Object.entries(rawData)) {
    const isIngreso = key.startsWith('ingreso-');
    values.forEach((val, idx) => {
      const num = parseFloat(val) || 0;
      if (isIngreso) {
        monthlyIncome[idx]  += num;
      } else {
        monthlyExpense[idx] += num;
      }
    });
  }

  // Construir arrays de escenarios
  const neutral    = [];
  const optimistic = [];
  const pessimistic = [];

  for (let m = 0; m < monthsCount; m++) {
    const inc  = monthlyIncome[m];
    const exp  = monthlyExpense[m];
    const label = getMonthName(m);   // helper de config.js

    neutral.push({
      month:   label,
      income:  Math.round(inc),
      expense: Math.round(exp),
      balance: Math.round(inc - exp)
    });

    const oInc  = inc  * 1.10;
    const oExp  = exp  * 0.95;
    optimistic.push({
      month:   label,
      income:  Math.round(oInc),
      expense: Math.round(oExp),
      balance: Math.round(oInc - oExp)
    });

    const pInc  = inc  * 0.90;
    const pExp  = exp  * 1.10;
    pessimistic.push({
      month:   label,
      income:  Math.round(pInc),
      expense: Math.round(pExp),
      balance: Math.round(pInc - pExp)
    });
  }

  return { historical: neutral, neutral, optimistic, pessimistic };
}
