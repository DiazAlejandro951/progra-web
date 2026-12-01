

"use strict";

// 1. CONFIGURACIÓN DE TMDB
const API_KEY = "11407fa751e32f35f2a2395782564451";
const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/";
const IDIOMA = "es-ES";

// 2. ESTADO GENERAL
const estado = {
  vistaActual: "inicio",
  peliculaDestacada: null,
  paginaPeliculas: 1,
  paginaSeries: 1,
  paginaAnimadas: 1,
  filtroPelicula: "popular",
  filtroSerie: "popular",
  filtroAnimacion: "todo",
  generoActual: 28,
  resultadosBusqueda: [],
  temporizadorBusqueda: null
};

const nombresGeneros = {
  12: "Aventura", 14: "Fantasía", 16: "Animación", 18: "Drama",
  27: "Terror", 28: "Acción", 35: "Comedia", 36: "Historia",
  37: "Western", 53: "Suspenso", 80: "Crimen", 99: "Documental",
  878: "Ciencia ficción", 9648: "Misterio", 10402: "Música",
  10749: "Romance", 10751: "Familia", 10759: "Acción y aventura",
  10765: "Ciencia ficción y fantasía", 10768: "Guerra y política"
};

// 3. ELEMENTOS DEL DOM
const elemento = (id) => document.getElementById(id);
const modalDetalle = () => bootstrap.Modal.getOrCreateInstance(elemento("modalDetalle"));

// 4. FUNCIONES GENERALES
function mostrarAviso(mensaje) {
  const aviso = elemento("notificacion");
  aviso.textContent = mensaje;
  aviso.classList.add("notificacion--visible");
  window.clearTimeout(mostrarAviso.temporizador);
  mostrarAviso.temporizador = window.setTimeout(() => aviso.classList.remove("notificacion--visible"), 3200);
}

function mostrarEstado(contenedor, mensaje, error = false) {
  const clase = error ? "estado-catalogo__error" : "";
  contenedor.innerHTML = `<div class="estado-catalogo ${clase}"><i class="bi ${error ? "bi-exclamation-circle" : "bi-film"}"></i>${mensaje}</div>`;
}

function escaparHTML(valor = "") {
  return String(valor).replace(/[&<>"']/g, (caracter) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
  })[caracter]);
}

function urlImagen(ruta, tamano = "w500") {
  return ruta ? `${IMAGE_URL}${tamano}${ruta}` : "";
}

function obtenerTitulo(item) {
  return item.title || item.name || item.original_title || item.original_name || "Sin título";
}

function obtenerFecha(item) {
  return item.release_date || item.first_air_date || "";
}

function obtenerAnio(item) {
  const fecha = obtenerFecha(item);
  return fecha ? fecha.substring(0, 4) : "Año desconocido";
}

function esSerie(item) {
  return item.media_type === "tv" || (!item.title && Boolean(item.name));
}

function tipoContenido(item) {
  return esSerie(item) ? "Serie" : "Película";
}

function validarAPIKey() {
  if (!API_KEY || API_KEY === "PEGA_AQUI_TU_API_KEY_V3") {
    mostrarAviso("Primero coloca tu API Key v3 en js/app.js.");
    return false;
  }
  return true;
}

// 5. CONEXIÓN CON TMDB
async function consultarTMDB(endpoint, parametros = {}) {
  if (!validarAPIKey()) throw new Error("Falta configurar la API Key v3.");
  const consulta = new URLSearchParams({
    api_key: API_KEY,
    language: IDIOMA,
    ...parametros
  });
  const respuesta = await fetch(`${API_URL}${endpoint}?${consulta.toString()}`);
  if (!respuesta.ok) {
    let detalle = "";
    try {
      const datos = await respuesta.json();
      detalle = datos.status_message || "";
    } catch (_) { /* La respuesta no contenía JSON. */ }
    throw new Error(detalle || `TMDB respondió con el estado ${respuesta.status}.`);
  }
  return respuesta.json();
}

