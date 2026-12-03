require('dotenv').config();
const express = require('express');
const cors = require('cors');
const conectarDB = require('./config/db');
const authRoutes = require('./routes/auth.routes');
const registrosRoutes = require('./routes/registros.routes');
const verificarToken = require('./middlewares/authJwt');

const app = express();

conectarDB();

app.use(cors());
app.use(express.json());

app.use('/api', authRoutes);

app.use('/api/registros', verificarToken, registrosRoutes);

app.get('/api/health', (req, res) => {
  res.json({ estado: 'OK', mensaje: 'API GreenHome operativa' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '127.0.0.1', () => {
  console.log(`API GreenHome escuchando solo en http://127.0.0.1:${PORT}`);
});
