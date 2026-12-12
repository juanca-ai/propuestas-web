# Registro de pedidos en Google Sheets (10 minutos)

Cada pedido que se confirma en la página se anota solo en una hoja de Google y recibe su folio consecutivo (`RV-001`, `RV-002`…). Si la hoja no responde en 7 segundos, el pedido no se pierde: sale por WhatsApp con un folio provisional `RV-L…`.

## Pasos

1. Crea una hoja nueva en Google Sheets con la cuenta que vaya a administrar los pedidos. Nómbrala "Raíz Verde · Pedidos web".
2. Menú **Extensiones → Apps Script**. Borra lo que aparece y pega todo el contenido de `Code.gs`. Guarda.
3. En la barra de arriba elige la función `preparar` y dale **▶ Ejecutar**. Acepta los permisos (Google avisa que la app no está verificada: *Configuración avanzada → Ir a…*). Se crean las pestañas **Pedidos** y **Resumen**.
4. **Implementar → Nueva implementación** → tipo **Aplicación web**.
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - Implementar y copia la URL (termina en `/exec`).
5. En `main.js`, pega esa URL en `CONFIG.registroURL` y sube el cambio.
6. Prueba: abre la URL `/exec` en el navegador; debe decir `{"ok":true,...}`. Luego haz un pedido de prueba en la página y revisa que aparezca la fila. Borra la fila de prueba; si quieres que el folio vuelva a empezar, en Apps Script → Configuración del proyecto → Propiedades de la secuencia de comandos, borra `folio`.

## La hoja

| Columna | Qué es |
|---|---|
| Fecha, Folio | Cuándo se confirmó y su número |
| Cliente, Productos, Piezas | Lo que pidió |
| Productos $, Envío $, Comisión $, Total $ | Montos (envío "por confirmar" si no supo su zona) |
| Zona, Dirección, Colonia, Para cuándo | Entrega |
| Pago, Paga con | Transferencia / Efectivo (con cuánto) / Tarjeta |
| Notas | Lo que escribió el cliente |
| **Pagado** | Casilla que marca Jenni cuando confirma el pago |

La pestaña **Resumen** cuenta pedidos, pedidos pagados, venta total, venta pagada y ticket promedio: es el reporte del mes de prueba.

> Una fila se anota cuando el cliente toca **Confirmar pedido**, antes de abrir WhatsApp. Si regresa a corregir algo antes de mandarlo, se actualiza la misma fila con el mismo folio. Si alguien confirma y nunca manda el mensaje, la fila queda sin marcar como pagada; por eso el número que cuenta es "Pedidos pagados".

## Si cambias el código de Apps Script

**Implementar → Administrar implementaciones → ✏️ → Versión: nueva → Implementar.** La URL se mantiene igual.
