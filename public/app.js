
let recetasOriginales = [];
let recetasIniciales = [];   // copia permanente

// Siempre guardamos ids como STRING
let favoritos = JSON.parse(localStorage.getItem("favoritos") || "[]");



function toggleFavorito(receta, boton) {
    const id = String(receta.id);  // 👈 siempre string

    if (favoritos.includes(id)) {
        // quitar de favoritos
        favoritos = favoritos.filter(f => f !== id);
        boton.classList.remove("fav-activo");
        mostrarToast("Receta quitada de favoritos ❌");
    } else {
        // agregar a favoritos
        favoritos.push(id);
        boton.classList.add("fav-activo");
        mostrarToast("Añadida a favoritos ⭐");
    }

    localStorage.setItem("favoritos", JSON.stringify(favoritos));
}

// 🔌 Obtener recetas desde el backend
fetch('/recetas')
    .then(res => res.json())
    .then(data => {
        recetasOriginales = data;

        // COPIA FIJA PARA VOLVER AL INICIO
        recetasIniciales = [...data];

        mostrarRecetas(data);
    });



// 🌙 MODO OSCURO
document.getElementById('modoOscuro')?.addEventListener('click', () => {
    document.body.classList.toggle('dark');
});


// 🅰️ ORDENAR A-Z
function ordenarAZ() {
    recetasOriginales.sort((a, b) => a.titulo.localeCompare(b.titulo));
    mostrarRecetas(recetasOriginales);
}

// 🆉 ORDENAR Z-A
function ordenarZA() {
    recetasOriginales.sort((a, b) => b.titulo.localeCompare(a.titulo));
    mostrarRecetas(recetasOriginales);
}



// 📌 MOSTRAR RECETAS
function mostrarRecetas(recetas) {
    const lista = document.getElementById('lista');
    lista.innerHTML = "";

    recetas.forEach(r => {
        const item = document.createElement('div');
        item.classList.add('tarjeta');
        if (r.esUsuario) item.classList.add("tarjeta-user");

        const esFav = favoritos.includes(String(r.id));  // 👈 importante

        item.innerHTML = `
            <div class="overlay">
                ${r.imagen ? `<img src="${r.imagen}" class="foto">` : ""}
                <div class="titulo-overlay">${r.titulo}</div>
            </div>

            <div class="acciones-tarjeta">
                <button class="btnMostrar">Ver detalles</button>
                <button class="btnFav ${esFav ? 'fav-activo' : ''}" title="Marcar como favorito">
                    ⭐
                </button>
            </div>
        `;

        // --- Ver detalles ---
        item.querySelector('.btnMostrar').addEventListener('click', async (ev) => {
            ev.stopPropagation();

            if (r.preparacion === "Haz clic en 'ver detalles' para ver la preparación") {
                const datos = await fetch(`https://www.themealdb.com/api/json/v1/1/lookup.php?i=${r.id}`)
                    .then(x => x.json());

                const meal = datos.meals[0];
                r.ingredientes = extraerIngredientes(meal);
                r.preparacion = meal.strInstructions;
                r.imagen = meal.strMealThumb;
            }

            abrirModal(r);
        });

        // --- Favorito ---
        const btnFav = item.querySelector('.btnFav');
        btnFav.addEventListener('click', (ev) => {
            ev.stopPropagation();
            toggleFavorito(r, btnFav);
        });

        lista.appendChild(item);
    });
}




// 🍗 EXTRAER INGREDIENTES DE API
function extraerIngredientes(m) {
    const ing = [];
    for (let i = 1; i <= 20; i++) {
        const item = m[`strIngredient${i}`];
        if (item) ing.push(item);
    }
    return ing;
}



// 📌 MODAL DE RECETA (corregido y fuera de mostrarRecetas)
function abrirModal(r) {

    document.getElementById("modalTitulo").innerText = r.titulo;
    document.getElementById("modalImagen").src = r.imagen || "img/default.png";

    const listaIng = document.getElementById("modalIngredientes");
    listaIng.innerHTML = "";
    r.ingredientes.forEach(i => {
        const li = document.createElement("li");
        li.textContent = i;
        listaIng.appendChild(li);
    });

    document.getElementById("modalPreparacion").innerText = r.preparacion;
    document.getElementById("modalReceta").style.display = "flex";
}

// Cerrar modal
document.getElementById("cerrarModal").onclick = () => {
    document.getElementById("modalReceta").style.display = "none";
};



// 🔍 BUSCADOR (LOCAL + API)
document.getElementById('buscador').addEventListener('input', async (e) => {
    ocultarFlip();
    const texto = e.target.value.toLowerCase().trim();

    if (texto === "") {
        mostrarRecetas(recetasOriginales);
        resetUI();
        return;
    }

    const filtradas = recetasOriginales.filter(r =>
        r.titulo.toLowerCase().includes(texto)
    );

    if (filtradas.length > 0) {
        mostrarRecetas(filtradas);
    } else {
        const recetasAPI = await buscarEnAPI(texto);
        mostrarRecetas(recetasAPI);
    }
});



