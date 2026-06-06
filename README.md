# 🛒 E-Commerce Backend

Backend de e-commerce con **Node.js**, **Express**, **Handlebars**, **Socket.io** y soporte dual de persistencia (**FileSystem JSON** y **MongoDB/Mongoose**).

## Requisitos previos

- **Node.js** v18 o superior
- **npm** v9 o superior
- **MongoDB** (solo si usas persistencia MongoDB — local o [Atlas](https://www.mongodb.com/atlas))

## Instalación

```bash
git clone <url-del-repositorio>
cd proyecto_ecommerce
npm install
```

## Configuración

Copiar el archivo de ejemplo y editar según se necesite:

```bash
cp .env.example .env
```

### Variables de entorno

| Variable | Descripción | Default |
|---|---|---|
| `NODE_ENV` | Entorno de ejecución | `development` |
| `PORT` | Puerto del servidor | `8080` |
| `PERSISTENCE` | Capa de persistencia: `filesystem` o `mongodb` | `filesystem` |
| `MONGO_URI` | URI de conexión a MongoDB (solo si `PERSISTENCE=mongodb`) | `mongodb://127.0.0.1:27017/ecommerce` |

#### Usar MongoDB Atlas (nube)

Si no tienes MongoDB local, puedes usar Atlas gratis:

1. Crear cuenta en [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Crear un cluster gratuito (M0)
3. Obtener la URI de conexión
4. En `.env`:
   ```
   PERSISTENCE=mongodb
   MONGO_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/ecommerce?retryWrites=true&w=majority
   ```

## Ejecución

```bash
# Desarrollo (con hot-reload)
npm run dev

# Producción
npm start
```

El servidor se levanta en `http://localhost:8080`

## Estructura del proyecto

```
proyecto_ecommerce/
├── src/
│   ├── app.js                          # Servidor Express + Socket.io
│   ├── config/
│   │   ├── config.js                   # Variables de configuración centralizadas
│   │   └── db.js                       # Conexión a MongoDB (Mongoose)
│   ├── controllers/
│   │   ├── products.controller.js      # Controlador de productos (API + vistas)
│   │   ├── carts.controller.js         # Controlador de carritos (API)
│   │   └── views.controller.js         # Controlador de vistas HTML
│   ├── dao/
│   │   ├── factory.js                  # Factory para intercambiar persistencia
│   │   ├── fileSystem/
│   │   │   ├── ProductManager.js       # DAO de productos con archivos JSON
│   │   │   └── CartManager.js          # DAO de carritos con archivos JSON
│   │   └── mongodb/
│   │       ├── ProductDAO.js           # DAO de productos con Mongoose
│   │       └── CartDAO.js              # DAO de carritos con Mongoose
│   ├── models/
│   │   ├── product.model.js            # Schema Mongoose de Product
│   │   └── cart.model.js               # Schema Mongoose de Cart
│   ├── middlewares/
│   │   └── errorHandler.js             # Manejo centralizado de errores
│   ├── routes/
│   │   ├── products.router.js          # Rutas API de productos
│   │   ├── carts.router.js             # Rutas API de carritos
│   │   └── views.router.js             # Rutas de vistas HTML
│   ├── utils/
│   │   └── catchAsync.js               # Wrapper para async/await en rutas
│   ├── data/
│   │   ├── products.json               # Datos de productos (FileSystem)
│   │   └── carts.json                  # Datos de carritos (FileSystem)
│   ├── public/
│   │   ├── css/styles.css              # Estilos globales
│   │   └── js/
│   │       ├── main.js                 # Cliente Socket.io (conexión)
│   │       └── realtime.js             # Actualización en tiempo real del DOM
│   └── views/
│       ├── layouts/main.handlebars     # Layout principal
│       ├── products.handlebars         # Catálogo de productos (paginado)
│       ├── productDetail.handlebars    # Detalle de producto
│       ├── cart.handlebars             # Vista del carrito
│       ├── error.handlebars            # Página de error
│       └── productos/
│           ├── list.handlebars         # Lista simple de productos (CRUD)
│           ├── create.handlebars       # Formulario de creación
│           └── edit.handlebars         # Formulario de edición
├── .env.example                        # Ejemplo de configuración
├── .gitignore
├── package.json
├── INSTRUCCIONES.md                    # Guía detallada de pruebas
└── README.md
```

## Endpoints API REST

### Productos (`/api/products`)

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/products` | Listar productos (paginación, filtros, orden) |
| `GET` | `/api/products/:pid` | Obtener producto por ID |
| `POST` | `/api/products` | Crear producto |
| `PUT` | `/api/products/:pid` | Actualizar producto |
| `DELETE` | `/api/products/:pid` | Eliminar producto |

**Query params de GET /api/products:**
- `limit` — productos por página (default: 10)
- `page` — número de página (default: 1)
- `query` — filtro por categoría o disponibilidad (`available`/`unavailable`)
- `sort` — orden por precio: `asc` o `desc`

### Carritos (`/api/carts`)

| Método | Ruta | Descripción |
|---|---|---|
| `POST` | `/api/carts` | Crear carrito vacío |
| `GET` | `/api/carts/:cid` | Obtener carrito por ID (con productos populados) |
| `POST` | `/api/carts/:cid/products/:pid` | Agregar producto al carrito |
| `DELETE` | `/api/carts/:cid/products/:pid` | Eliminar producto del carrito |
| `PUT` | `/api/carts/:cid` | Reemplazar todos los productos del carrito |
| `PUT` | `/api/carts/:cid/products/:pid` | Actualizar cantidad de un producto |
| `DELETE` | `/api/carts/:cid` | Vaciar carrito |

### Vistas HTML

| Ruta | Descripción |
|---|---|
| `/productos` | Catálogo de productos con paginación |
| `/productos/:id` | Detalle de producto |
| `/productos/create` | Formulario de nuevo producto |
| `/productos/edit/:id` | Formulario de edición |
| `/cart` | Selector de carrito |
| `/cart/:cid` | Vista de carrito con productos |

## WebSockets (Socket.io)

El servidor emite eventos en tiempo real cuando se crean o eliminan productos:

| Evento | Datos | Disparado por |
|---|---|---|
| `productAdded` | `{ id, title, price, ... }` | POST /api/products o formulario HTML |
| `productDeleted` | `productId` (string/number) | DELETE /api/products/:pid o formulario HTML |

El cliente (`realtime.js`) escucha estos eventos y:
- Agrega/elimina tarjetas de producto en el DOM sin recargar
- Muestra notificaciones visuales animadas

## Persistencia dual

El proyecto soporta dos modos de persistencia intercambiables:

1. **FileSystem** (`PERSISTENCE=filesystem`): Guarda datos en archivos JSON. No requiere MongoDB.
2. **MongoDB** (`PERSISTENCE=mongodb`): Usa Mongoose con MongoDB local o Atlas.

El cambio se hace con la variable `PERSISTENCE` en `.env`. Los controladores no cambian.

## Licencia

MIT
