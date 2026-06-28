/**
 * @file ui.js
 * @description Manejo central de la interfaz de usuario, navegación por pestañas, notificaciones visuales y confeti.
 */

/**
 * Escapa caracteres HTML de un string para evitar vulnerabilidades XSS.
 * @param {string} str - Texto original.
 * @returns {string} Texto escapado.
 */
function escHtml(str) {
    const d = document.createElement('div');
    d.textContent = str;
    return d.innerHTML;
}

/**
 * Muestra una alerta visual tipo "Toast" en la esquina inferior de la pantalla.
 * @param {string} msg - Mensaje a mostrar.
 * @param {boolean} success - Si es verdadero muestra icono de éxito (verde); si no, de error (rojo).
 * @returns {void}
 */
function showToast(msg, success) {
    const t = document.getElementById('toast');
    if (!t) return;
    const ico = t.querySelector('i');
    const msgEl = document.getElementById('toast-msg');
    
    if (msgEl) msgEl.textContent = msg;
    t.className = 'toast ' + (success ? 'success' : 'error') + ' show';
    
    if (ico) {
        ico.style.color = success ? 'var(--green)' : 'var(--red)';
        ico.className = success ? 'fa-solid fa-check-circle' : 'fa-solid fa-exclamation-circle';
    }
    
    setTimeout(() => t.classList.remove('show'), 3000);
}

/**
 * Genera y anima una lluvia de confeti en la pantalla al celebrar logros especiales.
 * @returns {void}
 */
function lanzarConfetti() {
    const colors = ['#e63946', '#2dc653', '#f4a261', '#fff', '#4cc9f0'];
    for (let i = 0; i < 40; i++) {
        const c = document.createElement('div');
        c.className = 'confetti-piece';
        c.style.cssText = `left:${Math.random() * 100}vw;top:0;background:${colors[Math.floor(Math.random() * colors.length)]};animation-delay:${Math.random() * 1.5}s;animation-duration:${2 + Math.random() * 2}s`;
        document.body.appendChild(c);
        setTimeout(() => c.remove(), 4000);
    }
}

/**
 * Cambia la pestaña activa visible en la pantalla y reproduce el sonido correspondiente.
 * @param {string} id - Identificador de la pestaña ('dashboard', 'dificultad', 'callo', 'rebanio', 'rutinas', 'stats', 'forja').
 * @returns {void}
 */
function switchTab(id) {
    playSynthSound('click');
    triggerHapticFeedback('tick');
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    
    const tab = document.getElementById('tab-' + id);
    const btn = document.getElementById('btn-' + id);
    
    if (tab) tab.classList.add('active');
    if (btn) btn.classList.add('active');
    
    actualizarUI();
}

/**
 * Actualiza en cadena todos los elementos, datos, badges, rangos y listados de la interfaz.
 * @returns {void}
 */
function actualizarUI() {
    // Recalcular racha dinámicamente y guardar en base de datos local
    const rachaCalculada = calcularRachas();
    db.diasLimpio = rachaCalculada.actual;
    db.rachMaxima = Math.max(db.rachMaxima, rachaCalculada.maxima);

    db.xpTotal = calcXP();

    // Stats principales en la barra lateral (Sidebar)
    const sbDias = document.getElementById('sb-dias');
    const sbRacha = document.getElementById('sb-racha');
    const sbInco = document.getElementById('sb-inco');
    const sbXp = document.getElementById('sb-xp');
    
    if (sbDias) sbDias.textContent = db.diasLimpio;
    if (sbRacha) sbRacha.textContent = db.rachMaxima;
    if (sbInco) sbInco.textContent = db.incomodidades.length;
    if (sbXp) sbXp.textContent = db.xpTotal;

    // Badges en el menú de navegación (Cantidades pendientes)
    const badgeTareas = document.getElementById('badge-tareas');
    const badgeInco = document.getElementById('badge-inco');
    const badgeCriticas = document.getElementById('badge-criticas');
    
    if (badgeTareas) badgeTareas.textContent = db.tareas.filter(t => !t.done).length;
    if (badgeInco) badgeInco.textContent = db.incomodidades.length;
    if (badgeCriticas) badgeCriticas.textContent = db.criticas.length;

    // Badge de rutinas: cuenta las pendientes por completar hoy
    const allRutinas = [...db.rutinaPlantilla.manana, ...db.rutinaPlantilla.tarde, ...db.rutinaPlantilla.noche];
    const pendienteRutinas = allRutinas.filter(r => !db.rutinaEstado[r.id]).length;
    const badgeRutinas = document.getElementById('badge-rutinas');
    if (badgeRutinas) badgeRutinas.textContent = pendienteRutinas;

    // Renderizado de las rutinas de mañana, tarde y noche
    renderRutinas();

    // Rango de Identidad y barra de progreso de XP
    const rango = getRango(db.xpTotal);
    const siguiente = RANGOS[RANGOS.indexOf(rango) + 1] || rango;
    const pct = rango.max === Infinity ? 100 : Math.min(100, ((db.xpTotal - rango.min) / (rango.max - rango.min)) * 100);
    
    const rangoNombre = document.getElementById('rango-nombre');
    const xpBar = document.getElementById('xp-bar');
    const xpActual = document.getElementById('xp-actual');
    const xpSiguiente = document.getElementById('xp-siguiente');
    
    if (rangoNombre) rangoNombre.textContent = rango.nombre;
    if (xpBar) xpBar.style.width = pct + '%';
    if (xpActual) xpActual.textContent = db.xpTotal;
    if (xpSiguiente) xpSiguiente.textContent = rango.max === Infinity ? '∞' : siguiente.min;

    // Métricas en la parte superior del tablero
    const mDias = document.getElementById('m-dias');
    const mInco = document.getElementById('m-inco');
    const mTareas = document.getElementById('m-tareas');
    
    if (mDias) mDias.textContent = db.diasLimpio;
    if (mInco) mInco.textContent = db.incomodidades.length;
    if (mTareas) mTareas.textContent = db.tareas.filter(t => t.done).length + (db.tareasCompletadasTotal || 0);

    // Rejilla de días semanales y puntos de racha de 14 días
    renderWeeklyGrid();
    renderStreakDots();

    // Hábitos diarios dinámicos en el dashboard
    renderHabitosDashboard();
    
    // Configuraciones de la pestaña Forja
    renderHabitosConfig();
    renderCalendar();
    renderReflexionesHistory();

    // Sincronizar el checkbox de la configuración de sonido
    const checkSound = document.getElementById('check-sound');
    if (checkSound) checkSound.checked = db.soundEnabled;

    // Renderizar estado de cierre de día
    renderCierreDia();

    // Renderizado de listas de tareas, incomodidades, críticas y bitácora nocturna
    renderTareas();
    renderIncomodidades();
    renderCriticas();
    renderStats();
    renderRevisionHoy();
}

