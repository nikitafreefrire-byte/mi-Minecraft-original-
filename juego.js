// 1. Configuración del Motor 3D y Optimización para Celular
const canvas = document.getElementById('lienzoJuego');
const escena = new THREE.Scene();
escena.background = new THREE.Color('#87CEEB'); // Cielo azul de Minecraft
escena.fog = new THREE.FogExp2('#87CEEB', 0.05); // Niebla para evitar lag

// Adaptar el juego al tamaño de la pantalla del móvil automáticamente
canvas.width = window.innerWidth < 800 ? window.innerWidth - 20 : 800;
canvas.height = window.innerHeight < 600 ? window.innerHeight / 1.5 : 600;

const camara = new THREE.PerspectiveCamera(75, canvas.width / canvas.height, 0.1, 1000);
// Posición inicial de Steve (Ojos a la altura y = 3.5)
let steve = { position: new THREE.Vector3(0, 3.5, 0), rotation: new THREE.Vector3(0, 0, 0) };
camara.position.copy(steve.position);

// Renderizador configurado en modo alto rendimiento para que vaya fluido
const renderizador = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: "high-performance" });
renderizador.setSize(canvas.width, canvas.height);
renderizador.setPixelRatio(Math.min(window.devicePixelRatio, 2));

// 2. Iluminación Optimizada (Evita que el procesador del cel se sature)
const luzAmbiental = new THREE.AmbientLight(0xffffff, 0.75);
escena.add(luzAmbiental);
const luzSol = new THREE.DirectionalLight(0xffffff, 0.4);
luzSol.position.set(10, 20, 10);
escena.add(luzSol);

// 3. Cargador de Texturas HD desde Internet
const cargadorTexturas = new THREE.TextureLoader();
const texturaPasto = cargadorTexturas.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/minecraft/atlas.png');
const texturaTierra = cargadorTexturas.load('https://images.unsplash.com/photo-1596401323381-817631da7bc6?w=200');
const texturaPiedra = cargadorTextTextures.load('https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=200');
const texturaMadera = cargadorTextTextures.load('https://images.unsplash.com/photo-1541185933-ef5d8ed016c2?w=200');
const texturaHojas = cargadorTextTextures.load('https://images.unsplash.com/photo-1533038590840-1cde6e668a91?w=200');

// Filtros de máximo rendimiento para rendimiento móvil de 60 FPS
[texturaPasto, texturaTierra, texturaPiedra, texturaMadera, texturaHojas].forEach(t => {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
});

const materiales = {
    pasto: new THREE.MeshBasicMaterial({ map: texturaPasto }),
    tierra: new THREE.MeshBasicMaterial({ map: texturaTierra }),
    piedra: new THREE.MeshBasicMaterial({ map: texturaPiedra }),
    madera: new THREE.MeshBasicMaterial({ map: texturaMadera }),
    hojas: new THREE.MeshBasicMaterial({ map: texturaHojas })
};

const geometriaCubo = new THREE.BoxGeometry(1, 1, 1);

// 4. GENERACIÓN DEL MUNDO (Montañas, Ríos, Cuevas y Casas)
const RADIO_MUNDO = 20; // Área visible optimizada alrededor del jugador

function generarMundo() {
    for (let x = -RADIO_MUNDO; x < RADIO_MUNDO; x++) {
        for (let z = -RADIO_MUNDO; z < RADIO_MUNDO; z++) {
            
            // Ondas matemáticas para simular relieve de montañas y valles
            let alturaMontaña = Math.floor((Math.sin(x * 0.15) * Math.cos(z * 0.15)) * 4) + 1;
            
            // Simular un río si el terreno baja demasiado
            let esRio = (Math.sin(x * 0.2) > 0.75);
            if (esRio) alturaMontaña = 0; // Se hunde el bloque creando el cauce del río

            for (let y = -3; y <= alturaMontaña; y++) {
                // Generar Cuevas: Dejar huecos aleatorios en las capas de piedra subterráneas
                if (y < 0 && Math.random() < 0.18) continue;

                let mat;
                if (y === alturaMontaña) {
                    mat = esRio ? materiales.piedra : materiales.pasto; // Orilla o río de piedra
                } else if (y > alturaMontaña - 2) {
                    mat = materiales.tierra;
                } else {
                    mat = materiales.piedra;
                }

                const bloque = new THREE.Mesh(geometriaCubo, mat);
                bloque.position.set(x, y, z);
                escena.add(bloque);
            }

            // Sembrar árboles aleatorios en las lomas de pasto
            if (!esRio && x % 6 === 0 && z % 6 === 0 && Math.random() > 0.4) {
                crearArbol(x, alturaMontaña + 1, z);
            }
        }
    }
    
    // Construir una estructura (Casa de Aldea) fija cerca del spawn
    crearCasaAldea(5, 1, -5);
}

