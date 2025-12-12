const express = require('express');
const router = express.Router();
const pool = require('../db');

// Crear
router.post('/', async (req, res) => {
    const { user_id, movie_id, rating, comment } = req.body;
    try {
        await pool.query(
            'INSERT INTO reviews (user_id, movie_id, rating, comment) VALUES ($1, $2, $3, $4)',
            [user_id, movie_id, rating, comment]
        );
        res.json({ message: 'OK' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// Borrar
router.delete('/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM reviews WHERE id = $1', [id]);
        res.json({ message: 'Eliminado' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// NUEVO: Editar Comentario (PUT)
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { rating, comment } = req.body;
    try {
        await pool.query(
            'UPDATE reviews SET rating=$1, comment=$2 WHERE id=$3',
            [rating, comment, id]
        );
        res.json({ message: 'Actualizado' });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;