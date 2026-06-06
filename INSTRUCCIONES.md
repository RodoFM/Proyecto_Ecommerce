# 📋 Guía de Pruebas — E-Commerce Backend

Esta guía explica cómo probar cada funcionalidad del proyecto paso a paso.

## Requisitos

- Node.js v18+
- Postman, Insomnia, Thunder Client o `curl`
- (Opcional) MongoDB local o cuenta en [MongoDB Atlas](https://www.mongodb.com/atlas)

## 1. Instalación y arranque

```bash
cd proyecto_ecommerce
npm install
cp .env.example .env   # Editar si es necesario
npm run dev             # Arranca en http://localhost:8080
```

---

## 2. Probar la API de Productos

### 2.1 Listar todos los productos
```bash
curl http://localhost:8080/api/products
```

### 2.2 Paginación
```bash
# Página 2, 5 productos por página
curl "http://localhost:8080/api/products?page=2&limit=5"
```

### 2.3 Filtrar por categoría
```bash
curl "http://localhost:8080/api/products?query=electrónica"
```

### 2.4 Filtrar por disponibilidad
```bash
curl "http://localhost:8080/api/products?query=available"
curl "http://localhost:8080/api/products?query=unavailable"
```

### 2.5 Ordenar por precio
```bash
curl "http://localhost:8080/api/products?sort=asc"
curl "http://localhost:8080/api/products?sort=desc"
```

### 2.6 Combinar filtros
```bash
curl "http://localhost:8080/api/products?query=ropa&sort=desc&limit=3&page=1"
```

### 2.7 Obtener producto por ID
```bash
curl http://localhost:8080/api/products/1
```

### 2.8 Crear un producto
```bash
curl -X POST http://localhost:8080/api/products \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Producto de Prueba",
    "description": "Descripción del producto",
    "code": "TEST001",
    "price": 99.99,
    "category": "test",
    "stock": 25
  }'
```

### 2.9 Actualizar un producto
```bash
curl -X PUT http://localhost:8080/api/products/1 \
  -H "Content-Type: application/json" \
  -d '{"price": 149.99, "stock": 50}'
```

### 2.10 Eliminar un producto
```bash
curl -X DELETE http://localhost:8080/api/products/1
```

---

## 3. Probar la API de Carritos

### 3.1 Crear un carrito vacío
```bash
curl -X POST http://localhost:8080/api/carts
```
> Guardar el `id` del carrito devuelto para los siguientes pasos.

### 3.2 Obtener carrito por ID
```bash
curl http://localhost:8080/api/carts/<CART_ID>
```

### 3.3 Agregar producto al carrito
```bash
curl -X POST http://localhost:8080/api/carts/<CART_ID>/products/2
```
> Repetir para incrementar la cantidad del mismo producto.

### 3.4 Actualizar cantidad de un producto
```bash
curl -X PUT http://localhost:8080/api/carts/<CART_ID>/products/2 \
  -H "Content-Type: application/json" \
  -d '{"quantity": 5}'
```

### 3.5 Eliminar un producto del carrito
```bash
curl -X DELETE http://localhost:8080/api/carts/<CART_ID>/products/2
```

### 3.6 Reemplazar todos los productos del carrito
```bash
curl -X PUT http://localhost:8080/api/carts/<CART_ID> \
  -H "Content-Type: application/json" \
  -d '{"products": [{"product": 3, "quantity": 2}, {"product": 5, "quantity": 1}]}'
```

### 3.7 Vaciar carrito
```bash
curl -X DELETE http://localhost:8080/api/carts/<CART_ID>
```

---

## 4. Probar Vistas HTML

Abrir en el navegador:

| URL | Qué prueba |
|---|---|
| `http://localhost:8080/productos` | Catálogo con paginación |
| `http://localhost:8080/productos?query=electrónica&sort=asc` | Filtros en catálogo |
| `http://localhost:8080/productos/1` | Detalle de un producto |
| `http://localhost:8080/productos/create` | Formulario de creación |
| `http://localhost:8080/productos/edit/1` | Formulario de edición |
| `http://localhost:8080/cart` | Selector de carrito |
| `http://localhost:8080/cart/<CART_ID>` | Vista del carrito con productos |

---

## 5. Probar WebSockets (tiempo real)

### Paso a paso:

1. **Abrir** `http://localhost:8080/productos` en el navegador
2. **Abrir la consola del navegador** (F12 → Console)
3. **En otra terminal**, crear un producto vía API:
   ```bash
   curl -X POST http://localhost:8080/api/products \
     -H "Content-Type: application/json" \
     -d '{"title":"WebSocket Test","description":"Probando tiempo real","code":"WS001","price":42.00,"category":"test"}'
   ```
4. **Observar el navegador**: 
   - ✅ Aparece una notificación verde "Producto agregado en tiempo real"
   - ✅ La tarjeta del producto se agrega al inicio de la grilla
   - ✅ En la consola del navegador se logguea el evento

5. **Eliminar el producto** (usar el ID devuelto):
   ```bash
   curl -X DELETE http://localhost:8080/api/products/<ID>
   ```
6. **Observar el navegador**:
   - ✅ Notificación amarilla "Producto eliminado en tiempo real"
   - ✅ La tarjeta se desvanece con animación

---

## 6. Cambiar a MongoDB

### Opción A: MongoDB local

```bash
# Instalar MongoDB (Ubuntu/Debian)
sudo apt-get install -y mongodb-org
sudo systemctl start mongod
```

En `.env`:
```
PERSISTENCE=mongodb
MONGO_URI=mongodb://127.0.0.1:27017/ecommerce
```

### Opción B: MongoDB Atlas (gratis)

1. Ir a [MongoDB Atlas](https://www.mongodb.com/atlas)
2. Crear cuenta → Crear cluster M0 (gratis)
3. Configurar usuario de base de datos y whitelist de IP
4. Copiar URI de conexión

En `.env`:
```
PERSISTENCE=mongodb
MONGO_URI=mongodb+srv://miUsuario:miPassword@miCluster.mongodb.net/ecommerce?retryWrites=true&w=majority
```

### Verificar el cambio

```bash
npm run dev
# Debe aparecer: "📦 Persistencia: MongoDB" y "✅ MongoDB conectada correctamente"
```

Los mismos endpoints y vistas funcionan exactamente igual, pero los datos se persisten en MongoDB en vez de archivos JSON.

---

## 7. Errores comunes

| Error | Solución |
|---|---|
| `Error al conectar MongoDB` | Verificar que MongoDB está corriendo y la URI es correcta |
| `EADDRINUSE :8080` | Otro proceso usa el puerto. Cambiar `PORT` en `.env` o matar el proceso |
| `Producto no encontrado` | Verificar que el ID existe. En FileSystem son numéricos; en MongoDB son ObjectId |
| `Ya existe un producto con el código` | El campo `code` debe ser único |

---

## 8. Resumen de tecnologías

- **Express** — Servidor web y API REST
- **Handlebars** — Motor de templates para vistas HTML
- **Socket.io** — Comunicación en tiempo real (WebSockets)
- **Mongoose** — ODM para MongoDB
- **FileSystem (fs)** — Persistencia alternativa con archivos JSON
- **dotenv** — Variables de entorno
- **method-override** — Soporte PUT/DELETE en formularios HTML