// Función para armar árboles en 3D
function crearArbol(px, py, pz) {
    for (let h = 0; h < 3; h++) {
        const tronco = new THREE.Mesh(geometriaCubo, materiales.madera);
        tronco.position.set(px, py + h, pz);
        escena.add(tronco);
    }
    for (let dx = -1; dx <= 1; dx++) {
        for (let dz = -1; dz <= 1; dz++) {
            const hoja = new THREE.Mesh(geometriaCubo, materiales.hojas);
            hoja.position.set(px + dx, py + 3, pz + dz);
            escena.add(hoja);
        }
    }
}

// Función para armar Edificios / Casas
function crearCasaAldea(px, py, pz) {
    // Paredes de piedra
    for (let cx = 0; cx < 4; cx++) {
        for (let cz = 0; cz < 4; cz++) {
            for (let cy = 0; cy < 3; cy++) {
                if (cx === 0 || cx === 3 || cz === 0 || cz === 3) {
                    if (cy === 1 && cx === 2) continue; // Hueco para la puerta
                    const pared = new THREE.Mesh(geometriaCubo, materiales.piedra);
                    pared.position.set(px + cx, py + cy, pz + cz);
                    escena.add(pared);
                }
            }
        }
    }
    // Techo de madera
    for (let cx = 0; cx < 4; cx++) {
        for (let cz = 0; cz < 4; cz++) {
            const techo = new THREE.Mesh(geometriaCubo, materiales.madera);
            techo.position.set(px + cx, py + 3, pz + cz);
            escena.add(techo);
        }
    }
}

// Inicializar la generación
generarMundo();

// 5. CONTROLES DE MOVIMIENTO PARA CELULAR (Táctil)
let touchStart = false;
let oX = 0, oY = 0;

canvas.addEventListener('touchstart', (e) => {
    touchStart = true;
    oX = e.touches[0].clientX;
    oY = e.touches[0].clientY;
});

canvas.addEventListener('touchmove', (e) => {
    if (!touchStart) return;
    
    let deltaX = e.touches[0].clientX - oX;
    let deltaY = e.touches[0].clientY - oY;
    
    oX = e.touches[0].clientX;
    oY = e.touches[0].clientY;

    // Girar la mirada en 360 grados de Steve
    steve.rotation.y -= deltaX * 0.006;
    camara.rotation.set(0, 0, 0);
    camara.rotation.y = steve.rotation.y;
    
    // Caminar hacia adelante si deslizas el dedo de abajo hacia arriba de forma marcada
    if (deltaY < -2) {
        steve.position.x -= Math.sin(steve.rotation.y) * 0.25;
        steve.position.z -= Math.cos(steve.rotation.y) * 0.25;
        camara.position.copy(steve.position);
    }
});

canvas.addEventListener('touchend', () => touchStart = false);

// Soporte extra por si lo juegas con Mouse en PC
canvas.addEventListener('mousemove', (e) => {
    if (e.buttons === 1) {
        steve.rotation.y -= e.movementX * 0.005;
        camara.rotation.set(0, 0, 0);
        camara.rotation.y = steve.rotation.y;
    }
});

// 6. Botones de UI (Día y Noche)
document.getElementById('btnNoche').addEventListener('click', () => {
    escena.background.set('#1A1A2E');
    escena.fog.color.set('#1A1A2E');
    document.getElementById('horaDelDia').textContent = 'Noche';
});

document.getElementById('btnDia').addEventListener('click', () => {
    escena.background.set('#87CEEB');
    escena.fog.color.set('#87CEEB');
    document.getElementById('horaDelDia').textContent = 'Día';
});

// 7. Bucle de Animación del Juego (Game Loop)
function animar() {
    requestAnimationFrame(animar);
    renderizador.render(escena, camara);
}
animar();

