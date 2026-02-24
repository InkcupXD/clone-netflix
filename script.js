const apiKey = '16fd36ca6d5933beac71b9a6e7b5b441';
const baseUrl = 'https://api.themoviedb.org/3';
const imageBaseUrl = 'https://image.tmdb.org/t/p/w500';
const backdropBaseUrl = 'https://image.tmdb.org/t/p/original';

let currentPage = 1;
let currentType = 'home'; // 'home', 'movie', 'tv', 'search'
let isLoading = false;
let querySearch = '';

const mainContent = document.getElementById('main-content');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');

// Navigation Events
document.getElementById('home-link').onclick = () => changeView('home');
document.getElementById('movies-link').onclick = () => changeView('movie');
document.getElementById('tv-link').onclick = () => changeView('tv');

// Start
changeView('home');

async function changeView(view) {
    currentType = view;
    currentPage = 1;
    mainContent.innerHTML = '';
    window.scrollTo(0,0);
    updateNav(view);
    
    if (view === 'home') {
        await loadHomeRow();
    }
    loadMore();
}

function updateNav(view) {
    document.querySelectorAll('nav a').forEach(a => a.classList.remove('active'));
    if(view !== 'search') document.getElementById(`${view === 'home' ? 'home' : view}-link`).classList.add('active');
}

async function loadHomeRow() {
    const movies = await fetchData(`${baseUrl}/movie/popular?api_key=${apiKey}&language=es&page=1`);
    const tv = await fetchData(`${baseUrl}/tv/popular?api_key=${apiKey}&language=es&page=1`);
    
    mainContent.innerHTML += createCarousel('Películas Populares', movies.results, 'movie');
    mainContent.innerHTML += createCarousel('Series Populares', tv.results, 'tv');
    mainContent.innerHTML += `<h2 style="margin-top:40px">Explorar Todo</h2><div id="infinite-grid" class="grid"></div>`;
}

async function loadMore() {
    if (isLoading) return;
    isLoading = true;

    let url = '';
    if (currentType === 'home') url = `${baseUrl}/trending/all/week?api_key=${apiKey}&language=es&page=${currentPage}`;
    else if (currentType === 'movie') url = `${baseUrl}/movie/upcoming?api_key=${apiKey}&language=es&page=${currentPage}`;
    else if (currentType === 'tv') url = `${baseUrl}/tv/top_rated?api_key=${apiKey}&language=es&page=${currentPage}`;
    else if (currentType === 'search') url = `${baseUrl}/search/multi?api_key=${apiKey}&language=es&query=${querySearch}&page=${currentPage}`;

    const data = await fetchData(url);
    if (data.results) {
        appendGrid(data.results);
        currentPage++;
    }
    isLoading = false;
}

function appendGrid(items) {
    let grid = document.getElementById('infinite-grid');
    if (!grid) {
        mainContent.innerHTML += `<div id="infinite-grid" class="grid"></div>`;
        grid = document.getElementById('infinite-grid');
    }

    items.forEach(item => {
        if (!item.poster_path) return;
        // Logic to determine type
        const type = item.media_type || (item.title ? 'movie' : 'tv');
        
        const card = document.createElement('div');
        card.className = 'card';
        card.onclick = () => showDetails(item.id, type);
        card.innerHTML = `<img src="${imageBaseUrl}${item.poster_path}" alt="${item.title || item.name}">`;
        grid.appendChild(card);
    });
}

function createCarousel(title, items, type) {
    return `<div class="carousel">
        <h2>${title}</h2>
        <div class="carousel-container">
            ${items.map(item => `
                <div class="carousel-item" onclick="showDetails(${item.id}, '${type}')">
                    <img src="${imageBaseUrl}${item.poster_path}">
                </div>
            `).join('')}
        </div>
    </div>`;
}

