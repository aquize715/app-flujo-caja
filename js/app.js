document.addEventListener('DOMContentLoaded', () => {
  // Estado de la aplicación
  const state = {
    currentStep: 1,
    selections: {
      type: null,
      period: null,
      method: null
    },
    tableData: {
      monthsCount: 3,
      customCategories: {
        ingresos: [],
        egresos: []
      }
    }
  };

  // Inicialización de UI
  initNavigation();
  initSelectionCards();
  initRestart();
  initStep4Controls();

  function initNavigation() {
    // Configurar botones "Continuar"
    for (let i = 1; i <= 4; i++) {
      const btnNext = document.getElementById(`btn-next-${i}`);
      if (btnNext) {
        btnNext.addEventListener('click', () => {
          if (i === 4) {
            if (handleStep4Completion()) {
              goToStep(i + 1);
            }
            return;
          }
          goToStep(i + 1);
        });
      }
    }

    // Botones específicos del formulario de porcentaje
    const btnContinuePercent = document.getElementById('continue-from-percent');
    if (btnContinuePercent) {
      btnContinuePercent.addEventListener('click', () => {
        if (handleStep4Completion()) {
          goToStep(5);
        }
      });
    }

    const btnBackPercent = document.getElementById('back-from-percent');
    if (btnBackPercent) {
      btnBackPercent.addEventListener('click', () => goToStep(3));
    }

    // Configurar botones "Atrás"
    for (let i = 2; i <= 4; i++) {
      const btnBack = document.getElementById(`btn-back-${i}`);
      if (btnBack) {
        btnBack.addEventListener('click', () => goToStep(i - 1));
      }
    }
  }

  function initSelectionCards() {
    setupCardsForStep(1, 'type');
    setupCardsForStep(2, 'period');
    setupCardsForStep(3, 'method');
  }

  function setupCardsForStep(stepNum, stateKey) {
    const stepEl = document.getElementById(`step-${stepNum}`);
    const cards = stepEl.querySelectorAll('.selection-card');
    const btnNext = document.getElementById(`btn-next-${stepNum}`);

    cards.forEach(card => {
      card.addEventListener('click', () => {
        // Deseleccionar todas
        cards.forEach(c => c.classList.remove('selected'));
        // Seleccionar la actual
        card.classList.add('selected');
        // Guardar estado
        state.selections[stateKey] = card.dataset.value;
        if (stateKey === 'type') {
          window.selectedUsageType = card.dataset.value;
        }
        
        // BUG 1: Reset columns and custom categories when changing type
        if (stateKey === 'type') {
          state.tableData = {
            monthsCount: 3,
            customCategories: {
              ingresos: [],
              egresos: []
            }
          };
        }

        // Habilitar botón "Continuar"
        if (btnNext) btnNext.disabled = false;
      });
    });
  }

  function initRestart() {
    // Escuchar el botón de reinicio (Paso 1) y el botón de "Nueva proyección" (Paso 5)
    document.querySelectorAll(
      '.btn-new, #btn-new, [data-action="new-projection"]'
    ).forEach(btn => {
      btn.addEventListener('click', () => {

        // 1. Destruir todas las instancias de Chart.js
        if (window.chartInstances) {
          Object.entries(window.chartInstances).forEach(
            ([key, chart]) => {
              if (chart && typeof chart.destroy === 'function') {
                chart.destroy();
              }
              window.chartInstances[key] = null;
            }
          );
          window.chartInstances = {};
        }

        // Destruir cualquier chart registrado en Chart.js
        if (window.Chart) {
          Object.keys(Chart.instances || {}).forEach(key => {
            const chart = Chart.instances[key];
            if (chart && typeof chart.destroy === 'function') {
              chart.destroy();
            }
          });
        }

        // 2. Eliminar todos los canvas del DOM excepto estructura base
        document.querySelectorAll('canvas').forEach(canvas => {
          if (canvas.closest('#step-5')) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
            canvas.height = 0;
            canvas.style.height = '0';
            canvas.style.display = 'none';
          }
        });

        // 2.5 Eliminar tooltips y overlays de Chart.js
        document.querySelectorAll(
          '.chartjs-tooltip, .chartjs-size-monitor, ' +
          '[class*="chartjs"]'
        ).forEach(el => {
          if (!el.closest('#step-5')) {
            el.remove();
          }
        });

        // Forzar altura del app-main a auto
        const appMain = document.getElementById('app-main');
        if (appMain) {
          appMain.style.height = 'auto';
          appMain.style.minHeight = 'auto';
          appMain.style.overflow = 'visible';
        }

        // Forzar que solo el paso activo sea visible
        document.querySelectorAll('.step').forEach(step => {
          if (!step.classList.contains('active')) {
            step.style.height = '0';
            step.style.minHeight = '0';
            step.style.overflow = 'hidden';
            step.style.position = 'absolute';
            step.style.visibility = 'hidden';
          }
        });

        // 3. Resetear carrusel al slide 1
        if (typeof goToSlide === 'function') {
          goToSlide(0);
        }
        const track = document.querySelector('.carousel-track');
        if (track) track.style.transform = 'translateX(0)';

        // 4. Resetear todos los datos globales
        window.cashFlowResult = null;
        window.selectedUsageType = null;
        window.selectedPeriod = null;
        window.selectedMethod = null;
        window.importedTableData = null;
        window.pendingImportData = null;

        // 5. Resetear estado interno
        if (typeof state !== 'undefined') {
          state.selections = {};
          state.tableData = {
            monthsCount: 3,
            customCategories: { ingresos: [], egresos: [] },
            values: {}
          };
          state.importedRows = null;
        }

        // 6. Limpiar selecciones visuales
        document.querySelectorAll('.selected, .sel-card.selected')
          .forEach(el => el.classList.remove('selected'));

        // 7. Limpiar contenido del Paso 5
        const slide1 = document.getElementById('slide-1');
        if (slide1) {
          const kpiGrid = slide1.querySelector('.kpi-grid');
          if (kpiGrid) kpiGrid.innerHTML = '';
        }

        // 8. Deshabilitar botón continuar del Paso 1
        const continueBtn = document.querySelector(
          '#step-1 .btn-continue, #step-1 button[data-action="next"], #btn-next-1'
        );
        if (continueBtn) continueBtn.disabled = true;

        // 9. Limpiar contenido de slides (elimina altura residual del DOM)
        document.querySelectorAll('.slide').forEach(s => {
          s.innerHTML = '';
        });

        // 10. Ocultar Paso 5 y carousel antes de navegar
        const step5 = document.getElementById('step-5');
        if (step5) {
          step5.classList.remove('active');
          step5.style.display = 'none';
          step5.style.height = '0';
          step5.style.overflow = 'hidden';
          step5.style.minHeight = '0';
        }

        const carousel = document.querySelector('.dashboard-carousel');
        if (carousel) {
          carousel.style.display = 'none';
          carousel.style.height = '0';
          carousel.style.minHeight = '0';
        }

        // 11. Volver al Paso 1
        goToStep(1);

        // 12. Scroll al tope
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function goToStep(newStep) {
    if (newStep < 1 || newStep > 5) return;

    // Si el destino NO es el paso 5, asegurar que esté oculto
    // ANTES del loop (elimina la race condition con initRestart)
    if (newStep !== 5) {
      const s5 = document.getElementById('step-5');
      if (s5) {
        s5.classList.remove('active');
        s5.style.display   = 'none';
        s5.style.height    = '0';
        s5.style.overflow  = 'hidden';
        s5.style.minHeight = '0';
      }
    }

    // Restaurar estilos de los pasos activos/destino
    document.querySelectorAll('.step').forEach(step => {
      // Nunca restaurar step-5 si el destino no es el paso 5
      if (step.id === 'step-5' && newStep !== 5) return;
      step.style.height     = '';
      step.style.minHeight  = '';
      step.style.overflow   = '';
      step.style.position   = '';
      step.style.visibility = '';
      step.style.display    = '';
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (newStep === 4) {
      prepareStep4();
    }

    if (newStep === 5 && typeof window.initDashboards === 'function') {
      const step5 = document.getElementById('step-5');
      if (step5) {
        step5.style.display = '';
        step5.style.height = '';
        step5.style.overflow = '';
        step5.style.minHeight = '';
      }

      const carousel = document.querySelector(
        '.dashboard-carousel'
      );
      if (carousel) {
        carousel.style.display = '';
        carousel.style.height = '';
        carousel.style.minHeight = '';
      }

      // Pequeño delay para que el DOM del paso esté activo antes de renderizar
      setTimeout(() => window.initDashboards(), 50);
    }

    const currentEl = document.getElementById(`step-${state.currentStep}`);
    const newEl = document.getElementById(`step-${newStep}`);
    
    // Animación y clases
    currentEl.classList.remove('active');
    
    // Forzar reflow para que la animación aplique bien
    void newEl.offsetWidth; 
    
    newEl.classList.add('active');

    // Actualizar indicador
    updateStepIndicator(newStep);

    state.currentStep = newStep;
    
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 350);
  }

  function updateStepIndicator(currentStep) {
    // Puntos
    document.querySelectorAll('.step-dot').forEach((dot, index) => {
      const stepNum = index + 1;
      dot.classList.remove('active', 'completed');
      
      if (stepNum === currentStep) {
        dot.classList.add('active');
      } else if (stepNum < currentStep) {
        dot.classList.add('completed');
        dot.innerHTML = '✓';
      } else {
        dot.innerHTML = stepNum;
      }
    });

    // Líneas
    document.querySelectorAll('.step-line').forEach((line, index) => {
      line.classList.remove('completed');
      if (index + 1 < currentStep) {
        line.classList.add('completed');
      }
    });
  }

  // --- Lógica del Paso 4 ---

  function initStep4Controls() {
    const growthRate    = document.getElementById('growth-rate');
    const growthPreview = document.getElementById('growth-preview');
    
    if (growthRate) {
      growthRate.addEventListener('input', (e) => {
        const gr       = parseFloat(e.target.value) || 0;
        const projMths = Math.round((parseInt(state.selections.period, 10) || 90) / 30);
        
        if (growthPreview) {
          growthPreview.textContent = `${gr > 0 ? '+' : ''}${gr}%`;
        }

        // Preview dinámico del impacto
        const baseInc  = parseFloat(document.getElementById('percent-income').value) || 0;
        const preview  = document.getElementById('percent-preview');
        if (preview && baseInc > 0) {
          const projected = Math.round(baseInc * Math.pow(1 + gr / 100, projMths));
          preview.textContent =
            `Con este porcentaje, tus ingresos pasarán de ${baseInc.toLocaleString('es-BO')} a ${projected.toLocaleString('es-BO')} en el mes ${projMths}.`;
          preview.style.display = 'block';
        } else if (preview) {
          preview.style.display = 'none';
        }
      });

      // También recalcular preview si cambia el campo de ingreso
      const percentIncome = document.getElementById('percent-income');
      if (percentIncome) {
        percentIncome.addEventListener('input', () => {
          growthRate.dispatchEvent(new Event('input'));
        });
      }
    }

    // El botón ha sido eliminado y migrado a la función global addMonth
  }

  function prepareStep4() {
    const importTabsContainer = document.getElementById('import-tabs-container');
    const percentContainer = document.getElementById('form-percentage-container');
    const globalActions = document.querySelector('#step-4 .step-actions:last-child');
    hideError();

    if (state.selections.method === 'porcentaje') {
      if (importTabsContainer) importTabsContainer.style.display = 'none';
      percentContainer.style.display = 'block';
      if (globalActions) globalActions.style.display = 'none';
    } else {
      percentContainer.style.display = 'none';
      if (importTabsContainer) importTabsContainer.style.display = 'block';
      if (globalActions) globalActions.style.display = 'flex';
      renderTable();
      
      // Mostrar advertencia si es método algorítmico y hay pocos meses
      if (['lineal', 'exponencial', 'holtwinters'].includes(state.selections.method) && state.tableData.monthsCount < 6) {
        showError('Nota: Los algoritmos de predicción son más precisos con al menos 6 meses de datos históricos. Puede añadir más meses usando el botón "+ Añadir mes histórico".', 'warning');
      }
    }

    // Inicializar importación Excel
    if (typeof initExcelImport === 'function') {
      initExcelImport();
    }
  }

  function handleStep4Completion() {
    if (!validateStep4()) return false;

    // ── Ejecutar motor de cálculo ───────────────────────────────
    const rawData = window.getTableData();
    const method  = state.selections.method;
    const params  = {
      rawData,
      method,
      type:        state.selections.type,
      period:      parseInt(state.selections.period, 10) || 90,
      monthsCount: state.tableData.monthsCount
    };

    // Parámetros extra para método porcentaje
    if (method === 'porcentaje') {
      params.baseIncome  = parseFloat(document.getElementById('percent-income').value)  || 0;
      params.baseExpense = parseFloat(document.getElementById('percent-expense').value) || 0;
      params.baseBalance = parseFloat(document.getElementById('percent-balance').value) || 0;
      params.growthRate  = parseFloat(document.getElementById('growth-rate').value)     || 0;
    }

    const result = generateScenarios(params);
    window.cashFlowResult = result;
    console.log('✅ cashFlowResult generado:', result);
    return true;
  }

  function renderTable() {
    const thead = document.getElementById('table-header-row');
    const tbody = document.getElementById('table-body');
    const type = state.selections.type;
    
    if (!type || !APP_CONFIG.categories[type]) return;

    // Actualizar columnas
    let headHTML = '<th>Categoría</th>';
    for (let m = 1; m <= state.tableData.monthsCount; m++) {
      let deleteBtn = m > 3 ? `<button class="btn-remove-month" onclick="removeMonth(${m})" title="Eliminar mes">&times;</button>` : '';
      headHTML += `<th>Mes ${m} ${deleteBtn}</th>`;
    }
    headHTML += `<th class="th-add-month" onclick="addMonth()" title="Añadir mes">+</th>`;
    headHTML += '<th style="width: 40px;"></th>';
    thead.innerHTML = headHTML;

    // Actualizar filas
    let bodyHTML = '';
    
    const renderCategoryGroup = (title, categories, customCats, cssClass) => {
      bodyHTML += `<tr><td colspan="${state.tableData.monthsCount + 3}" class="cat-header">${title}</td></tr>`;
      
      const allCats = [...categories];
      
      allCats.forEach(cat => {
        bodyHTML += `<tr class="${cssClass}">
          <td>${cat}</td>`;
        for (let m = 1; m <= state.tableData.monthsCount; m++) {
          bodyHTML += `<td><input type="number" min="0" placeholder="0" class="val-input"></td>`;
        }
        bodyHTML += `<td></td>`; // Celda vacía de la columna "Añadir Mes"
        bodyHTML += `<td></td></tr>`;
      });

      customCats.forEach((cat, index) => {
        bodyHTML += `<tr class="${cssClass} row-custom">
          <td>${cat}</td>`;
        for (let m = 1; m <= state.tableData.monthsCount; m++) {
          bodyHTML += `<td><input type="number" min="0" placeholder="0" class="val-input"></td>`;
        }
        bodyHTML += `<td></td>`; // Celda vacía de la columna "Añadir Mes"
        bodyHTML += `<td><button class="btn-remove-row" onclick="removeCustomCat('${cssClass.includes('ingreso') ? 'ingresos' : 'egresos'}', ${index})">&times;</button></td></tr>`;
      });

      // Special row to add category
      const typeKey = cssClass.includes('ingreso') ? 'ingresos' : 'egresos';
      bodyHTML += `<tr class="${cssClass} add-cat-row" id="add-cat-row-${typeKey}">
        <td style="padding: 0;">
          <button class="btn-add-inline" onclick="startAddingCategory(this, '${typeKey}')">+ Añadir categoría</button>
        </td>`;
      for (let m = 1; m <= state.tableData.monthsCount; m++) {
        bodyHTML += `<td></td>`;
      }
      bodyHTML += `<td></td>`; // Celda vacía de la columna "Añadir Mes"
      bodyHTML += `<td></td></tr>`;
    };

    renderCategoryGroup('Ingresos', APP_CONFIG.categories[type].ingresos, state.tableData.customCategories.ingresos, 'row-ingreso');
    renderCategoryGroup('Egresos', APP_CONFIG.categories[type].egresos, state.tableData.customCategories.egresos, 'row-egreso');

    tbody.innerHTML = bodyHTML;
  }

  // Función global para que funcione desde el onclick inline
  window.removeMonth = function(monthIndex) {
    if (confirm(`¿Eliminar el Mes ${monthIndex} y todos sus datos?`)) {
      state.tableData.monthsCount--;
      
      const thead = document.getElementById('table-header-row');
      thead.removeChild(thead.children[monthIndex]);
      
      for (let i = monthIndex; i <= state.tableData.monthsCount; i++) {
        const th = thead.children[i];
        let deleteBtn = i > 3 ? `<button class="btn-remove-month" onclick="removeMonth(${i})" title="Eliminar mes">&times;</button>` : '';
        th.innerHTML = `Mes ${i} ${deleteBtn}`;
      }
      
      const tbody = document.getElementById('table-body');
      const rows = tbody.querySelectorAll('tr');
      rows.forEach(row => {
        if (row.classList.contains('cat-header')) {
          const td = row.querySelector('td');
          td.colSpan = state.tableData.monthsCount + 3;
        } else {
          const node = row.children[monthIndex];
          if (node && node.parentNode) {
            node.parentNode.removeChild(node);
          }
        }
      });
    }
  };

  window.addMonth = function() {
    const data = window.getTableData();
    state.tableData.monthsCount++;
    renderTable();
    window.setTableData(data);
  };

  window.removeCustomCat = function(type, index) {
    const data = window.getTableData();
    state.tableData.customCategories[type].splice(index, 1);
    renderTable();
    window.setTableData(data);
  };

  window.startAddingCategory = function(btn, type) {
    const td = btn.parentElement;
    td.innerHTML = `<input type="text" class="new-cat-input" placeholder="Nombre de categoría" onblur="finishAddingCategory(this, '${type}')" onkeydown="if(event.key === 'Enter') this.blur();" autofocus>`;
    const input = td.querySelector('input');
    input.focus();
  };

  window.finishAddingCategory = function(input, type) {
    const name = input.value.trim();
    if (name) {
      const data = window.getTableData();
      state.tableData.customCategories[type].push(name);
      renderTable();
      window.setTableData(data);
    } else {
      // Re-render just to restore the button if cancelled
      const data = window.getTableData();
      renderTable();
      window.setTableData(data);
    }
  };

  window.getTableData = function() {
    const tbody = document.getElementById('table-body');
    if(!tbody) return {};
    const rows = tbody.querySelectorAll('tr');
    const data = {};
    rows.forEach(row => {
      if (row.classList.contains('cat-header') || row.classList.contains('add-cat-row')) return;
      
      const isIngreso = row.classList.contains('row-ingreso');
      const catName = row.cells[0].textContent.trim();
      const key = (isIngreso ? 'ingreso-' : 'egreso-') + catName;
      
      const inputs = row.querySelectorAll('.val-input');
      data[key] = Array.from(inputs).map(inp => inp.value);
    });
    return data;
  };

  window.setTableData = function(data) {
    const tbody = document.getElementById('table-body');
    if(!tbody) return;
    const rows = tbody.querySelectorAll('tr');
    rows.forEach(row => {
      if (row.classList.contains('cat-header') || row.classList.contains('add-cat-row')) return;
      
      const isIngreso = row.classList.contains('row-ingreso');
      const catName = row.cells[0].textContent.trim();
      const key = (isIngreso ? 'ingreso-' : 'egreso-') + catName;
      
      if (data[key]) {
        const inputs = row.querySelectorAll('.val-input');
        inputs.forEach((inp, i) => {
          if (data[key][i] !== undefined) {
            inp.value = data[key][i];
          }
        });
      }
    });
  };

  function validateStep4() {
    hideError();
    
    if (state.selections.method === 'porcentaje') {
      const inc = document.getElementById('percent-income').value;
      const exp = document.getElementById('percent-expense').value;
      const bal = document.getElementById('percent-balance').value;
      const gr  = document.getElementById('growth-rate').value;
      
      if (inc === '' || exp === '' || bal === '' || gr === '') {
        showError('Por favor complete todos los campos del formulario de porcentaje.');
        return false;
      }
      return true;
    } else {
      // Validar tabla: asegurar al menos 1 mes de datos
      if (state.tableData.monthsCount < 1) {
        showError('Se requiere al menos 1 mes de datos históricos.');
        return false;
      }
      
      // Asegurar que no todos los campos estén vacíos
      const inputs = document.querySelectorAll('.val-input');
      let hasData = false;
      for(let input of inputs) {
        if(input.value !== '' && input.value !== '0' && Number(input.value) > 0) {
          hasData = true;
          break;
        }
      }
      
      if (!hasData) {
        showError('Por favor ingrese al menos un valor mayor a cero en la tabla de datos históricos.');
        return false;
      }
      
      return true;
    }
  }

  function showError(msg, type = 'danger') {
    const container = document.getElementById('validation-messages');
    container.textContent = msg;
    // warning tiene color texto ámbar, usamos un estilo extra
    container.className = `alert alert-${type}`;
    if (type === 'warning') {
        container.style.backgroundColor = '#fff8e1';
        container.style.color = 'var(--color-warning)';
        container.style.borderColor = '#ffecb3';
    } else {
        container.style.backgroundColor = '';
        container.style.color = '';
        container.style.borderColor = '';
    }
    container.style.display = 'block';
    container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function hideError() {
    const container = document.getElementById('validation-messages');
    container.style.display = 'none';
  }

  // Lógica de Pestañas de Importación
  document.querySelectorAll('.import-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.import-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.import-content').forEach(c => c.classList.add('hidden'));
      tab.classList.add('active');
      const target = document.getElementById('tab-' + tab.dataset.tab);
      if (target) target.classList.remove('hidden');
    });
  });

  document.addEventListener('excelDataImported', (e) => {
    const { incomeRows, expenseRows, monthCount } = e.detail;
    if (!incomeRows || !expenseRows) return;

    // PASO 1: Actualizar meses en el estado
    state.tableData.monthsCount = monthCount;

    // PASO 2: Reemplazar customCategories con 
    // las categorías importadas que NO estén 
    // en las predefinidas del tipo actual
    const type = window.selectedUsageType || 
                 state?.selections?.type || 
                 'domestico';
    const predefined = APP_CONFIG?.categories?.[type];
    const predefinedIngresos = predefined?.ingresos || [];
    const predefinedEgresos = predefined?.egresos || [];

    // Categorías importadas que son nuevas 
    // (no están en las predefinidas)
    const newIncomeCategories = incomeRows
      .filter(r => !predefinedIngresos.includes(r.category))
      .map(r => r.category);

    const newExpenseCategories = expenseRows
      .filter(r => !predefinedEgresos.includes(r.category))
      .map(r => r.category);

    // Reemplazar customCategories completamente
    state.tableData.customCategories = {
      ingresos: newIncomeCategories,
      egresos: newExpenseCategories
    };

    // PASO 3: Re-renderizar la tabla limpia
    renderTable();

    // PASO 4: Preparar datos para setTableData
    // Formato: { "ingreso-NombreCategoria": [v1,v2,v3] }
    const tableData = {};

    incomeRows.forEach(row => {
      tableData[`ingreso-${row.category}`] = row.values;
    });

    expenseRows.forEach(row => {
      tableData[`egreso-${row.category}`] = row.values;
    });

    // PASO 5: Llenar la tabla con los valores
    // Pequeño delay para asegurar que el DOM 
    // se actualizó antes de llenar los inputs
    setTimeout(() => {
      if (typeof window.setTableData === 'function') {
        window.setTableData(tableData);
      }
    }, 50);

    // PASO 6: Guardar referencia global
    window.importedTableData = { 
      incomeRows, expenseRows, monthCount 
    };

    // PASO 7: Mostrar mensaje de éxito
    const manualContent = document.getElementById('tab-manual');
    if (manualContent) {
      const existing = manualContent.querySelector(
        '.import-success'
      );
      if (existing) existing.remove();

      const msg = document.createElement('div');
      msg.className = 'import-success';
      msg.style.cssText = `
        padding: 10px 14px;
        background: #0A2A0A;
        border: 1px solid #4ADE80;
        border-left: 3px solid #4ADE80;
        border-radius: 8px;
        font-size: 12px;
        color: #4ADE80;
        margin-bottom: 16px;
      `;
      msg.textContent = `✅ Tabla actualizada con ${incomeRows.length + expenseRows.length} categorías (${monthCount} meses)`;
      manualContent.prepend(msg);
      setTimeout(() => msg.remove(), 5000);
    }
  });

});