// 6. TARJETAS DEL CATÁLOGO
function crearTarjeta(item) {
  const titulo = escaparHTML(obtenerTitulo(item));
  const poster = urlImagen(item.poster_path);
  const puntuacion = Number(item.vote_average || 0).toFixed(1);
  const tipo = tipoContenido(item);
  const id = Number(item.id);
  const serie = esSerie(item);

  return `
    <article class="tarjeta" role="button" tabindex="0" data-detalle-id="${id}" data-detalle-tipo="${serie ? "tv" : "movie"}" aria-label="Ver detalles de ${titulo}">
      <div class="tarjeta__poster">
        <img class="tarjeta__imagen" src="${poster || "https://placehold.co/500x750/241923/f5e8ed?text=VallePlay"}" alt="Póster de ${titulo}" loading="lazy">
        <span class="tarjeta__puntuacion"><i class="bi bi-star-fill"></i> ${puntuacion}</span>
        <span class="tarjeta__tipo">${tipo}</span>
        <div class="tarjeta__velo"><span class="tarjeta__ver"><i class="bi bi-plus-circle"></i> Ver detalles</span></div>
      </div>
      <div class="tarjeta__informacion">
        <h3 class="tarjeta__titulo">${titulo}</h3>
        <p class="tarjeta__detalle"><span>${obtenerAnio(item)}</span><span>${tipo}</span></p>
      </div>
    </article>`;
}

function renderizarCatalogo(contenedorId, resultados, mensajeVacio = "No encontramos contenido para mostrar.") {
  const contenedor = elemento(contenedorId);
  if (!contenedor) return;
  const lista = (resultados || []).filter((item) => item && item.id && item.poster_path);
  if (!lista.length) {
    mostrarEstado(contenedor, mensajeVacio);
    return;
  }
  contenedor.innerHTML = lista.map(crearTarjeta).join("");
}

// 7. PORTADA DINÁMICA CON PELÍCULAS EN ESTRENO
async function cargarPortada() {
  try {
    const datos = await consultarTMDB("/movie/now_playing", { page: 1, region: "BO" });
    const destacada = (datos.results || []).find((item) => item.backdrop_path && item.overview) || datos.results?.[0];
    if (!destacada) throw new Error("No hay películas destacadas disponibles.");
    estado.peliculaDestacada = { ...destacada, media_type: "movie" };

    elemento("portadaFondo").style.backgroundImage =
      `url("${urlImagen(destacada.backdrop_path, "original")}")`;
    elemento("portadaPreTitulo").textContent = "EN CARTELERA · VALLEPLAY";
    elemento("portadaTitulo").textContent = obtenerTitulo(destacada);
    elemento("portadaDescripcion").textContent = destacada.overview || "Descubre esta historia en VallePlay.";
    elemento("portadaDatos").innerHTML = `
      <span><i class="bi bi-star-fill"></i> ${Number(destacada.vote_average || 0).toFixed(1)} / 10</span>
      <span><i class="bi bi-calendar3"></i> ${obtenerAnio(destacada)}</span>
      <span><i class="bi bi-camera-reels"></i> Película</span>`;
    elemento("estadoPortada").innerHTML = '<span class="portada__punto"></span> Datos actualizados desde TMDB';
  } catch (error) {
    elemento("estadoPortada").textContent = error.message;
  }
}

// 8. CARGA DE INICIO
async function cargarInicio() {
  const tareas = [
    ["/movie/upcoming", "contenedorEstrenos"],
    ["/movie/popular", "contenedorPopulares"],
    ["/tv/popular", "contenedorSeriesInicio"]
  ];
  await Promise.all(tareas.map(async ([ruta, id]) => {
    try {
      const datos = await consultarTMDB(ruta);
      renderizarCatalogo(id, datos.results);
    } catch (error) {
      mostrarEstado(elemento(id), error.message, true);
    }
  }));
}

// 9. PELÍCULAS Y PAGINACIÓN
async function cargarPeliculas(pagina = 1) {
  estado.paginaPeliculas = pagina;
  const contenedor = elemento("contenedorPeliculas");
  mostrarEstado(contenedor, "Cargando películas...");
  try {
    const datos = await consultarTMDB(`/movie/${estado.filtroPelicula}`, { page: pagina, region: "BO" });
    renderizarCatalogo("contenedorPeliculas", datos.results);
    renderizarPaginacion("paginacionPeliculas", datos.page, Math.min(datos.total_pages, 500), cargarPeliculas);
  } catch (error) {
    mostrarEstado(contenedor, error.message, true);
  }
}

async function cargarSeries(pagina = 1) {
  estado.paginaSeries = pagina;
  const contenedor = elemento("contenedorSeries");
  mostrarEstado(contenedor, "Cargando series...");
  try {
    const datos = await consultarTMDB(`/tv/${estado.filtroSerie}`, { page: pagina });
    renderizarCatalogo("contenedorSeries", datos.results);
    renderizarPaginacion("paginacionSeries", datos.page, Math.min(datos.total_pages, 500), cargarSeries);
  } catch (error) {
    mostrarEstado(contenedor, error.message, true);
  }
}

