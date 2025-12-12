const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Conectar las rutas
app.use('/api/users', require('./routes/users'));
app.use('/api/movies', require('./routes/movies'));
app.use('/api/reviews', require('./routes/reviews'));

app.listen(3000, '0.0.0.0', () => {
    console.log('🚀 SERVIDOR CORRIENDO EN PUERTO 3000');
});