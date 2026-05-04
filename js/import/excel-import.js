function initExcelImport() {
  const input = document.getElementById('excel-file-input');
  const dropzone = document.getElementById('excel-dropzone');
  const templateBtn = document.getElementById('download-template');

  if (!input || !dropzone) return;

  // Drag & drop
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('dragover');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('dragover');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) processExcelFile(file);
  });

  // Click para seleccionar archivo
  input.addEventListener('change', (e) => {
    if (e.target.files[0]) processExcelFile(e.target.files[0]);
  });
  dropzone.addEventListener('click', (e) => {
    if (e.target !== input) input.click();
  });

  // Botón plantilla
  if (templateBtn) {
    templateBtn.addEventListener('click', downloadTemplate);
  }
}

function processExcelFile(file) {
  // Validar extensión
  if (!file.name.match(/\.(xlsx|xls)$/i)) {
    showImportError('Formato no válido. Solo se aceptan archivos .xlsx o .xls');
    return;
  }

  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json(sheet, { 
        header: 1,
        defval: ''
      });
      showExcelPreview(json);
    } catch (err) {
      showImportError('Error al leer el archivo. Verifica que sea un Excel válido.');
    }
  };
  reader.readAsArrayBuffer(file);
}

function showExcelPreview(data) {
  const result = processImportedData(data);
  if (!result) return;

  const preview = document.getElementById('excel-preview');
  const actions = document.getElementById('excel-actions');
  if (!preview || !actions) return;

  const { incomeRows, expenseRows, monthCount } = result;
  const totalRows = incomeRows.length + expenseRows.length;

  let html = `
    <div style="margin-bottom:16px;">
      <h4 style="color:var(--color-copper);
                 margin-bottom:8px;">
        Vista previa
      </h4>
      <div style="display:flex;gap:16px;
                  margin-bottom:12px;font-size:12px;">
        <span style="color:#4ADE80;">
          ✅ ${incomeRows.length} categorías de ingresos
        </span>
        <span style="color:#F87171;">
          ✅ ${expenseRows.length} categorías de egresos
        </span>
        <span style="color:var(--color-text-muted);">
          📅 ${monthCount} meses
        </span>
      </div>
    </div>
    <div style="padding:10px 14px;
      background:#1A1A0A;
      border:1px solid #D4A843;
      border-left:3px solid #D4A843;
      border-radius:8px;
      font-size:12px;
      color:#D4A843;
      margin:12px 0;">
      📅 Se detectaron <strong>${monthCount} 
      mes(es)</strong> con datos reales. 
      Las columnas vacías fueron ignoradas.
      La proyección se calculará desde 
      el último mes detectado.
    </div>
    <div style="overflow-x:auto;max-height:200px;
                overflow-y:auto;">
      <table class="preview-table">
        <tr>
          <th>Tipo</th>
          <th>Categoría</th>`;
  
  for (let i = 1; i <= monthCount; i++) {
    html += `<th>Mes ${i}</th>`;
  }
  html += '</tr>';

  [...incomeRows, ...expenseRows]
    .slice(0, 10)
    .forEach((row, idx) => {
      const isIncome = idx < incomeRows.length;
      const color = isIncome ? '#4ADE80' : '#F87171';
      const tipo = isIncome ? 'Ingreso' : 'Egreso';
      html += `<tr>
        <td style="color:${color};">${tipo}</td>
        <td>${row.category}</td>`;
      row.values.forEach(v => {
        html += `<td>${v || ''}</td>`;
      });
      html += '</tr>';
    });

  if (totalRows > 10) {
    html += `<tr><td colspan="${monthCount + 2}" 
      style="text-align:center;color:var(--color-text-muted);
             font-size:11px;padding:8px;">
      ... y ${totalRows - 10} filas más
    </td></tr>`;
  }

  html += '</table></div>';

  preview.innerHTML = html;
  preview.classList.remove('hidden');
  actions.classList.remove('hidden');
  window.pendingImportData = data;
}

document.getElementById('confirm-excel')
  ?.addEventListener('click', () => {
    if (!window.pendingImportData) return;
    const result = processImportedData(
      window.pendingImportData
    );
    if (!result) return;
    
    // Guardar datos importados
    window.importedTableData = result;
    
    // Notificar a app.js
    document.dispatchEvent(
      new CustomEvent('excelDataImported', { 
        detail: result 
      })
    );
    
    // Cambiar a pestaña manual
    const manualTab = document.querySelector(
      '[data-tab="manual"]'
    );
    if (manualTab) manualTab.click();
    
    // Mostrar confirmación
    showImportSuccess(
      `✅ ${result.incomeRows.length + result.expenseRows.length} categorías importadas correctamente`
    );
  });

function showImportError(msg) {
  const status = document.getElementById('excel-status') ||
    document.createElement('div');
  status.id = 'excel-status';
  status.style.cssText = `
    padding: 10px 14px;
    background: #2A0A0A;
    border: 1px solid #F87171;
    border-left: 3px solid #F87171;
    border-radius: 8px;
    font-size: 12px;
    color: #F87171;
    margin-top: 12px;
  `;
  status.textContent = msg;
  const dropzone = document.getElementById('excel-dropzone');
  if (dropzone && !document.getElementById('excel-status')) {
    dropzone.parentNode.insertBefore(
      status, dropzone.nextSibling
    );
  }
}

