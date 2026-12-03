
const jwt = require('jsonwebtoken');

const verificarToken = (req, res, next) => {

    // Obtener el encabezado de autorización
    const authHeader = req.headers.authorization;

    // Comprobar que exista y tenga el formato Bearer
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            mensaje: 'Acceso denegado. Token no proporcionado.'
        });
    }

    // Extraer el token
    const token = authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({
            mensaje: 'Token no proporcionado.'
        });
    }

    // Obtener la clave secreta
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        console.error('JWT_SECRET no está configurado.');

        return res.status(500).json({
            mensaje: 'Error de configuración del servidor.'
        });
    }

    try {

        // Verificar firma y expiración del token
        const decoded = jwt.verify(token, secret);

        if (!decoded.id) {
            return res.status(401).json({
                mensaje: 'Token inválido.'
            });
        }

        // Guardar el ID del usuario autenticado
        req.usuario = {
            id: decoded.id
        };

        // Permitir continuar con la petición
        next();

    } catch (error) {

        return res.status(401).json({
            mensaje: 'Token inválido o expirado.'
        });

    }
};

module.exports = verificarToken;
