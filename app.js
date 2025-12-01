const express = require('express');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;


console.log("=== USANDO app.js DE RECETAS-APP ===");

// Servir carpeta "public" como estática
app.use(express.static(path.join(__dirname, 'public')));

const recetasRoutes = require('./routes/recetas');
app.use('/recetas', recetasRoutes);

// Ruta principal "/"
app.get('/', (req, res) => {
    console.log("🔥 El navegador pidió la ruta /");
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});


app.listen(port, () => {
    console.log(`Servidor escuchando en el puerto ${port}`);
});
function exportarJSON() {
    const data = JSON.stringify(recetasOriginales, null, 2);

    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = "recetas_exportadas.json";
    a.click();

    URL.revokeObjectURL(url);
}
