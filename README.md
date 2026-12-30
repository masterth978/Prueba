# Panel de Accesos (Nebula)

Panel web sencillo para **gestionar clientes y expiraciones** del archivo `accesos.js` usado por Nebula.

Permite ver, agregar, editar y eliminar accesos, y exportar el resultado listo para pegar en el repositorio [`masterth978/accesos`](https://github.com/masterth978/accesos).

## Funciones

- **Listado de clientes** con estado (Activo / Vencido) calculado automáticamente.
- **Agregar clientes** con ID personalizado o generado automáticamente.
- **Selector de expiración** por fecha/hora + atajos rápidos (+7/+30/+90/+365 días).
- **Edición y eliminación** de clientes.
- **Búsqueda y filtro** por estado (todos / activos / vencidos).
- **Importar** desde:
  - el contenido de `accesos.js` (`const NEBULA_ACCESOS = { ... };`)
  - o JSON puro.
- **Exportar** como:
  - archivo `accesos.js` (descarga)
  - copia rápida en formato JS o JSON.
- **Persistencia local** en `localStorage` (los datos se mantienen en tu navegador).

## Estructura

```text
.
├── index.html   # Interfaz del panel
├── styles.css   # Estilos
├── app.js       # Lógica (importar/exportar/gestión)
└── README.md
```

## Uso

1. Abre `index.html` en tu navegador (doble clic).
2. (Opcional) Pega el contenido actual de `accesos.js` en el bloque **Importar** y pulsa **Aplicar**.
3. Agrega/edita/elimina clientes desde el panel.
4. Pulsa **Descargar .js** o **Copiar JS**.
5. Reemplaza el contenido de `accesos.js` en el repo `masterth978/accesos` con lo exportado y haz commit/push.

## Formato esperado (`accesos.js`)

```js
const NEBULA_ACCESOS = {
  "version": 1,
  "clients": [
    {
      "id": "NBL-XXXXXXXXXXXX",
      "expires": 1800864120046
    }
  ]
};
```

- `version`: número de versión del archivo.
- `clients[].id`: identificador único del cliente.
- `clients[].expires`: fecha de expiración en **timestamp (milisegundos)**.

## Notas

- La validación de "Activo/Vencido" se hace comparando `expires` con la hora actual del navegador.
- No necesita backend ni instalación de dependencias: es una app estática (HTML/CSS/JS).
- Si quieres reiniciar los datos del panel, usa el botón **Cargar ejemplo** o limpia el `localStorage` del navegador.
