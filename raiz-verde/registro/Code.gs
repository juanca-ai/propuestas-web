/**
 * Raíz Verde · registro de pedidos web
 * Va pegado en la hoja de Google (Extensiones → Apps Script). Ver REGISTRO.md.
 * Cada pedido de la página llega aquí: le da su folio consecutivo (RV-001, RV-002…)
 * y lo anota en la pestaña "Pedidos".
 */
var HOJA = 'Pedidos';
var COLUMNAS = ['Fecha', 'Folio', 'Cliente', 'Productos', 'Piezas', 'Productos $', 'Envío $', 'Comisión $', 'Total $',
  'Zona', 'Dirección', 'Colonia', 'Para cuándo', 'Pago', 'Paga con', 'Notas', 'Pagado'];

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    if (d.web) return json_({ ok: false }); // campo trampa: lo llenan los robots
    if (Number(d.t) > 0 && Number(d.t) < 3000) return json_({ ok: false }); // nadie arma un pedido en menos de 3 segundos
    var error = valida_(d);
    if (error) return json_({ ok: false, error: error });
    var sh = hoja_();
    // El cliente corrigió su pedido antes de mandarlo: se reescribe su fila con el mismo folio.
    var fila = 0, folio = '';
    if (/^RV-\d+$/.test(d.reemplaza || '')) {
      var hit = sh.getRange('B:B').createTextFinder(d.reemplaza).matchEntireCell(true).findNext();
      if (hit && sh.getRange(hit.getRow(), COLUMNAS.length).getValue() !== true) { fila = hit.getRow(); folio = d.reemplaza; }
    }
    if (!fila) {
      var props = PropertiesService.getScriptProperties();
      var n = Number(props.getProperty('folio') || 0) + 1;
      props.setProperty('folio', String(n));
      folio = 'RV-' + ('00' + n).slice(-3);
      fila = sh.getLastRow() + 1;
    }
    var valores = [
      new Date(), folio, txt_(d.nombre, 60), txt_(d.productos, 600), num_(d.piezas),
      num_(d.subtotal), d.envio === 'por confirmar' ? 'por confirmar' : num_(d.envio), num_(d.comision), num_(d.total),
      txt_(d.zona, 20), txt_(d.direccion, 160), txt_(d.colonia, 80), txt_(d.entrega, 60),
      txt_(d.pago, 20), d.pagaCon === 'exacto' ? 'exacto' : num_(d.pagaCon), txt_(d.notas, 400), false
    ];
    sh.getRange(fila, 1, 1, valores.length).setValues([valores]);
    sh.getRange(fila, COLUMNAS.length).insertCheckboxes();
    return json_({ ok: true, folio: folio });
  } catch (err) {
    return json_({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

// Revisión del lado del servidor: lo mismo que pide la página, por si alguien manda datos sin pasar por ella.
function valida_(d) {
  var vacio = function (v) { return !String(v == null ? '' : v).trim(); };
  if (vacio(d.nombre)) return 'Falta el nombre.';
  if (vacio(d.productos)) return 'El pedido no tiene productos.';
  if (['Céntrica', 'Extendida', 'No sabe', 'Recoge'].indexOf(d.zona) < 0) return 'Zona no válida.';
  if (d.zona !== 'Recoge' && (vacio(d.direccion) || vacio(d.colonia))) return 'Falta la dirección.';
  if (['Transferencia', 'Efectivo', 'Tarjeta'].indexOf(d.pago) < 0) return 'Forma de pago no válida.';
  if (vacio(d.entrega)) return 'Falta el día de entrega.';
  var total = Number(d.total), sub = Number(d.subtotal);
  if (!isFinite(total) || total < 0 || total > 100000 || !isFinite(sub) || sub < 0) return 'Total no válido.';
  if (String(d.nombre).length > 60 || String(d.productos).length > 600 || String(d.notas || '').length > 400) return 'Texto demasiado largo.';
  return '';
}

// Para probar que la app web responde: abre la URL en el navegador.
function doGet() { return json_({ ok: true, servicio: 'Raíz Verde pedidos' }); }

function hoja_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HOJA);
  if (sh) return sh;
  sh = ss.insertSheet(HOJA, 0);
  sh.appendRow(COLUMNAS);
  sh.setFrozenRows(1);
  sh.getRange(1, 1, 1, COLUMNAS.length).setFontWeight('bold').setBackground('#0d5a32').setFontColor('#ffffff');
  sh.getRange('A:A').setNumberFormat('dd/mm/yyyy hh:mm');
  sh.getRange('F:I').setNumberFormat('$#,##0');
  resumen_(ss);
  return sh;
}

function resumen_(ss) {
  var r = ss.getSheetByName('Resumen') || ss.insertSheet('Resumen', 1);
  r.clear();
  var P = HOJA + '!';
  r.getRange('A1:B6').setValues([
    ['Resumen del mes de prueba', ''],
    ['Pedidos por la página', '=COUNTA(' + P + 'B2:B)'],
    ['Pedidos pagados', '=COUNTIF(' + P + 'Q2:Q,TRUE)'],
    ['Venta total pedida', '=SUM(' + P + 'I2:I)'],
    ['Venta pagada', '=SUMIF(' + P + 'Q2:Q,TRUE,' + P + 'I2:I)'],
    ['Ticket promedio', '=IFERROR(B4/B2,0)']
  ]);
  r.getRange('A1').setFontWeight('bold').setFontSize(14);
  r.getRange('B4:B6').setNumberFormat('$#,##0');
  r.setColumnWidth(1, 220);
}

// Correr una vez a mano (botón ▶) para crear las pestañas y dar permisos.
function preparar() { hoja_(); }

// Evita que un texto como "=algo" se interprete como fórmula.
function txt_(v, max) {
  var s = String(v == null ? '' : v).slice(0, max || 200);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
function num_(v) { var n = Number(v); return isFinite(n) ? n : ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
