
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const Usuario = require('../models/Usuario');
const verificarToken = require('../middlewares/authJwt');

const router = express.Router();


// ==========================================
// GENERAR TOKEN JWT
// ==========================================

const generarToken = (usuarioId) => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error('JWT_SECRET no está configurado.');
    }

    return jwt.sign(
        { id: usuarioId.toString() },
        secret,
        { expiresIn: '1d' }
    );
};


// ==========================================
// POST /api/registro
// REGISTRAR USUARIO
// ==========================================

router.post('/registro', async (req, res) => {
    try {
        const { nombre, correo, password } = req.body;

        if (!nombre || !correo || !password) {
            return res.status(400).json({
                mensaje: 'Todos los campos son obligatorios.'
            });
        }

        if (
            typeof nombre !== 'string' ||
            typeof correo !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                mensaje: 'Los datos proporcionados no son válidos.'
            });
        }

        const nombreLimpio = nombre.trim();
        const correoLimpio = correo.trim().toLowerCase();

        if (!nombreLimpio) {
            return res.status(400).json({
                mensaje: 'El nombre no puede estar vacío.'
            });
        }

        const regexCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!regexCorreo.test(correoLimpio)) {
            return res.status(400).json({
                mensaje: 'El correo electrónico no es válido.'
            });
        }

        if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener al menos 8 caracteres y un máximo de 72 bytes.'
            });
        }

        // Comprobar si el correo ya existe
        const usuarioExistente = await Usuario.findOne({
            correo: correoLimpio
        });

        if (usuarioExistente) {
            return res.status(409).json({
                mensaje: 'El correo electrónico ya está registrado.'
            });
        }

        // Generar hash de la contraseña
        const passwordHash = await bcrypt.hash(password, 12);

        // Crear usuario
        const nuevoUsuario = await Usuario.create({
            nombre: nombreLimpio,
            correo: correoLimpio,
            password: passwordHash
        });

        return res.status(201).json({
            mensaje: 'Usuario registrado correctamente.',
            usuario: {
                id: nuevoUsuario._id,
                nombre: nuevoUsuario.nombre,
                correo: nuevoUsuario.correo
            }
        });

    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({
                mensaje: 'El correo electrónico ya está registrado.'
            });
        }

        console.error('Error en registro:', error);

        return res.status(500).json({
            mensaje: 'Error interno al registrar el usuario.'
        });
    }
});


// ==========================================
// POST /api/login
// INICIAR SESIÓN
// ==========================================

router.post('/login', async (req, res) => {
    try {
        const { correo, password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({
                mensaje: 'Correo y contraseña son obligatorios.'
            });
        }

        if (
            typeof correo !== 'string' ||
            typeof password !== 'string'
        ) {
            return res.status(400).json({
                mensaje: 'Los datos proporcionados no son válidos.'
            });
        }

        const correoLimpio = correo.trim().toLowerCase();

        const usuario = await Usuario.findOne({
            correo: correoLimpio
        }).select('+password');

        if (!usuario) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos.'
            });
        }

        // Comparar contraseña con el hash almacenado
        const passwordValida = await bcrypt.compare(
            password,
            usuario.password
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos.'
            });
        }

        // Generar JWT
        const token = generarToken(usuario._id);

        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso.',
            token,
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                correo: usuario.correo
            }
        });

    } catch (error) {

        console.error('Error en login:', error);

        return res.status(500).json({
            mensaje: 'Error interno al iniciar sesión.'
        });
    }
});


// ==========================================
// GET /api/perfil
// PERFIL PROTEGIDO
// ==========================================

router.get('/perfil', verificarToken, async (req, res) => {
    try {

        const usuario = await Usuario.findById(req.usuario.id);

        if (!usuario) {
            return res.status(404).json({
                mensaje: 'Usuario no encontrado.'
            });
        }

        return res.status(200).json({
            usuario: {
                id: usuario._id,
                nombre: usuario.nombre,
                correo: usuario.correo
            }
        });

    } catch (error) {

        console.error('Error al obtener perfil:', error);

        return res.status(500).json({
            mensaje: 'Error interno al obtener el perfil.'
        });
    }
});

module.exports = router;
