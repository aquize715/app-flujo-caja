function getCellStyle(value, type) {
  // Colores base
  const styles = {
    header: {
      fill: { fgColor: { rgb: "2A2000" } },
      font: { bold: true, color: { rgb: "C0A882" } },
      alignment: { horizontal: "center" }
    },
    positive: {
      fill: { fgColor: { rgb: "0A2A0A" } },
      font: { color: { rgb: "4ADE80" } },
      alignment: { horizontal: "right" }
    },
    negative: {
      fill: { fgColor: { rgb: "2A0A0A" } },
      font: { color: { rgb: "F87171" } },
      alignment: { horizontal: "right" }
    },
    neutral: {
      fill: { fgColor: { rgb: "1A1A1A" } },
      font: { color: { rgb: "C0A882" } },
      alignment: { horizontal: "right" }
    },
    title: {
      font: { bold: true, sz: 14, 
               color: { rgb: "C0A882" } },
      fill: { fgColor: { rgb: "1A1400" } }
    },
    month: {
      fill: { fgColor: { rgb: "252525" } },
      font: { bold: true, color: { rgb: "D0D0D0" } },
      alignment: { horizontal: "center" }
    }
  };

  if (type === 'header') return styles.header;
  if (type === 'title') return styles.title;
  if (type === 'month') return styles.month;
  if (typeof value === 'number') {
    if (value > 0) return styles.positive;
    if (value < 0) return styles.negative;
    return styles.neutral;
  }
  return {};
}

function styleSheet(ws, data) {
  if (!ws || !data || data.length === 0) return;

  data.forEach((row, rowIdx) => {
    row.forEach((cell, colIdx) => {
      const cellRef = XLSX.utils.encode_cell({ 
        r: rowIdx, c: colIdx 
      });
      
      if (!ws[cellRef]) return;

      let style;
      if (rowIdx === 0) {
        // Primera fila = headers o título
        style = getCellStyle(cell, 
          colIdx === 0 && rowIdx === 0 ? 
          'title' : 'header'
        );
      } else if (colIdx === 0) {
        // Primera columna = mes o etiqueta
        style = getCellStyle(cell, 'month');
      } else {
        // Resto = valores numéricos
        style = getCellStyle(cell, 'value');
      }

      ws[cellRef].s = style;
    });
  });

  return ws;
}

