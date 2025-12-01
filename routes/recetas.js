const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// GET /recetas - devuelve todas las recetas
router.get('/', (req, res) => {
    const archivo = path.join(__dirname, '..', 'data', 'recetas.json');
    const data = fs.readFileSync(archivo, 'utf8');
    const recetas = JSON.parse(data);
    res.json(recetas);
});

module.exports = router;
