1. Descripción del proyecto:
GreenHome es una aplicación web para el monitoreo y administración de condiciones ambientales en invernaderos. Permite registrar cuentas de usuario, iniciar sesión y guardar registros de plantas con sus mediciones de humedad, temperatura y luz en una base de datos MongoDB, además de buscar y eliminar registros desde un panel de control privado.

2. Tecnologías usadas:
- HTML5, CSS y Bootstrap 5: Maquetación responsiva y diseño de las vistas.
- JavaScript y Alpine.js: Lógica del cliente, reactividad en los formularios/tablas y peticiones fetch hacia la API.
- Node.js y Express: Servidor backend REST que procesa las rutas de usuarios y registros.
- MongoDB y Mongoose: Base de datos para guardar los usuarios y los registros de cada invernadero.
- JWT (jsonwebtoken) y bcryptjs: Encriptación de contraseñas y autenticación mediante tokens.
- AWS EC2, Nginx y PM2: Despliegue en la nube sobre Ubuntu, usando Nginx como proxy inverso y PM2 para mantener corriendo la API.

3. Arquitectura y comunicación con Nginx:
- El servidor corre en una instancia AWS EC2 con Ubuntu y la IP elástica 34.237.209.6.
- Nginx escucha en el puerto 80 público. Cuando alguien entra a http://34.237.209.6, Nginx entrega los archivos estáticos del frontend ubicados en /var/www/html.
- El backend en Node.js/Express corre de manera interna en http://127.0.0.1:3000 (el puerto 3000 no está abierto hacia internet).
- Cuando el frontend hace peticiones fetch hacia /api/... (por ejemplo /api/login o /api/registros), Nginx las redirige internamente al puerto 3000 donde escucha Express. Así todo pasa por el mismo puerto 80 y se evitan problemas de CORS.
- MongoDB corre de forma local en 127.0.0.1:27017 y solo acepta conexiones desde el mismo servidor.

4. Estructura del proyecto:
```text
/var/www/html
│
├── index.html                  # Página de inicio
├── index.js                    # Controla qué botones se ven en el menú según si hay sesión
├── auth.js                     # Funciones para guardar el token y hacer fetch con Authorization
├── style.css                   # Estilos globales
│
├── login/                      # Módulo de inicio de sesión
│   ├── login.html              # Formulario de login (Alpine.js)
│   ├── login.js                # Envía credenciales a /api/login y guarda el JWT
│   └── style.css               # Estilos del login
│
├── Registro_Usuario/           # Módulo de registro
│   ├── registro.html           # Formulario para crear cuenta (Alpine.js)
│   ├── registro.js             # Valida datos y envía POST a /api/registro
│   └── style.css               # Estilos del registro
│
├── resumen_Invernadero/        # Panel de control privado
│   ├── resumen.html            # Tarjetas de resumen, formulario y tabla de registros
│   ├── resumen.js              # CRUD conectado a /api/registros con Alpine.js
│   └── style.css               # Estilos del panel
│
└── backend/                    # Servidor API en Node.js + Express
    ├── server.js               # Archivo principal del servidor (puerto 3000)
    ├── package.json            # Dependencias del proyecto
    ├── .env                    # Variables de entorno (no se sube a GitHub)
    ├── config/
    │   └── db.js               # Conexión a MongoDB con Mongoose
    ├── middlewares/
    │   └── authJwt.js          # Verifica que el token JWT sea válido antes de entrar a rutas privadas
    ├── models/
    │   ├── Usuario.js          # Esquema de usuarios en MongoDB
    │   └── RegistroInvernadero.js # Esquema de registros de plantas en MongoDB
    └── routes/
        ├── auth.routes.js      # Rutas de registro, login y perfil
        └── registros.routes.js # Rutas GET, POST y DELETE de registros
```

5. Rutas públicas y protegidas:
Rutas públicas (se pueden usar sin token):
- GET /api/health: Sirve para revisar si el servidor Express está encendido (responde 200 OK).
- POST /api/registro: Recibe nombre, correo y password, encripta la clave con bcryptjs y crea el usuario en MongoDB (responde 201).
- POST /api/login: Recibe correo y password, revisa que coincidan y devuelve un token JWT válido por 24 horas junto con los datos del usuario (responde 200).

Rutas protegidas (piden el header Authorization: Bearer <token>):
- GET /api/perfil: Devuelve los datos del usuario logueado según el id guardado en el token.
- GET /api/registros: Devuelve únicamente los registros de plantas que pertenecen al usuario autenticado.
- POST /api/registros: Recibe planta, humedad, temperatura y luz, y guarda un nuevo registro asociado al id del usuario autenticado.
- DELETE /api/registros/:id: Elimina un registro según su _id, siempre y cuando pertenezca al usuario que hace la petición.

