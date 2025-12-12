// backend-cine/routes/movies.js
const express = require('express');
const router = express.Router();
const axios = require('axios');
const pool = require('../db');

// Configuración de TMDB
const TMDB_URL = 'https://api.themoviedb.org/3';
const API_KEY = process.env.TMDB_API_KEY;


router.get('/search', async (req, res) => {
    const { query } = req.query;
    try {
        const response = await axios.get(`${TMDB_URL}/search/movie`, {
            params: { 
                api_key: API_KEY, 
                query: query, 
                language: 'es-ES' 
            }
        });
        res.json(response.data.results);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error buscando películas' });
    }
});


router.get('/genre/:genreId', async (req, res) => {
    const { genreId } = req.params;
    try {
        const response = await axios.get(`${TMDB_URL}/discover/movie`, {
            params: { 
                api_key: API_KEY, 
                language: 'es-ES', 
                with_genres: genreId, // Filtro de TMDB para categorías
                sort_by: 'popularity.desc' // Las más populares primero
            }
        });
        res.json(response.data.results);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error buscando género' });
    }
});


router.get('/:id', async (req, res) => {
    const { id } = req.params; // ID de TMDB

    try {
        // PASO A: Pedir datos a TMDB + ACTORES (append_to_response=credits)
        const tmdbRes = await axios.get(`${TMDB_URL}/movie/${id}`, {
            params: { 
                api_key: API_KEY, 
                language: 'es-ES',
                append_to_response: 'credits' 
            }
        });
        const movie = tmdbRes.data;

        // Preparamos los géneros como texto
        const genres = movie.genres ? movie.genres.map(g => g.name).join(', ') : '';
        
        // Extraemos los 5 actores principales
        const actors = movie.credits && movie.credits.cast 
            ? movie.credits.cast.slice(0, 5).map(a => a.name).join(', ') 
            : 'Desconocido';

        // PASO B: Guardar o Actualizar en PostgreSQL (Cacheo)
        const saveQuery = `
            INSERT INTO movies (external_id, title, poster_path, release_date, genres, overview, actors)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            ON CONFLICT (external_id) 
            DO UPDATE SET title = $2, poster_path = $3, release_date = $4, genres = $5, overview = $6, actors = $7
            RETURNING id;
        `;
        
        const dbResult = await pool.query(saveQuery, [
            movie.id, 
            movie.title, 
            movie.poster_path, 
            movie.release_date || null, 
            genres, 
            movie.overview,
            actors // Guardamos los actores
        ]);

        const internalMovieId = dbResult.rows[0].id; // ID interno de tu BD

        // PASO C: Buscar los comentarios locales
        const reviewsQuery = `
            SELECT r.*, u.username, u.role 
            FROM reviews r
            JOIN users u ON r.user_id = u.id
            WHERE r.movie_id = $1
            ORDER BY r.created_at DESC
        `;
        const reviewsResult = await pool.query(reviewsQuery, [internalMovieId]);

        // PASO D: Devolver todo mezclado al Frontend
        res.json({
            ...movie, // Datos de TMDB
            internal_id: internalMovieId, // Tu ID local para los reviews
            actors_text: actors, // Actores listos para mostrar
            local_reviews: reviewsResult.rows // Comentarios
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Error procesando la película' });
    }
});

module.exports = router;