function generateExcel() {
  const result = window.cashFlowResult;
  
  if (!result) {
    alert('No hay datos para exportar. Completa los pasos primero.');
    return;
  }

  const wb = XLSX.utils.book_new();

  // ========== HOJA 1: RESUMEN ==========
  const summaryData = [
    ['PRONÓSTICO DE FLUJO DE CAJA'],
    [''],
    ['Información general'],
    ['Tipo de uso', result.metadata.type],
    ['Periodo proyectado', result.metadata.period + ' días'],
    ['Meses proyectados', result.metadata.months],
    ['Método utilizado', result.metadata.method],
    ['Fecha de generación', result.metadata.generatedAt],
    [''],
    ['Indicadores clave'],
    ['Saldo promedio proyectado', result.kpis.avgMonthlyBalance],
    ['Saldo máximo proyectado', result.kpis.maxBalance],
    ['Saldo mínimo esperado', result.kpis.minBalance],
    ['Total ingresos proyectados', result.kpis.totalProjectedIncome],
    ['Total egresos proyectados', result.kpis.totalProjectedExpense],
    ['Alerta de riesgo', result.kpis.riskAlert ? 'SÍ' : 'NO'],
    [''],
    ['Generado con: App Pronóstico de Flujo de Caja'],
    ['Universidad Mayor de San Andrés - TIC III 2026'],
    ['Andres Octavio Aquize Arispe'],
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  styleSheet(ws1, summaryData);
  ws1['!cols'] = [{ wch: 30 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'Resumen');

  // ========== HOJA 2: DATOS HISTÓRICOS ==========
  const histHeaders = ['Mes', 'Ingresos', 'Egresos', 'Saldo neto'];
  const histRows = result.historical.map(row => [
    row.month, row.income, row.expense, row.balance
  ]);
  const histData = [histHeaders, ...histRows];
  const ws2 = XLSX.utils.aoa_to_sheet(histData);
  styleSheet(ws2, histData);
  ws2['!cols'] = [
    { wch: 12 }, { wch: 15 }, 
    { wch: 15 }, { wch: 15 }
  ];
  XLSX.utils.book_append_sheet(wb, ws2, 'Datos históricos');

  // ========== HOJAS 3, 4, 5: ESCENARIOS ==========
  const scenarios = [
    { key: 'optimistic',  name: 'Escenario optimista' },
    { key: 'neutral',     name: 'Escenario neutro' },
    { key: 'pessimistic', name: 'Escenario pesimista' },
  ];

  scenarios.forEach(({ key, name }) => {
    const headers = ['Mes', 'Ingresos', 'Egresos', 'Saldo neto'];
    const rows = (result.scenarios[key] || []).map(row => [
      row.month, row.income, row.expense, row.balance
    ]);
    
    const totalsRow = [
      'TOTAL',
      rows.reduce((sum, r) => sum + (r[1] || 0), 0),
      rows.reduce((sum, r) => sum + (r[2] || 0), 0),
      rows.reduce((sum, r) => sum + (r[3] || 0), 0),
    ];

    const scenarioData = [
      headers, 
      ...rows,
      ['', '', '', ''],
      totalsRow
    ];
    
    const ws = XLSX.utils.aoa_to_sheet(scenarioData);
    styleSheet(ws, scenarioData);
    
    ws['!cols'] = [
      { wch: 12 }, { wch: 15 }, 
      { wch: 15 }, { wch: 15 }
    ];
    XLSX.utils.book_append_sheet(wb, ws, name);
  });

  // ========== HOJA 6: COMPARACIÓN ==========
  const compHeaders = [
    'Mes',
    'Optimista - Ingresos', 'Optimista - Egresos', 'Optimista - Saldo',
    'Neutro - Ingresos', 'Neutro - Egresos', 'Neutro - Saldo',
    'Pesimista - Ingresos', 'Pesimista - Egresos', 'Pesimista - Saldo',
  ];

  const maxRows = Math.max(
    (result.scenarios.optimistic || []).length,
    (result.scenarios.neutral || []).length,
    (result.scenarios.pessimistic || []).length
  );

  const compRows = Array.from({ length: maxRows }, (_, i) => {
    const opt = result.scenarios.optimistic?.[i] || {};
    const neu = result.scenarios.neutral?.[i] || {};
    const pes = result.scenarios.pessimistic?.[i] || {};
    return [
      opt.month || neu.month || pes.month || '',
      opt.income || 0, opt.expense || 0, opt.balance || 0,
      neu.income || 0, neu.expense || 0, neu.balance || 0,
      pes.income || 0, pes.expense || 0, pes.balance || 0,
    ];
  });

  const compData = [compHeaders, ...compRows];
  const ws6 = XLSX.utils.aoa_to_sheet(compData);
  styleSheet(ws6, compData);
  ws6['!cols'] = Array(10).fill({ wch: 18 });
  XLSX.utils.book_append_sheet(wb, ws6, 'Comparación');

  // ========== DESCARGA ==========
  const type = result.metadata.type || 'proyeccion';
  const date = result.metadata.generatedAt || new Date().toISOString().split('T')[0];
  const filename = `flujo_caja_${type}_${date}.xlsx`;

  // Usar Blob para evitar redirecciones y habilitar estilos
  const wbout = XLSX.write(wb, { 
    bookType: 'xlsx', 
    type: 'array',
    cellStyles: true
  });
  const blob = new Blob(
    [wbout], 
    { type: 'application/octet-stream' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// Conectar con el botón del Paso 5
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.btn-excel, #btn-excel, [data-action="download-excel"]').forEach(btn => {
    btn.addEventListener('click', generateExcel);
  });
});
