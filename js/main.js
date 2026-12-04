/* =========================================================
   main.js · Lenis + ScrollTrigger + model-viewer
   ========================================================= */

gsap.registerPlugin(ScrollTrigger);

const movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 1 · PANTALLA DE CARGA DE CADA MODELO ---------- */
document.querySelectorAll("model-viewer").forEach(function (visor) {
    const carga = visor.querySelector(".carga");
    const barra = visor.querySelector(".carga-barra");

    visor.addEventListener("progress", function (e) {
        barra.style.width = e.detail.totalProgress * 100 + "%";
    });
    visor.addEventListener("load", function () {
        carga.classList.add("oculta");
    });
});

/* ---------- 2 · SI EL USUARIO PIDE MENOS MOVIMIENTO ----------
   Nada de scroll suave ni animaciones: los modelos se quedan quietos
   y se pueden girar con el ratón o el dedo. */
if (movimientoReducido) {
    document.querySelectorAll("model-viewer").forEach(function (visor) {
        visor.setAttribute("camera-controls", "");
        visor.setAttribute("camera-orbit", "-30deg 75deg 105%");
    });
} else {
    /* ---------- 3 · LENIS (scroll suave) sincronizado con ScrollTrigger ---------- */
    const lenis = new Lenis();
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (tiempo) {
        lenis.raf(tiempo * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    /* ---------- 4 · CADA BLOQUE: el modelo gira y se acerca con el scroll ---------- */
    document.querySelectorAll(".bloque").forEach(function (bloque) {
        const texto = bloque.querySelector(".bloque-texto");
        const visor = bloque.querySelector("model-viewer");

        // Objeto "intermediario": GSAP no sabe animar la cámara de model-viewer,
        // pero sí sabe animar números. Animamos estos dos números...
        const camara = {
            giro: -60, // ángulo horizontal en grados
            distancia: 220, // distancia de la cámara en % (más = más lejos)
        };

        // ...y en cada cambio se los pasamos a la cámara del modelo
        function moverCamara() {
            visor.cameraOrbit = camara.giro + "deg 75deg " + camara.distancia + "%";
        }

        // 4a · ENTRADA: mientras el bloque sube por la pantalla, aparecen texto y modelo
        const entrada = gsap.timeline({
            scrollTrigger: {
                trigger: bloque,
                start: "top 80%", // cuando el bloque asoma por abajo...
                end: "top 20%", // ...hasta que casi llega arriba
                scrub: 1,
            },
        });
        entrada.from(texto, { y: 80, autoAlpha: 0 }).from(visor, { scale: 0.6, autoAlpha: 0 }, 0); // ", 0" = a la vez que el texto

        // 4b · GIRO Y ZOOM: el bloque se queda fijo y el scroll mueve la cámara
        const giro = gsap.timeline({
            scrollTrigger: {
                trigger: bloque,
                start: "top top", // empieza cuando el bloque llega arriba
                end: "+=150%", // dura 1,5 pantallas de scroll
                pin: true, // el bloque se queda fijo mientras tanto
                scrub: 1, // la animación va pegada al scroll (con 1 s de suavizado)
            },
        });

        // durante todo el tramo la cámara da una vuelta y se acerca
        giro.to(camara, {
            giro: 300, // de -60° a 300°: una vuelta completa
            distancia: 100, // de 220 % a 100 %: zoom
            ease: "none",
            duration: 1,
            onUpdate: moverCamara,
        })
            // en el último trozo, el texto se despide hacia arriba
            .to(texto, { y: -40, autoAlpha: 0, duration: 0.2 }, 0.8);
    });
}
