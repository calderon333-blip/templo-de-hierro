/**
 * @file crisis.js
 * @description Lógica del modal de crisis (Efecto túnel: disección mental y temporizador de interrupción física).
 */

/** @type {string|null} Origen de la ansiedad detectada. */
let crisisOrigen = null;
/** @type {string|null} Respuesta sobre si puede resolverse ahora o no. */
let crisisSolucion = null;
/** @type {number|null} ID del intervalo del temporizador de crisis. */
let timerInterval = null;
/** @type {number} Segundos restantes para completar la orden. */
let timerSeconds = 180;
/** @type {boolean} Estado de ejecución del temporizador. */
let timerRunning = false;

/**
 * Abre el modal de crisis e inicializa el primer paso (disección) y resetea el temporizador.
 * @returns {void}
 */
function abrirCrisis() {
    crisisOrigen = null;
    crisisSolucion = null;
    const modal = document.getElementById('modal-crisis');
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    
    if (modal) modal.classList.add('open');
    if (step1) step1.classList.add('active');
    if (step2) step2.classList.remove('active');
    
    resetTimer();
    
    // Quitar clases seleccionadas de los botones de origen y solución
    document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
    playSynthSound('error');
    triggerHapticFeedback('crisis');
}

/**
 * Cierra el modal de crisis y detiene el temporizador si estuviera corriendo.
 * @returns {void}
 */
function cerrarCrisis() {
    const modal = document.getElementById('modal-crisis');
    if (modal) modal.classList.remove('open');
    clearInterval(timerInterval);
    timerRunning = false;
}

/**
 * Selecciona el origen de la crisis de ansiedad (estrés, frustración, aburrimiento, soledad, etc.)
 * @param {string} val - Nombre del origen.
 * @returns {void}
 */
function selectOrigen(val) {
    playSynthSound('click');
    crisisOrigen = val;
    document.querySelectorAll('[id^="ob-"]:not(#ob-no):not(#ob-si)').forEach(b => b.classList.remove('selected'));
    const map = {
        'ESTRÉS': 'estres',
        'FRUSTRACIÓN': 'frust',
        'ABURRIMIENTO': 'aburr',
        'SOLEDAD': 'solo',
        'DOLOR FÍSICO': 'dolor',
        'OTRO': 'otro'
    };
    const targetId = 'ob-' + map[val];
    const btn = document.getElementById(targetId);
    if (btn) btn.classList.add('selected');
}

/**
 * Selecciona si el problema de raíz tiene solución en el instante o no.
 * @param {('si'|'no')} val - Decisión.
 * @returns {void}
 */
function selectSolucion(val) {
    playSynthSound('click');
    crisisSolucion = val;
    ['ob-no', 'ob-si'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.classList.remove('selected');
    });
    const activeBtn = document.getElementById(val === 'no' ? 'ob-no' : 'ob-si');
    if (activeBtn) activeBtn.classList.add('selected');
}

/**
 * Valida la entrada del paso 1 y navega al paso 2 (interrupción física por temporizador).
 * @returns {void}
 */
function irPaso2() {
    if (!crisisOrigen || !crisisSolucion) {
        return showToast('Selecciona ambas opciones. No evites la confrontación.', false);
    }
    const step1 = document.getElementById('step-1');
    const step2 = document.getElementById('step-2');
    if (step1) step1.classList.remove('active');
    if (step2) step2.classList.add('active');
    playSynthSound('click');
}

/**
 * Alterna el funcionamiento del temporizador de 3 minutos (reproducir/pausar).
 * @returns {void}
 */
function toggleTimer() {
    playSynthSound('click');
    const timerBtn = document.getElementById('btn-timer');
    const display = document.getElementById('timer-display');
    const bar = document.getElementById('timer-bar');
    
    if (!timerBtn || !display || !bar) return;
    
    if (timerRunning) {
        clearInterval(timerInterval);
        timerRunning = false;
        timerBtn.textContent = '▶ REANUDAR';
    } else {
        timerRunning = true;
        timerBtn.textContent = '⏸ PAUSAR';
        timerInterval = setInterval(() => {
            if (timerSeconds <= 0) {
                clearInterval(timerInterval);
                timerRunning = false;
                display.textContent = '00:00';
                bar.style.width = '0%';
                timerBtn.textContent = '✔ COMPLETADO';
                playSynthSound('levelUp');
                return;
            }
            timerSeconds--;
            const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
            const s = String(timerSeconds % 60).padStart(2, '0');
            display.textContent = m + ':' + s;
            bar.style.width = (timerSeconds / 180 * 100) + '%';
        }, 1000);
    }
}

/**
 * Reinicia el conteo del temporizador de crisis a los 3 minutos originales (180 segundos).
 * @returns {void}
 */
function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timerSeconds = 180;
    
    const display = document.getElementById('timer-display');
    const bar = document.getElementById('timer-bar');
    const timerBtn = document.getElementById('btn-timer');
    
    if (display) display.textContent = '03:00';
    if (bar) bar.style.width = '100%';
    if (timerBtn) timerBtn.textContent = '▶ INICIAR TEMPORIZADOR';
}

/**
 * Registra la crisis como superada con éxito (guardando fecha, origen y solución en el historial)
 * y cierra la ventana emergente.
 * @returns {void}
 */
function completarCrisis() {
    db.crisisHistory.push({
        fecha: new Date().toLocaleDateString('es-ES'),
        origen: crisisOrigen,
        solucion: crisisSolucion
    });
    cerrarCrisis();
    saveDB();
    actualizarUI();
    playSynthSound('levelUp');
    showToast('Crisis superada. +0 días (ya los tienes). Sigue invicto.', true);
}
