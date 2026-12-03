const express = require('express');
const router = express.Router();
const RegistroInvernadero = require('../models/RegistroInvernadero');

//RETORNA UNICAMENTE REGISTROS DE USUARIO AUTENTICADO (GET)
router.get('/', async (req, res) => {
  try {
    const registros = await RegistroInvernadero.find({ usuarioId: req.usuario.id }).sort({ fecha: -1 });
    res.json(registros);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener los registros' });
  }
});

//CREAR UN REGISTRO A USUARIO AUTENTICADO (POST)
router.post('/', async (req, res) => {
  try {
    const { planta, humedad, temperatura, luz } = req.body;

    if (!planta || humedad === undefined || temperatura === undefined || luz === undefined) {
      return res.status(400).json({ mensaje: 'Todos los campos son obligatorios' });
    }

    const nuevoRegistro = new RegistroInvernadero({
      usuarioId: req.usuario.id,
      planta,
      humedad,
      temperatura,
      luz
    });

    const guardado = await nuevoRegistro.save();
    res.status(201).json(guardado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al guardar el registro' });
  }
});

//BORRA UNICAMENTE SI EL REGISTRO PERTENECE AL USUARIO AUTENTICADO (DELETE)
router.delete('/:id', async (req, res) => {
  try {
    const eliminado = await RegistroInvernadero.findOneAndDelete({
      _id: req.params.id,
      usuarioId: req.usuario.id
    });

    if (!eliminado) {
      return res.status(404).json({ mensaje: 'Registro no encontrado o no autorizado' });
    }

    res.json({ mensaje: 'Registro eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar el registro' });
  }
});

module.exports = router;
