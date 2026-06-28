/**
 * @file forja.js
 * @description Lógica del panel "Forja de Identidad" (Preferencias, hábitos base, calendario histórico e import/export).
 */

/**
 * Fecha actual para navegar en el calendario de la pestaña Forja.
 * @type {Date}
 */
let currentCalDate = new Date();

/**
 * Renderiza el calendario del mes seleccionado en la pestaña Forja.
 * @returns {void}
 */
function renderCalendar() {
    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();
    const monthNames = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];
    
    const headerTitle = document.getElementById('calendar-month-year');
    if (headerTitle) {
        headerTitle.textContent = `${monthNames[month]} ${year}`;
    }

    const grid = document.getElementById('calendar-grid');
    if (!grid) return;
    grid.innerHTML = '';

    // Días de la semana abreviados
    const daysHeaders = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
    daysHeaders.forEach(dh => {
        const hDiv = document.createElement('div');
        hDiv.className = 'calendar-day-header';
        hDiv.textContent = dh;
        grid.appendChild(hDiv);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const numDays = new Date(year, month + 1, 0).getDate();

    // Rellenar celdas vacías previas al día 1 del mes
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'calendar-cell empty';
        grid.appendChild(emptyCell);
    }

    const today = new Date();
    for (let d = 1; d <= numDays; d++) {
        const cell = document.createElement('div');
        cell.className = 'calendar-cell';
        cell.textContent = d;

        const cellDate = new Date(year, month, d);
        const dateStr = cellDate.toDateString();

        const isWon = db.historialDias.includes(dateStr);
        if (isWon) cell.classList.add('won');

        const isToday = cellDate.toDateString() === today.toDateString();
        if (isToday) cell.classList.add('today-cell');

        cell.onclick = () => toggleDayInCalendar(dateStr);
        grid.appendChild(cell);
    }
}

/**
 * Navega al mes anterior en el calendario interactivo.
 * @returns {void}
 */
function prevMonth() {
    currentCalDate.setMonth(currentCalDate.getMonth() - 1);
    renderCalendar();
}

/**
 * Navega al mes siguiente en el calendario interactivo.
 * @returns {void}
 */
function nextMonth() {
    currentCalDate.setMonth(currentCalDate.getMonth() + 1);
    renderCalendar();
}

/**
 * Registra o elimina una fecha histórica del diario invicto al hacer clic en el calendario.
 * Recalcula automáticamente rachas y estado del día actual.
 * @param {string} dateStr - Fecha formateada a string (toDateString).
 * @returns {void}
 */
function toggleDayInCalendar(dateStr) {
    const idx = db.historialDias.indexOf(dateStr);
    if (idx === -1) {
        db.historialDias.push(dateStr);
        playSynthSound('success');
        showToast('Día registrado en el historial.', true);
    } else {
        db.historialDias.splice(idx, 1);
        playSynthSound('error');
        showToast('Día desmarcado del historial.', false);
    }

    // Recalcular racha e invictos
    const rachaCalculada = calcularRachas();
    db.diasLimpio = rachaCalculada.actual;
    db.rachMaxima = Math.max(db.rachMaxima, rachaCalculada.maxima);

    const hoyStr = new Date().toDateString();
    if (dateStr === hoyStr) {
        db.ultimoDiaRegistrado = db.historialDias.includes(hoyStr) ? hoyStr : null;
    }

    saveDB();
    actualizarUI();
}

/**
 * Exporta toda la base de datos de usuario en formato JSON para copia de seguridad.
 * @returns {void}
 */
function exportarDatos() {
    playSynthSound('success');
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `templo_hierro_backup_${new Date().toISOString().slice(0, 10)}.json`);
    dlAnchorElem.click();
    showToast('Copia de seguridad exportada con éxito.', true);
}

/**
 * Importa los datos del archivo cargado y reescribe localmente el estado de la aplicación.
 * @param {Event} event - Evento de cambio del input de archivos.
 * @returns {void}
 */
function importarDatos(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            if (!parsed.version) {
                return showToast('Formato de archivo inválido.', false);
            }
            db = { ...db, ...parsed };
            saveDB();
            actualizarUI();
            playSynthSound('levelUp');
            showToast('Datos importados y aplicados con éxito.', true);
        } catch (err) {
            showToast('Error al parsear el archivo de respaldo.', false);
        }
    };
    reader.readAsText(file);
}

/**
 * Renderiza la bitácora de reflexiones nocturnas ordenadas cronológicamente de forma descendente.
 * @returns {void}
 */
function renderReflexionesHistory() {
    const container = document.getElementById('historial-reflexiones-container');
    if (!container) return;
    if (!db.revisiones || db.revisiones.length === 0) {
        container.innerHTML = '<div class="empty-state">No hay bitácoras de reflexiones aún. Cierra el día mentalmente en Rutinas.</div>';
        return;
    }

    container.innerHTML = db.revisiones.map(r => `
        <div class="reflection-card">
            <div class="date">
                <span>REVISIÓN NOCTURNA</span>
                <span>${escHtml(r.fecha)}</span>
            </div>
            <div class="q-item">
                <div class="q">¿Qué hice hoy que me acerca a quien quiero ser?</div>
                <div class="a">${escHtml(r.r1 || 'Sin respuesta.')}</div>
            </div>
            <div class="q-item">
                <div class="q">¿En qué fallé hoy y qué haré diferente mañana?</div>
                <div class="a">${escHtml(r.r2 || 'Sin respuesta.')}</div>
            </div>
            <div class="q-item">
                <div class="q">La intención de mañana</div>
                <div class="a">${escHtml(r.r3 || 'Sin respuesta.')}</div>
            </div>
        </div>
    `).join('');
}