function renderizarPaginacion(id, paginaActual, totalPaginas, callback) {
  const contenedor = elemento(id);
  if (!contenedor) return;
  const anterior = Math.max(1, paginaActual - 1);
  const siguiente = Math.min(totalPaginas, paginaActual + 1);
  contenedor.innerHTML = `
    <button class="paginacion__boton" data-pagina="${anterior}" ${paginaActual <= 1 ? "disabled" : ""} aria-label="Página anterior"><i class="bi bi-chevron-left"></i></button>
    <button class="paginacion__boton paginacion__boton--activo" disabled>${paginaActual}</button>
    <button class="paginacion__boton" data-pagina="${siguiente}" ${paginaActual >= totalPaginas ? "disabled" : ""} aria-label="Página siguiente"><i class="bi bi-chevron-right"></i></button>`;
  contenedor.querySelectorAll("[data-pagina]").forEach((boton) => {
    boton.addEventListener("click", () => callback(Number(boton.dataset.pagina)));
  });
}

// 10. PELÍCULAS Y SERIES ANIMADAS
async function cargarAnimadas(pagina = 1) {
  estado.paginaAnimadas = pagina;
  const contenedor = elemento("contenedorAnimadas");
  mostrarEstado(contenedor, "Preparando aventuras animadas...");
  try {
    let resultados = [];
    if (estado.filtroAnimacion === "peliculas") {
      const datos = await consultarTMDB("/discover/movie", { with_genres: 16, sort_by: "popularity.desc", page: pagina });
      resultados = datos.results || [];
      renderizarCatalogo("contenedorAnimadas", resultados);
      renderizarPaginacion("paginacionAnimadas", datos.page, Math.min(datos.total_pages, 500), cargarAnimadas);
      return;
    }
    if (estado.filtroAnimacion === "series") {
      const datos = await consultarTMDB("/discover/tv", { with_genres: 16, sort_by: "popularity.desc", page: pagina });
      resultados = (datos.results || []).map((item) => ({ ...item, media_type: "tv" }));
      renderizarCatalogo("contenedorAnimadas", resultados);
      renderizarPaginacion("paginacionAnimadas", datos.page, Math.min(datos.total_pages, 500), cargarAnimadas);
      return;
    }
    const [peliculas, series] = await Promise.all([
      consultarTMDB("/discover/movie", { with_genres: 16, sort_by: "popularity.desc", page: pagina }),
      consultarTMDB("/discover/tv", { with_genres: 16, sort_by: "popularity.desc", page: pagina })
    ]);
    resultados = [
      ...(peliculas.results || []).map((item) => ({ ...item, media_type: "movie" })),
      ...(series.results || []).map((item) => ({ ...item, media_type: "tv" }))
    ].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    renderizarCatalogo("contenedorAnimadas", resultados);
    renderizarPaginacion("paginacionAnimadas", pagina, Math.min(peliculas.total_pages, series.total_pages, 500), cargarAnimadas);
  } catch (error) {
    mostrarEstado(contenedor, error.message, true);
  }
}

// 11. GÉNEROS: COMBINA PELÍCULAS Y SERIES
async function cargarGenero(id) {
  estado.generoActual = Number(id);
  const nombre = nombresGeneros[id] || "Historias";
  elemento("tituloGenero").textContent = `${nombre} para ti`;
  const contenedor = elemento("contenedorGeneros");
  mostrarEstado(contenedor, `Buscando películas y series de ${nombre.toLowerCase()}...`);
  try {
    const parametros = { with_genres: id, sort_by: "popularity.desc", page: 1 };
    const [peliculas, series] = await Promise.all([
      consultarTMDB("/discover/movie", parametros),
      consultarTMDB("/discover/tv", parametros)
    ]);
    const mezcla = [
      ...(peliculas.results || []).map((item) => ({ ...item, media_type: "movie" })),
      ...(series.results || []).map((item) => ({ ...item, media_type: "tv" }))
    ].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    renderizarCatalogo("contenedorGeneros", mezcla, "Todavía no hay resultados para este género.");
  } catch (error) {
    mostrarEstado(contenedor, error.message, true);
  }
}