6. Colecciones de MongoDB:
La base de datos se llama greenhome y tiene dos colecciones:
- usuarios (backend/models/Usuario.js):
  - _id: Identificador único generado por MongoDB.
  - nombre: Nombre del usuario (String, obligatorio).
  - correo: Correo electrónico único en minúsculas (String, obligatorio).
  - password: Contraseña encriptada con bcryptjs (String, obligatorio; tiene select: false para que no salga en las consultas).
  - createdAt y updatedAt: Fechas automáticas de creación y actualización.

- registroinvernaderos (backend/models/RegistroInvernadero.js):
  - _id: Identificador único del registro.
  - usuario: ObjectId que apunta al _id del usuario que creó el registro (sirve para separar los datos de cada cuenta).
  - planta: Nombre de la planta (String, obligatorio).
  - humedad: Porcentaje de humedad (Number, obligatorio).
  - temperatura: Temperatura en grados Celsius (Number, obligatorio).
  - luz: Nivel de luz registrado (Number, obligatorio).
  - fecha: Fecha y hora en que se guardó el registro (Date, toma la fecha actual por defecto).

7. Flujo de JWT:
- Al registrarse en POST /api/registro, el backend encripta la contraseña con bcryptjs antes de guardarla en MongoDB.
- Al iniciar sesión en POST /api/login, si la contraseña coincide, el servidor firma un token JWT usando la clave JWT_SECRET con el id del usuario y una duración de 24 horas (expiresIn: '1d').
- En el frontend, auth.js guarda el token y los datos del usuario en localStorage. Cada vez que se llama a una ruta privada, auth.js agrega automáticamente el header Authorization: Bearer <token>.
- Antes de entrar a /api/registros o /api/perfil, se ejecuta el middleware verificarToken (backend/middlewares/authJwt.js). Este revisa que venga el token y lo valida con jwt.verify(). Si no hay token, está mal escrito o ya venció, responde con error 401 y el frontend cierra la sesión mandando de vuelta al login.
- Si el token es válido, el middleware guarda el id del usuario en req.usuario.id. Con ese id, las rutas de registros.routes.js filtran todas las consultas para que cada usuario vea y borre solo sus propios datos.