/**
 * Renderiza los hábitos diarios en el contenedor del blindaje dopaminérgico en el Tablero.
 * @returns {void}
 */
function renderHabitosDashboard() {
    const container = document.getElementById('habitos-dashboard-container');
    if (!container) return;
    
    if (!db.habitos || db.habitos.length === 0) {
        container.innerHTML = '<div class="empty-state">No tienes hábitos activos en tu Dopamine Shield.</div>';
        const bar = document.getElementById('checks-bar');
        const count = document.getElementById('checks-count');
        const total = document.getElementById('checks-total');
        if (bar) bar.style.width = '0%';
        if (count) count.textContent = '0';
        if (total) total.textContent = '0';
        return;
    }

    container.innerHTML = db.habitos.map(h => {
        const done = !!db.checks[h.id];
        return `
            <div class="check-item ${done ? 'done' : ''}" id="ci-${h.id}">
                <div>
                    <div class="label">${escHtml(h.nombre)}</div>
                    <div class="sublabel">${escHtml(h.desc || '')}</div>
                </div>
                <input type="checkbox" id="check-${h.id}" ${done ? 'checked' : ''} onchange="toggleCustomHabit('${h.id}')">
            </div>
        `;
    }).join('');

    const totalCount = db.habitos.length;
    const doneCount = db.habitos.filter(h => db.checks[h.id]).length;
    const pct = totalCount > 0 ? (doneCount / totalCount * 100) : 0;
    
    const bar = document.getElementById('checks-bar');
    const count = document.getElementById('checks-count');
    const total = document.getElementById('checks-total');
    
    if (bar) bar.style.width = pct + '%';
    if (count) count.textContent = doneCount;
    if (total) total.textContent = totalCount;
}

/**
 * Alterna el estado de realización de un hábito diario en el Dopamine Shield hoy.
 * @param {string} id - ID del hábito.
 * @returns {void}
 */
function toggleCustomHabit(id) {
    db.checks[id] = !db.checks[id];
    saveDB();
    actualizarUI();
    if (db.checks[id]) {
        playSynthSound('success');
    } else {
        playSynthSound('click');
    }
}

/**
 * Renderiza el listado de hábitos activos y editables en la pestaña de configuración (Forja).
 * @returns {void}
 */
function renderHabitosConfig() {
    const container = document.getElementById('lista-habitos-config');
    if (!container) return;
    if (!db.habitos || db.habitos.length === 0) {
        container.innerHTML = '<div class="empty-state">Sin hábitos configurados.</div>';
        return;
    }
    container.innerHTML = db.habitos.map(h => `
        <div class="habit-config-item">
            <div>
                <strong style="color:var(--text); font-size:12px;">${escHtml(h.nombre)}</strong>
                <div style="color:var(--text-muted); font-size:10px; margin-top:2px;">${escHtml(h.desc || '')}</div>
            </div>
            <button class="rutina-del" onclick="deleteCustomHabit('${h.id}')" style="font-size:12px;"><i class="fa-solid fa-trash"></i></button>
        </div>
    `).join('');
}

/**
 * Añade un hábito personalizado al blindaje de dopamina.
 * @returns {void}
 */
function addCustomHabit() {
    const nameEl = document.getElementById('new-habit-name');
    const descEl = document.getElementById('new-habit-desc');
    
    if (!nameEl || !descEl) return;
    
    const nombre = nameEl.value.trim();
    const desc = descEl.value.trim();
    
    if (!nombre) return showToast('El nombre del hábito es requerido.', false);

    const newH = {
        id: 'h' + Date.now(),
        nombre,
        desc
    };
    
    db.habitos.push(newH);
    db.checks[newH.id] = false;

    nameEl.value = '';
    descEl.value = '';

    saveDB();
    actualizarUI();
    playSynthSound('success');
    showToast('Hábito añadido con éxito.', true);
}

/**
 * Elimina un hábito personalizado del blindaje dopaminérgico.
 * @param {string} id - ID del hábito a eliminar.
 * @returns {void}
 */
function deleteCustomHabit(id) {
    db.habitos = db.habitos.filter(h => h.id !== id);
    if (db.checks[id] !== undefined) delete db.checks[id];
    saveDB();
    actualizarUI();
    playSynthSound('error');
    showToast('Hábito eliminado.', false);
}

/**
 * Alterna la activación general de los efectos de sonido sintéticos.
 * @returns {void}
 */
function toggleSound() {
    const checkSound = document.getElementById('check-sound');
    if (!checkSound) return;
    db.soundEnabled = checkSound.checked;
    saveDB();
    playSynthSound('click');
    showToast(`Sonido ${db.soundEnabled ? 'activado' : 'desactivado'}.`, true);
}
