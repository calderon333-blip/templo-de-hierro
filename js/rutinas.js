/**
 * @file rutinas.js
 * @description Lógica del módulo "Rutinas del Día" (Morning/Afternoon/Night routines, plantillas y bitácora nocturna).
 */

/**
 * Plantillas rápidas de rutinas predefinidas.
 * @constant
 * @type {Object.<string, {manana: string[], tarde: string[], noche: string[]}>}
 */
const PLANTILLAS = {
    minima: {
        manana: ['Levantarse sin snooze', 'Ducha fría 60 seg', 'No tocar el móvil 30 min'],
        tarde:  ['Bloque de trabajo profundo 90 min', 'Salir a caminar 20 min'],
        noche:  ['Sin pantallas 1h antes de dormir', 'Revisión del día']
    },
    guerrero: {
        manana: ['Levantarse 5:30 am', 'Ducha helada al límite', 'Entrenamiento físico 45 min', 'Lectura 20 min'],
        tarde:  ['Bloque de trabajo profundo 2h', 'Segunda sesión de ejercicio o caminata', 'Sin azúcar todo el día'],
        noche:  ['Preparar el día siguiente', 'Meditación 10 min', 'Revisión nocturna completa']
    },
    recuperacion: {
        manana: ['Levantarse a hora fija', 'Desayuno sin procesados'],
        tarde:  ['Caminar 30 min al aire libre', 'Descanso activo — sin vicios'],
        noche:  ['Dormir antes de las 22:00', 'Revisión breve del día']
    }
};

/**
 * Carga una plantilla de rutina seleccionada, sobreescribiendo el estado actual previa confirmación.
 * @param {string} tipo - Nombre de la plantilla ('minima', 'guerrero' o 'recuperacion').
 * @returns {void}
 */
function cargarPlantilla(tipo) {
    if (!confirm('¿Cargar plantilla "' + tipo + '"? Esto reemplazará las acciones actuales.')) return;
    const p = PLANTILLAS[tipo];
    if (!p) return;
    
    db.rutinaPlantilla = {
        manana: p.manana.map((t, i) => ({ id: 'M' + Date.now() + i, texto: t })),
        tarde:  p.tarde.map((t, i) => ({ id: 'T' + Date.now() + i, texto: t })),
        noche:  p.noche.map((t, i) => ({ id: 'N' + Date.now() + i, texto: t }))
    };
    db.rutinaEstado = {};
    saveDB();
    actualizarUI();
    playSynthSound('success');
    showToast('Plantilla cargada. Ahora ejecútala.', true);
}

/**
 * Añade una acción personalizada a un bloque específico de rutina (manana, tarde, noche).
 * @param {string} bloque - Nombre del bloque ('manana', 'tarde' o 'noche').
 * @returns {void}
 */
function addRutina(bloque) {
    const inp = document.getElementById('inp-' + bloque);
    if (!inp) return;
    const txt = inp.value.trim();
    if (!txt) return;
    
    const id = bloque[0].toUpperCase() + Date.now();
    db.rutinaPlantilla[bloque].push({ id, texto: txt });
    inp.value = '';
    saveDB();
    actualizarUI();
    playSynthSound('success');
}

/**
 * Alterna el estado (completado/pendiente) de una acción en la rutina diaria.
 * @param {string} id - ID único de la acción de la rutina.
 * @returns {void}
 */
function toggleRutina(id) {
    db.rutinaEstado[id] = !db.rutinaEstado[id];
    saveDB();
    actualizarUI();
    if (db.rutinaEstado[id]) {
        playSynthSound('success');
        triggerHapticFeedback('success');
    } else {
        playSynthSound('click');
        triggerHapticFeedback('tick');
    }
}

/**
 * Elimina una acción del listado del bloque y su estado de ejecución diaria.
 * @param {string} bloque - Bloque correspondiente.
 * @param {string} id - ID único de la acción.
 * @returns {void}
 */
function deleteRutina(bloque, id) {
    db.rutinaPlantilla[bloque] = db.rutinaPlantilla[bloque].filter(r => r.id !== id);
    delete db.rutinaEstado[id];
    saveDB();
    actualizarUI();
    playSynthSound('error');
}

/**
 * Renderiza la interfaz de rutinas por bloques y su barra de progreso global del día.
 * @returns {void}
 */