8. Variables de entorno:
El backend necesita un archivo .env dentro de /var/www/html/backend/.env (ignorado en Git con .gitignore para no subir claves reales):
- PORT: Puerto interno donde corre Express (3000).
- MONGO_URI: URL de conexión a MongoDB (mongodb://127.0.0.1:27017/greenhome).
- JWT_SECRET: Clave secreta usada para firmar y verificar los tokens JWT.

Ejemplo del archivo .env sin los valores reales:
```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/greenhome
JWT_SECRET=clave_secreta_del_servidor
```

9. Cómo iniciar, detener y reiniciar la API con PM2:
En el servidor Ubuntu se usa PM2 para mantener corriendo server.js en segundo plano con el nombre greenhome-api (ejecutar dentro de /var/www/html/backend):
- Iniciar la API por primera vez y guardar la configuración:
  ```bash
  pm2 start server.js --name greenhome-api
  pm2 save
  ```
- Detener la API:
  ```bash
  pm2 stop greenhome-api
  ```
- Reiniciar la API (por ejemplo, tras editar código o el .env):
  ```bash
  pm2 restart greenhome-api
  ```
- Ver estado y logs para revisar errores:
  ```bash
  pm2 status
  pm2 logs greenhome-api --lines 20
  ```

10. Pruebas de funcionamiento:

Prueba 1: Registro e inicio de sesión con datos válidos e inválidos
- Cómo probar:
  - En el navegador ir a http://34.237.209.6/Registro_Usuario/registro.html y crear una cuenta con correo válido (por ejemplo usuario1@gmail.com) y clave de al menos 8 caracteres. Si se intenta con clave corta o un correo ya registrado, muestra error y el backend devuelve 400 o 409.
  - Luego iniciar sesión en http://34.237.209.6/login/login.html. Con datos correctos devuelve 200 OK, guarda el token y redirige al panel. Con clave incorrecta devuelve 401 ("Correo o contraseña incorrectos.").
  - También se puede probar por consola con curl:
    ```bash
    # Registro válido (201)
    curl -i -X POST [http://34.237.209.6/api/registro](http://34.237.209.6/api/registro) -H "Content-Type: application/json" \
      -d '{"nombre":"Usuario Uno","correo":"usuario1@gmail.com","password":"Password123"}'

    # Login válido (200) y guardado de token
    TOKEN_1=$(curl -s -X POST [http://34.237.209.6/api/login](http://34.237.209.6/api/login) -H "Content-Type: application/json" \
      -d '{"correo":"usuario1@gmail.com","password":"Password123"}' | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

    # Login inválido (401)
    curl -i -X POST [http://34.237.209.6/api/login](http://34.237.209.6/api/login) -H "Content-Type: application/json" \
      -d '{"correo":"usuario1@gmail.com","password":"ClaveMala"}'
    ```
- Resultado: Funciona correctamente; permite entrar solo con credenciales válidas y rechaza datos incorrectos o duplicados.

Prueba 2: Todas las rutas internas rechazan solicitudes sin un JWT válido
- Cómo probar:
  - Intentar entrar directo a http://34.237.209.6/resumen_Invernadero/resumen.html sin iniciar sesión (redirige al login) o consultar la API sin enviar el header Authorization:
    ```bash
    curl -i [http://34.237.209.6/api/registros](http://34.237.209.6/api/registros)
    curl -i [http://34.237.209.6/api/perfil](http://34.237.209.6/api/perfil)
    ```
- Resultado: El servidor responde HTTP/1.1 401 Unauthorized con {"mensaje":"Acceso denegado. Token no proporcionado."}.

Prueba 3: Un token vencido o inválido no permite acceder
- Cómo probar:
  - Enviar una petición con un token inventado o adulterado en el header Authorization (o modificar el token en localStorage desde las herramientas de desarrollador del navegador y recargar):
    ```bash
    curl -i [http://34.237.209.6/api/registros](http://34.237.209.6/api/registros) -H "Authorization: Bearer token.falso.123"
    ```
- Resultado: El middleware authJwt.js rechaza la firma y responde HTTP/1.1 401 Unauthorized con {"mensaje":"Token inválido o expirado."}. En el navegador se borra la sesión de localStorage y vuelve al login.

Prueba 4: Un usuario no puede acceder a datos privados de otro usuario
- Cómo probar:
  - Con el Usuario 1 crear un registro desde el panel o con curl, luego registrar un Usuario 2 distinto e iniciar sesión con esa segunda cuenta:
    ```bash
    # Usuario 1 crea un registro
    REG_ID=$(curl -s -X POST [http://34.237.209.6/api/registros](http://34.237.209.6/api/registros) \
      -H "Content-Type: application/json" -H "Authorization: Bearer $TOKEN_1" \
      -d '{"planta":"Tomate","humedad":60,"temperatura":24,"luz":700}' | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8'))._id")

    # Se crea e inicia sesión con Usuario 2
    curl -s -X POST [http://34.237.209.6/api/registro](http://34.237.209.6/api/registro) -H "Content-Type: application/json" \
      -d '{"nombre":"Usuario Dos","correo":"usuario2@gmail.com","password":"Password123"}' > /dev/null
    TOKEN_2=$(curl -s -X POST [http://34.237.209.6/api/login](http://34.237.209.6/api/login) -H "Content-Type: application/json" \
      -d '{"correo":"usuario2@gmail.com","password":"Password123"}' | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).token")

    # Usuario 2 intenta ver o borrar el registro del Usuario 1
    curl -i [http://34.237.209.6/api/registros](http://34.237.209.6/api/registros) -H "Authorization: Bearer $TOKEN_2"
    curl -i -X DELETE [http://34.237.209.6/api/registros/$REG_ID](http://34.237.209.6/api/registros/$REG_ID) -H "Authorization: Bearer $TOKEN_2"
    ```
- Resultado: Usuario 2 ve su tabla vacía ([]) sin acceso a los registros de Usuario 1, y si intenta borrar el ID de Usuario 1 recibe 404 Not Found.

Prueba 5: Los datos persisten después de reiniciar la API
- Cómo probar:
  - Agregar una planta en el panel, reiniciar el proceso del backend con PM2 en el servidor y recargar la página o consultar con curl:
    ```bash
    pm2 restart greenhome-api
    curl -i [http://34.237.209.6/api/registros](http://34.237.209.6/api/registros) -H "Authorization: Bearer $TOKEN_1"
    ```
- Resultado: Al recargar el panel o consultar la API después del reinicio, los registros siguen guardados en MongoDB sin perderse.

Prueba 6: El frontend publicado se comunica con la API mediante Nginx
- Cómo probar:
  - Abrir http://34.237.209.6 en el navegador, crear una cuenta, iniciar sesión, agregar una planta y eliminarla, o probar por terminal:
    ```bash
    curl -I [http://34.237.209.6/index.html](http://34.237.209.6/index.html)
    curl -i [http://34.237.209.6/api/health](http://34.237.209.6/api/health)
    ```
- Resultado: Nginx entrega las páginas HTML/JS en el puerto 80 y redirige las llamadas /api/... al backend en el puerto 3000 con respuesta 200 OK.
