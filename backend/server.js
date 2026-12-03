require('dotenv').config();
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');
const registrosRoutes = require('./routes/registros.routes');

const app = express();

conectarDB();

app.use(cors());
app.use(express.json());

//REEMPLAZAR POR authJwt.js
const mockAuth = (req, res, next) => {
  req.usuario = { id: '654321654321654321654321' };
  next();
};

app.use('/api/registros', mockAuth, registrosRoutes);

app.get('/api/health', (req, res) => {
  res.json({ estado: 'OK', mensaje: 'API GreenHome operativa' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`API GreenHome escuchando solo en http://127.0.0.1:${PORT}`);
});
