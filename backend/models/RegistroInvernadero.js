const mongoose = require('mongoose');

const registroInvernaderoSchema = new mongoose.Schema({
  usuarioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Usuario',
    required: true
  },
  planta: {
    type: String,
    required: true,
    trim: true
  },
  humedad: {
    type: Number,
    required: true
  },
  temperatura: {
    type: Number,
    required: true
  },
  luz: {
    type: Number,
    required: true
  },
  fecha: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('RegistroInvernadero', registroInvernaderoSchema);
