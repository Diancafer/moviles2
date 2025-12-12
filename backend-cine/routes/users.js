const express = require('express');
const router = express.Router();
const pool = require('../db');

// Registro
router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const result = await pool.query(
            'INSERT INTO users (username, email, password, role) VALUES ($1, $2, $3, $4) RETURNING *',
            [username, email, password, 'normal']
        );
        res.json({ user: result.rows[0] });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Login (Por CORREO para evitar confusiones)
router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const result = await pool.query(
            'SELECT * FROM users WHERE email = $1 AND password = $2',
            [email, password]
        );
        if (result.rows.length > 0) res.json({ user: result.rows[0] });
        else res.status(401).json({ error: 'Credenciales incorrectas' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// NUEVO: Actualizar Usuario
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { username, email, password } = req.body;
    try {
        const result = await pool.query(
            'UPDATE users SET username=$1, email=$2, password=$3 WHERE id=$4 RETURNING *',
            [username, email, password, id]
        );
        res.json({ user: result.rows[0], message: 'Perfil actualizado' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// NUEVO: Borrar Cuenta (Y sus comentarios)
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        // Primero borramos sus reviews para no romper la BD
        await pool.query('DELETE FROM reviews WHERE user_id = $1', [id]);
        // Luego borramos al usuario
        await pool.query('DELETE FROM users WHERE id = $1', [id]);
        res.json({ message: 'Cuenta eliminada' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;