/* DETAILS & ACTORS */
async function showDetails(id, type) {
    modal.style.display = 'block';
    modalBody.innerHTML = '<h2 style="padding:50px; text-align:center">Cargando...</h2>';

    try {
        const details = await fetchData(`${baseUrl}/${type}/${id}?api_key=${apiKey}&language=es`);
        const credits = await fetchData(`${baseUrl}/${type}/${id}/credits?api_key=${apiKey}&language=es`);
        const videos = await fetchData(`${baseUrl}/${type}/${id}/videos?api_key=${apiKey}`);
        
        const trailer = videos.results.find(v => v.type === 'Trailer' && v.site === 'YouTube');
        const castHtml = credits.cast.slice(0, 10).map(actor => `
            <div class="cast-item" onclick="showActor(${actor.id})">
                <img src="${actor.profile_path ? imageBaseUrl + actor.profile_path : 'https://via.placeholder.com/80?text=Actor'}">
                <p>${actor.name}</p>
            </div>
        `).join('');

        modalBody.innerHTML = `
            <img class="modal-header-img" src="${backdropBaseUrl}${details.backdrop_path || details.poster_path}">
            <div class="modal-info">
                <h1 style="color:var(--accent)">${details.title || details.name}</h1>
                <p style="font-size:1.1rem; line-height:1.6">${details.overview || 'Sin descripción disponible.'}</p>
                <div class="meta" style="color:#aaa; margin-bottom:20px;">
                    <span>Fecha: ${details.release_date || details.first_air_date}</span> | 
                    <span>⭐ ${details.vote_average.toFixed(1)}</span>
                </div>
                
                <h3>Reparto Principal</h3>
                <div class="cast-container">${castHtml}</div>

                ${trailer ? `<h3>Tráiler</h3><div class="trailer-box">
                    <iframe width="100%" height="400" src="https://www.youtube.com/embed/${trailer.key}" frameborder="0" allowfullscreen></iframe>
                </div>` : '<p style="margin-top:20px; color:#666">Tráiler no disponible</p>'}
            </div>
        `;
    } catch (error) {
        modalBody.innerHTML = "<h2>Error al cargar datos.</h2>";
    }
}

async function showActor(id) {
    modalBody.innerHTML = '<h2 style="padding:50px; text-align:center">Cargando perfil...</h2>';
    const actor = await fetchData(`${baseUrl}/person/${id}?api_key=${apiKey}&language=es`);
    const credits = await fetchData(`${baseUrl}/person/${id}/combined_credits?api_key=${apiKey}&language=es`);

    const knownFor = credits.cast.sort((a,b) => b.popularity - a.popularity).slice(0, 10);

    modalBody.innerHTML = `
        <div style="padding:40px">
            <div style="display:flex; gap:30px; flex-wrap:wrap">
                <img src="${actor.profile_path ? imageBaseUrl + actor.profile_path : ''}" style="width:200px; border-radius:10px">
                <div style="flex:1; min-width:300px">
                    <h1 style="color:var(--accent)">${actor.name}</h1>
                    <p><strong>Nacimiento:</strong> ${actor.birthday || 'No disponible'}</p>
                    <p style="line-height:1.5">${actor.biography || 'No hay biografía disponible.'}</p>
                </div>
            </div>
            <h3>Conocido por:</h3>
            <div class="cast-container">
                ${knownFor.map(item => `
                    <div class="cast-item" style="min-width:120px" onclick="showDetails(${item.id}, '${item.media_type}')">
                        <img src="${item.poster_path ? imageBaseUrl + item.poster_path : 'https://via.placeholder.com/80'}" style="border-radius:4px; height:150px; width:100px; object-fit:cover">
                        <p>${item.title || item.name}</p>
                    </div>
                `).join('')}
            </div>
            <button onclick="closeModal()" style="margin-top:20px; padding:10px 20px; background:var(--accent); color:white; border:none; cursor:pointer">Volver</button>
        </div>
    `;
}

/* SEARCH & HELPERS */
async function search() {
    const val = document.getElementById('search-input').value.trim();
    if (!val) return;
    querySearch = val;
    changeView('search');
}

async function fetchData(url) {
    try {
        const res = await fetch(url);
        return await res.json();
    } catch (e) { return {}; }
}

function closeModal() { modal.style.display = 'none'; }

// Intersection Observer for Infinite Scroll
const observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
        loadMore();
    }
}, { threshold: 0.1 });

observer.observe(document.getElementById('load-more-trigger'));

// Header scroll effect
window.addEventListener('scroll', () => {
    const header = document.getElementById('main-header');
    if (window.scrollY > 50) header.classList.add('scrolled');
    else header.classList.remove('scrolled');
});