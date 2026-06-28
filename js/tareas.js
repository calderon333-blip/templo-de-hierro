/**
 * @file tareas.js
 * @description Lógica del módulo "Tareas Difíciles" (Cola de ataque, dificultad y gestión de XP).
 */

/**
 * Nivel de dificultad seleccionado para la siguiente tarea (1 = Normal, 2 = Difícil, 3 = Extremo).
 * @type {number}
 */
let diffSeleccionada = 2;

/**
 * Selecciona visualmente y por lógica el nivel de dificultad para añadir la tarea.
 * @param {number} n - Nivel de dificultad (1, 2 o 3).
 * @returns {void}
 */
function selDiff(n) {
    playSynthSound('click');
    diffSeleccionada = n;
    [1, 2, 3].forEach(i => {
        const btn = document.getElementById('diff-' + i);
        if (btn) {
            btn.className = 'diff-btn' + (i === n ? ` selected-${n}` : '');
        }
    });
}

/**
 * Añade una nueva tarea crítica a la cola de ataque.
 * @returns {void}
 */
function addTarea() {
    const input = document.getElementById('input-tarea');
    if (!input) return;
    const txt = input.value.trim();
    if (!txt) return;
    
    db.tareas.unshift({
        id: Date.now(),
        texto: txt,
        done: false,
        diff: diffSeleccionada,
        fecha: new Date().toLocaleDateString('es-ES')
    });
    
    input.value = '';
    saveDB();
    actualizarUI();
    playSynthSound('success');
    showToast('Tarea añadida. Ejecútala ahora.', true);
}

/**
 * Alterna el estado (completada/pendiente) de una tarea por su identificador.
 * @param {number} id - ID único de la tarea.
 * @returns {void}
 */
function toggleTarea(id) {
    const t = db.tareas.find(t => t.id === id);
    if (t) {
        t.done = !t.done;
        if (t.done) {
            playSynthSound('success');
            triggerHapticFeedback('success');
            showToast(`+${XP.tarea} XP. Tarea aplastada.`, true);
        } else {
            playSynthSound('click');
            triggerHapticFeedback('tick');
        }
    }
    saveDB();
    actualizarUI();
}

/**
 * Elimina una tarea de la cola de ataque y archiva la estadística si estaba completada.
 * @param {number} id - ID único de la tarea.
 * @returns {void}
 */
function deleteTarea(id) {
    const t = db.tareas.find(t => t.id === id);
    if (t && t.done) {
        if (!db.tareasCompletadasTotal) db.tareasCompletadasTotal = 0;
        db.tareasCompletadasTotal++;
    }
    db.tareas = db.tareas.filter(t => t.id !== id);
    saveDB();
    actualizarUI();
    playSynthSound('error');
}

/**
 * Renderiza la lista de tareas en el HTML.
 * @returns {void}
 */
function renderTareas() {
    const container = document.getElementById('lista-tareas');
    if (!container) return;
    if (!db.tareas.length) {
        container.innerHTML = '<div class="empty-state">No hay tareas. Añade la primera batalla.</div>';
        return;
    }
    const diffLabels = { 1: '⚡ NORMAL', 2: '🔥 DIFÍCIL', 3: '💀 EXTREMO' };
    container.innerHTML = db.tareas.map(t => `
        <div class="task-item ${t.done ? 'done' : ''}">
            <input type="checkbox" ${t.done ? 'checked' : ''} onchange="toggleTarea(${t.id})">
            <span class="task-text ${t.done ? 'done' : ''}">${escHtml(t.texto)}</span>
            <span class="task-difficulty">${diffLabels[t.diff] || '⚡'}</span>
            <button class="task-del" onclick="deleteTarea(${t.id})"><i class="fa-solid fa-xmark"></i></button>
        </div>
    `).join('');
}