// 🔎 BUSCAR EN API POR TEXTO
async function buscarEnAPI(texto) {
    const data = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${texto}`)
        .then(r => r.json());

    if (!data.meals) return [];

    return data.meals.map(m => ({
        id: m.idMeal,
        titulo: m.strMeal,
        ingredientes: extraerIngredientes(m),
        preparacion: m.strInstructions,
        imagen: m.strMealThumb
    }));
}



// 🎯 MOSTRAR TODAS LAS CATEGORÍAS DE LA API
async function mostrarCategorias() {
    ocultarFlip();

    const data = await fetch("https://www.themealdb.com/api/json/v1/1/categories.php")
        .then(r => r.json());

    const categorias = data.categories;

    const lista = document.getElementById('lista');
    lista.innerHTML = "";

    categorias.forEach(cat => {
        const div = document.createElement("div");
        div.classList.add("tarjeta", "categoria-card");

        div.innerHTML = `
            <div class="overlay">
                <img src="${cat.strCategoryThumb}" class="foto">
                <div class="titulo-overlay">${cat.strCategory}</div>
            </div>
        `;

        div.onclick = () => cargarCategoria(cat.strCategory);

        lista.appendChild(div);
    });
}



// 🎯 CARGAR LAS RECETAS DE UNA CATEGORÍA
async function cargarCategoria(nombreCategoria) {
    ocultarFlip();
    const data = await fetch(`https://www.themealdb.com/api/json/v1/1/filter.php?c=${nombreCategoria}`)
        .then(r => r.json());

    const recetas = data.meals.map(m => ({

        id: m.idMeal,
        titulo: m.strMeal,
        imagen: m.strMealThumb,
        ingredientes: ["Haz clic en 'ver detalles' para ver ingredientes"],
        preparacion: "Haz clic en 'ver detalles' para ver la preparación"
    }));

    recetasOriginales = [...recetas]; // copia temporal sin afectar las originales

    mostrarRecetas(recetas);
}



// 🌟 BOTÓN DE RECETA ALEATORIA
document.getElementById("btnRandom").addEventListener("click", cargarRecetaAleatoria);

async function cargarRecetaAleatoria() {

    ocultarFlip();
    window.scrollTo({ top: 0, behavior: "smooth" });

    const card = document.getElementById("cardRandom");
    card.style.display = "block";

    const data = await fetch("https://www.themealdb.com/api/json/v1/1/random.php")
        .then(r => r.json());

    const meal = data.meals[0];
    const ingredientes = extraerIngredientes(meal);

    document.getElementById("randomContent").innerHTML = `
        <h2>${meal.strMeal}</h2>
        <img src="${meal.strMealThumb}" style="width:100%; border-radius:10px; margin:10px 0;">
        
        <p><strong>Ingredientes:</strong><br>${ingredientes.join(", ")}</p>

        <p><strong>Preparación:</strong><br>${meal.strInstructions}</p>
    `;

    setTimeout(() => {
        card.classList.add("active");
    }, 100);
}



function ocultarFlip() {
    const card = document.getElementById("cardRandom");
    card.classList.remove("active");
    card.style.display = "none";
}

function scrollToRecetas() {
    document.getElementById("contenedorRecetas").scrollIntoView({
        behavior: "smooth"
    });
}

document.getElementById("btnReset").addEventListener("click", resetUI);

document.getElementById("btnVerFavs").addEventListener("click", () => {
    const soloFavs = recetasOriginales.filter(r => favoritos.includes(String(r.id)));

    if (soloFavs.length === 0) {
        mostrarToast("No tienes recetas favoritas aún ⭐");
    }

    mostrarRecetas(soloFavs);
    window.scrollTo({ top: 0, behavior: "smooth" });
});



function resetUI() {

    ocultarFlip();

    // Borrar buscador
    document.getElementById("buscador").value = "";

    // Restaurar recetas originales
    mostrarRecetas(recetasIniciales);

    // Restaurar variable dinámica también
    recetasOriginales = [...recetasIniciales];

    // Volver arriba
    window.scrollTo({ top: 0, behavior: "smooth" });
}
function mostrarToast(mensaje) {
    const toast = document.getElementById("toast");
    const txt = document.getElementById("toastMsg");

    txt.textContent = mensaje;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

document.getElementById("formReceta").addEventListener("submit", (e) => {
    e.preventDefault();

    const nueva = {
        id: Date.now().toString(),
        titulo: document.getElementById("titulo").value.trim(),
        ingredientes: document.getElementById("ingredientes").value.split(",").map(x => x.trim()),
        preparacion: document.getElementById("preparacion").value.trim(),
        imagen: "",
        esUsuario: true   // ✔ ahora se centra
    };

    recetasOriginales.push(nueva);

    mostrarRecetas(recetasOriginales);

    mostrarToast("Receta agregada con éxito 🎉");

    e.target.reset();

    scrollToRecetas();
});




