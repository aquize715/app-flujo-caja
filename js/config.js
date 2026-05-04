const APP_CONFIG = {
  categories: {
    domestico: {
      ingresos: ["Salario principal", "Salario secundario", "Otros ingresos", "Inversiones/rendimientos", "Transferencias recibidas"],
      egresos: ["Alquiler/hipoteca", "Alimentación", "Servicios básicos (luz/agua/gas)", "Internet/teléfono", "Transporte", "Salud", "Educación", "Entretenimiento", "Ropa y calzado", "Otros gastos"]
    },
    comercial: {
      ingresos: ["Ventas de productos", "Ingresos por servicios adicionales", "Devoluciones y notas de crédito (negativo)", "Cobros de cuentas por cobrar", "Otros ingresos operativos"],
      egresos: ["Compra de mercadería", "Sueldos y salarios", "Alquiler local", "Servicios básicos", "Marketing y publicidad", "Impuestos y tasas", "Pago a proveedores", "Mantenimiento", "Transporte y logística", "Otros gastos operativos"]
    },
    industrial: {
      ingresos: ["Ventas de productos fabricados", "Venta de subproductos", "Cobros pendientes", "Subsidios o incentivos", "Otros ingresos"],
      egresos: ["Materia prima", "Mano de obra directa", "Mano de obra indirecta", "Energía y servicios industriales", "Mantenimiento de maquinaria", "Alquiler de planta", "Depreciación estimada", "Seguros", "Impuestos", "Otros costos de producción"]
    },
    servicios: {
      ingresos: ["Cobros por servicios prestados", "Contratos recurrentes", "Proyectos nuevos", "Intereses o rendimientos", "Otros ingresos"],
      egresos: ["Sueldos y honorarios", "Alquiler de oficina", "Software y herramientas", "Marketing digital", "Capacitación", "Servicios básicos", "Impuestos", "Viajes y viáticos", "Otros gastos"]
    }
  }
};

// Helper: devuelve nombre de mes abreviado (Ene, Feb, ...) dado un índice 0-based
function getMonthName(index) {
  const names = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
  return names[index % 12];
}

// Plantilla vacía para la estructura de resultado estandarizada (sección 8 del doc técnico)
// Se rellena en js/engine/scenarios.js y se guarda en window.cashFlowResult
const RESULT_DATA_TEMPLATE = {
  metadata: {
    type: null,
    period: null,
    months: null,
    method: null,
    generatedAt: null
  },
  historical: [],
  scenarios: {
    optimistic:  [],
    neutral:     [],
    pessimistic: []
  },
  kpis: {
    avgMonthlyBalance:      0,
    minBalance:             0,
    maxBalance:             0,
    totalProjectedIncome:   0,
    totalProjectedExpense:  0,
    riskAlert:              false
  }
};
