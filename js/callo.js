/**
 * @file callo.js
 * @description Lógica del módulo "Callo Mental" (Incomodidad voluntaria y bitácora de forja de voluntad).
 */

/**
 * Registra un sufrimiento/incomodidad voluntaria superada hoy, recalculando XP e interfaz.
 * @returns {void}
 */
function registrarIncomodidad() {
    const actionSelect = document.getElementById('inc-accion');
    const reflectionSelect = document.getElementById('inc-reflexion');
    const noteInput = document.getElementById('inc-nota');
    
    if (!actionSelect || !reflectionSelect || !noteInput) return;
    
    const acc = actionSelect.value;
    const ref = reflectionSelect.value;
    const nota = noteInput.value.trim();
    
    db.incomodidades.unshift({
        accion: acc,
        reflexion: ref,
        nota: nota,
        fecha: new Date().toLocaleDateString('es-ES', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        })
    });
    
    noteInput.value = '';
    saveDB();
    actualizarUI();
    playSynthSound('levelUp');
    triggerHapticFeedback('success');
    showToast(`+${XP.incomodidad} XP. Capa de acero forjada.`, true);
}

/**
 * Renderiza el feed cronológico de sufrimientos voluntarios superados.
 * @returns {void}
 */
function renderIncomodidades() {
    const container = document.getElementById('historial-inco');
    if (!container) return;
    if (!db.incomodidades.length) {
        container.innerHTML = '<div class="empty-state">Aún no has registrado sufrimiento voluntario.</div>';
        return;
    }
    container.innerHTML = db.incomodidades.map(i => `
        <div class="inco-item">
            <div class="inco-header">
                <span class="inco-badge">CAPA DE ACERO</span>
                <span class="inco-fecha">${i.fecha}</span>
            </div>
            <div class="inco-accion">${escHtml(i.accion)}</div>
            <div class="inco-reflexion">→ ${escHtml(i.reflexion)}</div>
            ${i.nota ? `<div style="font-size:10px;color:var(--text-muted);margin-top:4px">${escHtml(i.nota)}</div>` : ''}
        </div>
    `).join('');
}
