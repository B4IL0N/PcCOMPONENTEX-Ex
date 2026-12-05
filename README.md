# PcComponentes – Gestión de direcciones del cliente (repetición examen 1ª evaluación)

Alumno: Jesús · 2º DAW · React + Node/Express + MongoDB

## 1. Cómo arrancarlo

**Requisitos:** MongoDB en `mongodb://127.0.0.1:27017` con:
- BD `PcComponentes` (colecciones `clientes`, `categorias`, `productos`).
- BD `GeoApi` con las colecciones **`provincias`** y **`poblaciones`** (en minúscula, ver punto 5).

**Ficheros `.env`** (no están en el repositorio; hay un `.env.example` de plantilla):
- `PcCOMPONENTES__nodejs/.env`: además de las variables del proyecto base, añadir:
  ```
  GEOAPI_URL='http://localhost:3003/api/GeoApi'
  GEOAPI_CLIENT_ID=...       (el CLIENT_ID de README_INSTRUCCIONES.txt de la geoApi)
  GEOAPI_CLIENT_SECRET=...   (el CLIENT_SECRET de README_INSTRUCCIONES.txt de la geoApi)
  ```
- `geoApi_nodejs_microservice/.env`: el del profesor, sin cambios.

**Arranque:** en cada proyecto `npm run dev` (en VS Code: *Run Task → ARRANCAR TODO*).

| Proyecto | Puerto |
|---|---|
| `geoApi_nodejs_microservice` | 3003 |
| `PcCOMPONENTES__nodejs` | 3000 |
| `PcCOMPONENTES__react` | 5173 |

Usuario de pruebas: `pmr.aiki@gmail.com` / `Hola1234!` → *Mi cuenta → Mis direcciones*.

## 2. Qué se ha hecho

**Flujo MVC en React:**
`ListadoDirecciones.jsx / ModalDirecciones.jsx / MiniDireccion.jsx` (solo pintan) → `Direcciones.Hook.js / ModalDireccion.Hook.js` (estado) → `DireccionesController.js` → `ClienteService.js` → Node.

**Node hace de intermediario (gateway) de la geoApi.** React nunca llama a la geoApi ni conoce el CLIENT_ID/SECRET. `GeoApiService` pide el token (Basic base64), lo reutiliza 14 min y lo renueva si caduca.

**Endpoints** (todos bajo `/api/Cliente` y protegidos con `verificarAccessToken`; sin token válido → **401 + `codigo 2`**):

| Método | Ruta | Envía | Devuelve |
|---|---|---|---|
| GET | `/Direcciones/Provincias` | — | `{ provincias }` |
| GET | `/Direcciones/Poblaciones?codProv=01` | — | `{ poblaciones }` |
| POST | `/Direcciones` | `{ direccion }` | `{ direcciones }` |
| PUT | `/Direcciones/:idDireccion` | `{ direccion }` | `{ direcciones }` |
| DELETE | `/Direcciones/:idDireccion` | — | `{ direcciones }` |

React manda **una** dirección o **un** id, nunca el array. El servidor parte de las direcciones guardadas en la BD de ese cliente, aplica el cambio y guarda.

**Modelos** `Direccion`, `Provincia` y `Poblacion`: mismo código en Node y en React (solo cambia `require`/`import`). `Direccion` lanza `ValidationError` (de `errors.js` del proyecto base) si falta un campo obligatorio. React usa la misma regla (`Direccion.camposQueFaltan`) para habilitar el botón Guardar.

## 3. Reglas de negocio

- **Una predeterminada por tipo** (envío y facturación por separado):
  - Alta o modificar marcando "predeterminada" → se le quita a las demás de su tipo.
  - La **primera** de un tipo es predeterminada aunque no se marque. Si se desmarca la única, sigue siéndolo (así siempre hay una a la que enviar / facturar). *Esto no lo pedía el enunciado: se deduce de la regla de eliminar.*
  - Eliminar la predeterminada → pasa a serlo la primera que quede de su tipo.
- El `_id` de una dirección nueva lo genera el **servidor**. Al modificar no se puede cambiar ni el `_id` ni el `tipo`.
- Se comprueba que la población pertenece a la provincia elegida.
- `Poblacion` guarda `{ CPRO, CMUM, DMUN50 }`: `CMUM` solo es único dentro de su provincia, así que hace falta `CPRO + CMUM`.

## 4. Ficheros del proyecto base que se han modificado (y por qué)

| Fichero | Cambio | Motivo |
|---|---|---|
| Node `auth/controllers/AuthController.js` | Solo se **añade** `verificarAccessToken()` | Middleware que protege las rutas de direcciones |
| Node `src/app_Init/server.js` | 3 claves nuevas en `config` (`geoApiUrl`, `geoApiClientId`, `geoApiClientSecret`) | Las credenciales salen del `.env` y nunca de React |
| Node `_shared_/controllers/clienteRouter.js` | Rutas de direcciones con el middleware delante | Montar los nuevos endpoints |
| React `_shared_/controllers/servicios/ClienteService.js` | 5 métodos nuevos | Todo el HTTP pasa por el servicio. A diferencia de `login`, **no devuelven `null` al fallar**: dejan pasar el error para que el hook distinga un 401 (aviso + login) de un error normal |
| React `dashboard/_shared_/views/LayoutDashBoard.jsx` | Sin sesión → `<Navigate>` al login | El panel del cliente es privado |
| React vistas de `direcciones/` | Conectadas a los hooks, **mismo diseño** | El modal se abre por código (con `key` nueva en cada apertura, formulario limpio). La etiqueta "Predeterminada" pasa a ser un *badge* naranja |

**Sin tocar:** el microservicio `geoApi_nodejs_microservice`, `httpClient.js`, `Id.js`, `package.json` y los `console.log` del profesor.

## 5. Nota: colecciones de la geoApi en minúscula

El enunciado dice `Provincias` / `Poblaciones`, pero el código del microservicio y los `.json` exportados usan **`provincias` / `poblaciones`** (minúscula). Mi BD está en minúscula y funciona. **No he modificado el microservicio**. Si la BD tuviera las colecciones en mayúscula, los desplegables saldrían vacíos.

## 6. Otros detalles

- La geoApi responde **siempre con status 200**; el error va en `codigo`. Su README dice `codigo` 3 y 4 para los errores, pero su código devuelve 1 (y 2 si el token no vale). `GeoApiService` trata cualquier `codigo !== 0` como error y el 2 como "renovar token y reintentar una vez".
- El linter da un aviso en `LoginRegistro.jsx` (dependencia `navigate`), que ya venía en el proyecto base.