// 12. BUSCADOR MULTICONTENIDO
async function buscarContenido(termino) {
  const texto = termino.trim();
  if (texto.length < 2) {
    mostrarAviso("Escribe al menos dos caracteres para buscar.");
    return;
  }
  cambiarVista("busqueda");
  elemento("textoBusqueda").textContent = `Resultados para: “${texto}”`;
  mostrarEstado(elemento("contenedorBusqueda"), "Buscando en películas y series...");
  try {
    const datos = await consultarTMDB("/search/multi", { query: texto, include_adult: false, page: 1 });
    const resultados = (datos.results || []).filter((item) => item.media_type === "movie" || item.media_type === "tv");
    renderizarCatalogo("contenedorBusqueda", resultados, "No encontramos coincidencias. Prueba con otro título.");
  } catch (error) {
    mostrarEstado(elemento("contenedorBusqueda"), error.message, true);
  }
}

// 13. DETALLES DE UNA PELÍCULA O SERIE
async function abrirDetalle(id, tipo) {
  try {
    const datos = await consultarTMDB(`/${tipo}/${id}`, { append_to_response: "credits,videos" });
    const titulo = obtenerTitulo(datos);
    const fondo = urlImagen(datos.backdrop_path, "w1280");
    const poster = urlImagen(datos.poster_path);
    elemento("detalleFondo").style.backgroundImage = fondo
      ? `linear-gradient(0deg, #1b151d, transparent 70%), url("${fondo}")`
      : "linear-gradient(0deg, #1b151d, #432034)";
    elemento("detallePoster").style.backgroundImage = poster ? `url("${poster}")` : "";
    elemento("modalDetalleTitulo").textContent = titulo;
    elemento("detalleTipo").textContent = tipo === "tv" ? "SERIE · VALLEPLAY" : "PELÍCULA · VALLEPLAY";
    const fecha = datos.release_date || datos.first_air_date || "Fecha no disponible";
    const duracion = datos.runtime ? `${datos.runtime} min` : (datos.number_of_seasons ? `${datos.number_of_seasons} temporadas` : "");
    elemento("detalleMeta").innerHTML = `
      <span><i class="bi bi-star-fill text-warning"></i> ${Number(datos.vote_average || 0).toFixed(1)} / 10</span>
      <span><i class="bi bi-calendar3"></i> ${escaparHTML(fecha)}</span>
      ${duracion ? `<span><i class="bi bi-clock"></i> ${escaparHTML(duracion)}</span>` : ""}`;
    elemento("detalleSinopsis").textContent = datos.overview || "No hay una sinopsis disponible en español.";
    elemento("detalleGeneros").innerHTML = (datos.genres || []).map((genero) => `<span>${escaparHTML(genero.name)}</span>`).join("");
    modalDetalle().show();
  } catch (error) {
    mostrarAviso(`No se pudieron cargar los detalles: ${error.message}`);
  }
}

