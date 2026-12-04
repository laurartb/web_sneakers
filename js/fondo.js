/* =========================================================
   fondo.js · Shader de la cabecera
   Un degradado suave que se mueve despacio y se ilumina
   alrededor del cursor. Usamos WebGL (lenguaje de programación que se comunica directamente con la GPU)
   directamente (sin librerías):
   pintamos un rectángulo que ocupa todo el canvas y un
   pequeño programa (fragment shader) decide el color de cada píxel.
   ========================================================= */

(function () {
    const canvas = document.getElementById("fondo");
    const gl = canvas.getContext("webgl");
    if (!gl) return; // sin WebGL se queda el degradado CSS de respaldo

    // ---------- 1 · El shader: aquí está el "dibujo" ----------
    const vertice = `
        attribute vec2 posicion;
        void main() { gl_Position = vec4(posicion, 0.0, 1.0); }
    `;

    const fragmento = `
        precision mediump float;
        uniform vec2  u_res;      // tamaño del canvas en píxeles
        uniform vec2  u_raton;    // posición del ratón (0..1)
        uniform float u_tiempo;   // segundos desde que empezó

        void main() {
            vec2 uv = gl_FragCoord.xy / u_res;   // coordenadas de 0 a 1

            // tres colores claros
            vec3 crema  = vec3(0.97, 0.91, 0.86);
            vec3 lila   = vec3(0.87, 0.88, 0.97);
            vec3 blanco = vec3(0.96, 0.96, 0.95);

            // ondas lentas que mezclan los colores
            float onda = sin(uv.x * 3.0 + u_tiempo * 0.3) * 0.5 + 0.5;
            float onda2 = sin(uv.y * 2.5 - u_tiempo * 0.2) * 0.5 + 0.5;
            vec3 color = mix(crema, lila, onda * onda2 + uv.y * 0.3);
            color = mix(color, blanco, uv.y * 0.6);

            // mancha de luz naranja suave que sigue al ratón
            vec2 r = uv - u_raton;
            r.x *= u_res.x / u_res.y;            // que sea redonda, no ovalada
            float luz = smoothstep(0.45, 0.0, length(r));
            color = mix(color, vec3(1.0, 0.72, 0.58), luz * 0.55);

            gl_FragColor = vec4(color, 1.0);
        }
    `;

    // ---------- 2 · Compilar y preparar (código de "fontanería") ----------
    function compilar(tipo, codigo) {
        const s = gl.createShader(tipo);
        gl.shaderSource(s, codigo);
        gl.compileShader(s);
        return s;
    }
    const programa = gl.createProgram();
    gl.attachShader(programa, compilar(gl.VERTEX_SHADER, vertice));
    gl.attachShader(programa, compilar(gl.FRAGMENT_SHADER, fragmento));
    gl.linkProgram(programa);
    gl.useProgram(programa);

    // un rectángulo (dos triángulos) que cubre todo el canvas
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(programa, "posicion");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(programa, "u_res");
    const uRaton = gl.getUniformLocation(programa, "u_raton");
    const uTiempo = gl.getUniformLocation(programa, "u_tiempo");

    // ---------- 3 · Tamaño del canvas ----------
    function ajustarTamano() {
        const escala = Math.min(window.devicePixelRatio, 2);
        canvas.width = canvas.clientWidth * escala;
        canvas.height = canvas.clientHeight * escala;
        gl.viewport(0, 0, canvas.width, canvas.height);
    }
    ajustarTamano();
    window.addEventListener("resize", ajustarTamano);

    // ---------- 4 · El ratón ----------
    // "objetivo" es donde está el ratón; "raton" lo persigue poco a poco
    // (así la luz se mueve con suavidad en lugar de dar saltos)
    const objetivo = { x: 0.5, y: 0.5 };
    const raton = { x: 0.5, y: 0.5 };
    canvas.parentElement.addEventListener("pointermove", function (e) {
        const caja = canvas.getBoundingClientRect();
        objetivo.x = (e.clientX - caja.left) / caja.width;
        objetivo.y = 1 - (e.clientY - caja.top) / caja.height; // en WebGL la Y va hacia arriba
    });

    // ---------- 5 · Pintar en cada fotograma ----------
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function pintar(ms) {
        raton.x += (objetivo.x - raton.x) * 0.05;
        raton.y += (objetivo.y - raton.y) * 0.05;

        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform2f(uRaton, raton.x, raton.y);
        gl.uniform1f(uTiempo, quieto ? 0 : ms / 1000);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        requestAnimationFrame(pintar);
    }
    requestAnimationFrame(pintar);
})();