function renderRutinas() {
    ['manana', 'tarde', 'noche'].forEach(bloque => {
        const container = document.getElementById('rutinas-' + bloque);
        if (!container) return;
        const items = db.rutinaPlantilla[bloque];
        if (!items.length) {
            container.innerHTML = '<div style="font-size:11px;color:var(--text-dim);padding:8px 4px">Sin acciones. Añade una.</div>';
            return;
        }
        container.innerHTML = items.map(r => {
            const done = !!db.rutinaEstado[r.id];
            return `<div class="rutina-item ${done ? 'done' : ''}">
                <input type="checkbox" ${done ? 'checked' : ''} onchange="toggleRutina('${r.id}')">
                <span class="rutina-text ${done ? 'done' : ''}">${escHtml(r.texto)}</span>
                <button class="rutina-del" onclick="deleteRutina('${bloque}','${r.id}')">✕</button>
            </div>`;
        }).join('');
    });

    // Barra de progreso
    const all = [...db.rutinaPlantilla.manana, ...db.rutinaPlantilla.tarde, ...db.rutinaPlantilla.noche];
    const done = all.filter(r => db.rutinaEstado[r.id]).length;
    const pct = all.length ? Math.round(done / all.length * 100) : 0;
    
    const barEl = document.getElementById('rutinas-bar');
    const cntEl = document.getElementById('rutinas-count');
    const totEl = document.getElementById('rutinas-total');
    const pctEl = document.getElementById('rutinas-pct');
    
    if (barEl) barEl.style.width = pct + '%';
    if (cntEl) cntEl.textContent = done;
    if (totEl) totEl.textContent = all.length;
    if (pctEl) pctEl.textContent = pct + '%';
}

/**
 * Guarda las respuestas de la revisión nocturna de hoy, otorgando XP.
 * Si ya existe una revisión para hoy, realiza un "upsert" (actualización).
 * @returns {void}
 */
function guardarRevision() {
    const r1El = document.getElementById('rev-1');
    const r2El = document.getElementById('rev-2');
    const r3El = document.getElementById('rev-3');
    
    if (!r1El || !r2El || !r3El) return;
    
    const r1 = r1El.value.trim();
    const r2 = r2El.value.trim();
    const r3 = r3El.value.trim();
    
    if (!r1 && !r2 && !r3) {
        return showToast('Escribe al menos una respuesta.', false);
    }

    const hoy = new Date().toDateString();
    const fechaDisplay = new Date().toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
    
    const entrada = { fechaKey: hoy, fecha: fechaDisplay, r1, r2, r3 };

    const idx = db.revisiones.findIndex(r => r.fechaKey === hoy);
    if (idx >= 0) {
        db.revisiones[idx] = entrada;
    } else {
        db.revisiones.unshift(entrada);
    }

    db.revisionHoy = hoy;
    saveDB();
    actualizarUI();
    playSynthSound('levelUp');
    showToast('+3 XP. Día cerrado mentalmente.', true);
}

/**
 * Renderiza el estado del formulario de revisión de hoy y la lista de revisiones históricas.
 * @returns {void}
 */
function renderRevisionHoy() {
    const hoy = new Date().toDateString();
    const form = document.getElementById('rev-form');
    const resumen = document.getElementById('revision-guardada');
    const historial = document.getElementById('historial-revisiones');
    
    if (!form || !resumen) return;

    const revHoy = db.revisiones.find(r => r.fechaKey === hoy);

    if (revHoy) {
        // Día cerrado: ocultar formulario de respuestas, mostrar resumen
        form.style.display = 'none';
        resumen.style.display = 'block';
        resumen.innerHTML = `
            <div style="color:var(--green);font-weight:700;font-size:12px;margin-bottom:10px">` +
            `✔ DÍA CERRADO — ${escHtml(revHoy.fecha)}</div>
            <div style="font-size:11px;line-height:1.9;color:var(--text-muted)">
                <div><span style="color:var(--green)">↑</span> <b style="color:var(--text)">Lo que me acercó:</b> ${escHtml(revHoy.r1)}</div>
                <div><span style="color:var(--red)">✗</span> <b style="color:var(--text)">Fallo / corrección:</b> ${escHtml(revHoy.r2)}</div>
                <div><span style="color:var(--amber)">→</span> <b style="color:var(--text)">Intención de mañana:</b> ${escHtml(revHoy.r3)}</div>
            </div>`;
    } else {
        // Nuevo día: mostrar formulario limpio
        form.style.display = 'block';
        resumen.style.display = 'none';
        
        // Limpiar campos solo si es un día diferente al del último guardado
        if (db.revisionHoy !== hoy) {
            const r1 = document.getElementById('rev-1');
            const r2 = document.getElementById('rev-2');
            const r3 = document.getElementById('rev-3');
            if (r1) r1.value = '';
            if (r2) r2.value = '';
            if (r3) r3.value = '';
        }
    }

    // Historial de revisiones de días anteriores
    if (historial) {
        const anteriores = db.revisiones.filter(r => r.fechaKey !== hoy);
        if (!anteriores.length) {
            historial.innerHTML = '<div class="empty-state">Cierra tu primer día para ver el historial aquí.</div>';
        } else {
            historial.innerHTML = anteriores.map(r => `
                <div style="padding:12px 14px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;margin-bottom:8px">
                    <div style="font-size:10px;color:var(--text-muted);font-family:'Space Mono',monospace;margin-bottom:6px;text-transform:capitalize">${escHtml(r.fecha || r.fechaKey)}</div>
                    <div style="font-size:11px;line-height:1.9;color:var(--text-muted)">
                        <div><span style="color:var(--green)">↑</span> ${escHtml(r.r1 || '')}</div>
                        <div><span style="color:var(--red)">✗</span> ${escHtml(r.r2 || '')}</div>
                        <div><span style="color:var(--amber)">→</span> ${escHtml(r.r3 || '')}</div>
                    </div>
                </div>`).join('');
        }
    }
}