// 14. NAVEGACIÓN ENTRE VISTAS
function cambiarVista(nombre) {
  const destino = elemento(`vista-${nombre}`);
  if (!destino) return;
  document.querySelectorAll(".vista").forEach((vista) => vista.classList.remove("vista--activa"));
  destino.classList.add("vista--activa");
  document.querySelectorAll("[data-vista]").forEach((enlace) => {
    enlace.classList.toggle("encabezado__enlace--activo", enlace.dataset.vista === nombre);
  });
  estado.vistaActual = nombre;
  const menu = elemento("navegacionPrincipal");
  if (menu.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(menu).hide();
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Cada sección se carga al entrar por primera vez o al volver a visitarla.
  if (nombre === "peliculas") cargarPeliculas(estado.paginaPeliculas);
  if (nombre === "series") cargarSeries(estado.paginaSeries);
  if (nombre === "animadas") cargarAnimadas(estado.paginaAnimadas);
  if (nombre === "generos") cargarGenero(estado.generoActual);
}

function irA(nombre) {
  cambiarVista(nombre);
  history.replaceState(null, "", `#${nombre}`);
}

// 15. EVENTOS DE LA INTERFAZ
function configurarEventos() {
  document.querySelectorAll("[data-vista]").forEach((enlace) => {
    enlace.addEventListener("click", (evento) => {
      evento.preventDefault();
      irA(enlace.dataset.vista);
    });
  });

  document.querySelectorAll("[data-ir]").forEach((boton) => {
    boton.addEventListener("click", () => irA(boton.dataset.ir));
  });

  elemento("botonExplorar").addEventListener("click", () => irA("peliculas"));
  elemento("botonVerDestacado").addEventListener("click", () => {
    if (estado.peliculaDestacada) abrirDetalle(estado.peliculaDestacada.id, "movie");
  });

  elemento("formularioBusqueda").addEventListener("submit", (evento) => {
    evento.preventDefault();
    window.clearTimeout(estado.temporizadorBusqueda);
    buscarContenido(elemento("campoBusqueda").value);
  });

  elemento("campoBusqueda").addEventListener("input", () => {
    const texto = elemento("campoBusqueda").value;
    elemento("limpiarBusqueda").classList.toggle("busqueda__limpiar--visible", texto.length > 0);
    if (texto.trim().length >= 2) {
      window.clearTimeout(estado.temporizadorBusqueda);
      estado.temporizadorBusqueda = window.setTimeout(() => buscarContenido(texto), 550);
    }
  });

  elemento("limpiarBusqueda").addEventListener("click", () => {
    elemento("campoBusqueda").value = "";
    elemento("limpiarBusqueda").classList.remove("busqueda__limpiar--visible");
    elemento("campoBusqueda").focus();
  });

  document.querySelectorAll("[data-filtro-pelicula]").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll("[data-filtro-pelicula]").forEach((item) => item.classList.remove("filtro-chip--activo"));
      boton.classList.add("filtro-chip--activo");
      estado.filtroPelicula = boton.dataset.filtroPelicula;
      cargarPeliculas(1);
    });
  });

  document.querySelectorAll("[data-filtro-serie]").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll("[data-filtro-serie]").forEach((item) => item.classList.remove("filtro-chip--activo"));
      boton.classList.add("filtro-chip--activo");
      estado.filtroSerie = boton.dataset.filtroSerie;
      cargarSeries(1);
    });
  });

  document.querySelectorAll("[data-filtro-animacion]").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll("[data-filtro-animacion]").forEach((item) => item.classList.remove("filtro-chip--activo"));
      boton.classList.add("filtro-chip--activo");
      estado.filtroAnimacion = boton.dataset.filtroAnimacion;
      cargarAnimadas(1);
    });
  });

  elemento("listaGeneros").addEventListener("click", (evento) => {
    const boton = evento.target.closest("[data-genero]");
    if (!boton) return;
    document.querySelectorAll("[data-genero]").forEach((item) => item.classList.remove("genero-chip--activo"));
    boton.classList.add("genero-chip--activo");
    cargarGenero(boton.dataset.genero);
  });

  // Delegación: funciona también con tarjetas que llegan después desde la API.
  document.addEventListener("click", (evento) => {
    const tarjeta = evento.target.closest("[data-detalle-id]");
    if (tarjeta) abrirDetalle(tarjeta.dataset.detalleId, tarjeta.dataset.detalleTipo);
  });
  document.addEventListener("keydown", (evento) => {
    const tarjeta = evento.target.closest("[data-detalle-id]");
    if (tarjeta && (evento.key === "Enter" || evento.key === " ")) {
      evento.preventDefault();
      abrirDetalle(tarjeta.dataset.detalleId, tarjeta.dataset.detalleTipo);
    }
  });

  elemento("formularioLogin").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const correo = elemento("correoLogin").value.trim();
    const clave = elemento("claveLogin").value;
    if (!correo || clave.length < 4) {
      elemento("mensajeLogin").textContent = "Completa los campos correctamente.";
      return;
    }
    // Login demostrativo: no representa autenticación segura ni valida usuarios reales.
    localStorage.setItem("valleplayUsuario", correo);
    elemento("mensajeLogin").textContent = `Bienvenido, ${correo}. Acceso demostrativo iniciado.`;
    mostrarAviso("Sesión demostrativa iniciada.");
  });
}

// 16. INICIALIZACIÓN
document.addEventListener("DOMContentLoaded", async () => {
  elemento("anioActual").textContent = new Date().getFullYear();
  configurarEventos();

  if (!validarAPIKey()) {
    ["contenedorEstrenos", "contenedorPopulares", "contenedorSeriesInicio"].forEach((id) => {
      mostrarEstado(elemento(id), "Configura tu API Key v3 en js/app.js para cargar el catálogo.");
    });
    elemento("estadoPortada").textContent = "Falta configurar la API Key v3.";
    return;
  }

  await Promise.all([cargarPortada(), cargarInicio()]);
  const hash = window.location.hash.replace("#", "");
  if (["inicio", "peliculas", "series", "animadas", "generos", "login"].includes(hash) && hash !== "inicio") {
    cambiarVista(hash);
  }
});