function showImportSuccess(msg) {
  const status = document.getElementById('excel-status') ||
    document.createElement('div');
  status.id = 'excel-status';
  status.style.cssText = `
    padding: 10px 14px;
    background: #0A2A0A;
    border: 1px solid #4ADE80;
    border-left: 3px solid #4ADE80;
    border-radius: 8px;
    font-size: 12px;
    color: #4ADE80;
    margin-top: 12px;
  `;
  status.textContent = msg;
  const dropzone = document.getElementById('excel-dropzone');
  if (dropzone && !document.getElementById('excel-status')) {
    dropzone.parentNode.insertBefore(
      status, dropzone.nextSibling
    );
  }
}

function downloadTemplate() {
  const type = window.selectedUsageType || 
               state?.selections?.type || 
               'domestico';

  const config = APP_CONFIG?.categories?.[type];
  if (!config) {
    alert('Selecciona primero el tipo de uso en el Paso 1');
    return;
  }

  // 3 meses base + 3 extra opcionales
  const headers = [
    'Tipo', 'Categoría',
    'Mes 1', 'Mes 2', 'Mes 3',
    'Mes 4 (opcional)', 
    'Mes 5 (opcional)', 
    'Mes 6 (opcional)'
  ];

  const emptyMonths = ['', '', '', '', '', ''];
  const rows = [headers];

  config.ingresos.forEach(cat => {
    rows.push(['Ingreso', cat, ...emptyMonths]);
  });

  rows.push(Array(8).fill(''));

  config.egresos.forEach(cat => {
    rows.push(['Egreso', cat, ...emptyMonths]);
  });

  rows.push(Array(8).fill(''));
  rows.push([
    '', '--- Añade tus categorías aquí ---',
    '', '', '', '', '', ''
  ]);

  for (let i = 0; i < 10; i++) {
    rows.push(['Ingreso', '', ...emptyMonths]);
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 12 }, { wch: 35 },
    { wch: 12 }, { wch: 12 }, { wch: 12 },
    { wch: 16 }, { wch: 16 }, { wch: 16 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Flujo de Caja');

  const instrucciones = [
    ['INSTRUCCIONES DE USO'],
    [''],
    ['La plantilla tiene 3 meses obligatorios y 3 opcionales.'],
    ['Si tienes más de 3 meses de datos, llena las columnas opcionales.'],
    ['Si tienes menos de 3 meses, llena solo los que tengas.'],
    ['Las columnas vacías se ignoran automáticamente.'],
    [''],
    ['1. Columna TIPO: escribe "Ingreso" o "Egreso"'],
    ['2. Columna CATEGORÍA: nombre de la categoría'],
    ['3. Columnas de meses: ingresa valores positivos'],
    ['4. NO modifiques la fila 1 (encabezados)'],
    ['5. Puedes añadir categorías en la sección personalizada'],
    ['6. Guarda y sube el archivo en la app'],
  ];
  const wsInstr = XLSX.utils.aoa_to_sheet(instrucciones);
  wsInstr['!cols'] = [{ wch: 65 }];
  XLSX.utils.book_append_sheet(wb, wsInstr, 'Instrucciones');

  // En lugar de XLSX.writeFile() directo usar Blob
  const wbout = XLSX.write(wb, { 
    bookType: 'xlsx', 
    type: 'array' 
  });
  const blob = new Blob(
    [wbout], 
    { type: 'application/octet-stream' }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `plantilla_flujo_caja_${type}.xlsx`;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

function processImportedData(data) {
  if (!data || data.length < 2) return null;
  
  const headers = data[0].map(h => 
    h?.toString().toLowerCase().trim()
  );
  
  const tipoIdx = headers.findIndex(h => 
    h === 'tipo' || h === 'type'
  );
  const catIdx = headers.findIndex(h => 
    h === 'categoría' || h === 'categoria' || 
    h === 'category'
  );
  
  if (tipoIdx === -1 || catIdx === -1) {
    showImportError('El archivo no tiene las columnas "Tipo" y "Categoría". Descarga la plantilla y úsala como base.');
    return null;
  }

  const monthCount = headers.length - catIdx - 1;
  const incomeRows = [];
  const expenseRows = [];

  data.slice(1).forEach(row => {
    const tipo = row[tipoIdx]?.toString()
      .toLowerCase().trim();
    const cat = row[catIdx]?.toString().trim();
    
    if (!cat || cat.startsWith('---')) return;
    
    const values = Array.from(
      { length: monthCount }, 
      (_, i) => parseFloat(row[catIdx + 1 + i]) || 0
    );

    if (tipo === 'ingreso') {
      incomeRows.push({ category: cat, values });
    } else if (tipo === 'egreso') {
      expenseRows.push({ category: cat, values });
    }
  });

  const allRows = [...incomeRows, ...expenseRows];
  let activeMonths = 0;

  for (let m = monthCount - 1; m >= 0; m--) {
    const hasData = allRows.some(row => 
      row.values[m] && 
      parseFloat(row.values[m]) !== 0
    );
    if (hasData) {
      activeMonths = m + 1;
      break;
    }
  }

  // Mínimo 1 mes activo
  activeMonths = Math.max(1, activeMonths);

  // Recortar a meses con datos reales
  const trimmedIncome = incomeRows.map(row => ({
    ...row,
    values: row.values.slice(0, activeMonths)
  }));
  const trimmedExpense = expenseRows.map(row => ({
    ...row,
    values: row.values.slice(0, activeMonths)
  }));

  return {
    incomeRows: trimmedIncome,
    expenseRows: trimmedExpense,
    monthCount: activeMonths
  };
}

// initExcelImport is called from app.js when starting Step 4
// document.addEventListener('DOMContentLoaded', initExcelImport);
