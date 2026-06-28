/**
 * @file dashboard.js
 * @description Funciones del tablero de control principal, racha semanal, streak dots y registro del cierre del día.
 */

/**
 * Renderiza la cuadrícula de estado de los últimos 7 días.
 * @returns {void}
 */
function renderWeeklyGrid() {
    const container = document.getElementById('weekly-grid');
    if (!container) return;
    const days = ['D','L','M','X','J','V','S'];
    const today = new Date();
    let html = '';
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const ds = d.toDateString();
        const isToday = i === 0;
        const isWon = db.historialDias.includes(ds);
        html += `<div class="day-cell ${isWon ? 'won' : ''} ${isToday && !isWon ? 'today-cell' : ''}">
            <span class="day-num">${d.getDate()}</span>
            <span>${days[d.getDay()]}</span>
        </div>`;
    }
    container.innerHTML = html;
}

/**
 * Renderiza la barra de puntitos que ilustra los últimos 14 días en el sidebar.
 * @returns {void}
 */
function renderStreakDots() {
    const container = document.getElementById('streak-dots');
    if (!container) return;
    const today = new Date();
    let html = '';
    for (let i = 13; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const ds = d.toDateString();
        const isToday = i === 0;
        const isWon = db.historialDias.includes(ds);
        html += `<div class="dot ${isWon ? 'won' : ''} ${isToday && !isWon ? 'today' : ''}" title="${ds}"></div>`;
    }
    container.innerHTML = html;
}

/**
 * Renderiza el estado del botón de cierre del día: bloqueado (si ya ganó hoy) o disponible.
 * @returns {void}
 */
function renderCierreDia() {
    const hoy = new Date().toDateString();
    const container = document.getElementById('contenedor-cierre');
    if (!container) return;
    if (db.ultimoDiaRegistrado === hoy) {
        container.innerHTML = `<div style="padding:16px;background:var(--green-dim);border:1px solid rgba(45,198,83,0.3);border-radius:12px;text-align:center;font-size:12px;font-weight:700;color:var(--green)">🏆 HOY YA GANASTE. DÍA ${db.diasLimpio} INVICTO.</div>`;
    } else {
        container.innerHTML = `<button class="btn-primary" onclick="registrarDia()">🏆 CERRAR DÍA INVICTO — +${XP.dia} XP</button>`;
    }
}

/**
 * Registra el día de hoy como "invicto" en la base de datos, recalculando rachas y lanzando efectos visuales.
 * @returns {void}
 */
function registrarDia() {
    const hoy = new Date().toDateString();
    if (db.ultimoDiaRegistrado === hoy) {
        return showToast('Ya registraste tu victoria de hoy.', false);
    }

    db.ultimoDiaRegistrado = hoy;
    if (!db.historialDias.includes(hoy)) {
        db.historialDias.push(hoy);
    }
    
    // Recalcular racha inmediatamente
    const rachaCalculada = calcularRachas();
    db.diasLimpio = rachaCalculada.actual;
    db.rachMaxima = Math.max(db.rachMaxima, rachaCalculada.maxima);

    saveDB();
    actualizarUI();
    playSynthSound('levelUp');
    showToast(`Día ${db.diasLimpio} grabado. Invicto.`, true);
    
    if (db.diasLimpio % 7 === 0) {
        lanzarConfetti();
    }
}