/**
 * Envía una vibración háptica al dispositivo móvil (si está soportada).
 * @param {string} type - Tipo de evento ('tick', 'success', 'warning', 'crisis')
 * @returns {void}
 */
function triggerHapticFeedback(type) {
    if (!('vibrate' in navigator)) return;
    
    try {
        switch (type) {
            case 'tick':
                navigator.vibrate(20); // Vibración corta y sutil
                break;
            case 'success':
                navigator.vibrate([60, 30, 60]); // Latido doble satisfactorio
                break;
            case 'warning':
                navigator.vibrate([100, 50, 100]);
                break;
            case 'crisis':
                navigator.vibrate([150, 50, 150, 50, 200]); // Patrón de alarma de pulsos largos
                break;
        }
    } catch (e) {
        console.warn('Fallo al emitir vibración háptica:', e);
    }
}

// ── NAVEGACIÓN POR GESTOS TÁCTILES (SWIPES) EN MÓVIL ──
const TABS_ORDER = ['dashboard', 'dificultad', 'callo', 'rebanio', 'rutinas', 'stats', 'forja'];
let swipeStartX = 0;
let swipeStartY = 0;

document.addEventListener('touchstart', e => {
    swipeStartX = e.changedTouches[0].clientX;
    swipeStartY = e.changedTouches[0].clientY;
}, { passive: true });

document.addEventListener('touchend', e => {
    // Si la pantalla de bloqueo de autenticación está abierta, no navegar por swipe
    const authOverlay = document.getElementById('auth-overlay');
    if (authOverlay && authOverlay.classList.contains('open')) return;

    // Si hay un modal abierto (como el de crisis), no navegar por swipe
    const crisisModal = document.getElementById('modal-crisis');
    if (crisisModal && crisisModal.classList.contains('open')) return;

    const diffX = e.changedTouches[0].clientX - swipeStartX;
    const diffY = e.changedTouches[0].clientY - swipeStartY;

    const thresholdX = 75; // Umbral mínimo en píxeles horizontales
    const thresholdY = 50; // Para evitar deslizamientos diagonales accidentales

    if (Math.abs(diffX) > thresholdX && Math.abs(diffY) < thresholdY) {
        const activeBtn = document.querySelector('.nav-btn.active');
        if (!activeBtn) return;

        const currentTabId = activeBtn.id.replace('btn-', '');
        const currentIndex = TABS_ORDER.indexOf(currentTabId);
        if (currentIndex === -1) return;

        if (diffX > 0) {
            // Swipe hacia la derecha -> Cargar pestaña anterior
            if (currentIndex > 0) {
                switchTab(TABS_ORDER[currentIndex - 1]);
                triggerHapticFeedback('tick');
            }
        } else {
            // Swipe hacia la izquierda -> Cargar pestaña siguiente
            if (currentIndex < TABS_ORDER.length - 1) {
                switchTab(TABS_ORDER[currentIndex + 1]);
                triggerHapticFeedback('tick');
            }
        }
    }
}, { passive: true });
