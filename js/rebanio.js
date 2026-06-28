/**
 * @file rebanio.js
 * @description Lógica del módulo "Ruido del Rebaño" (Archivar frases limitantes ajenas al olvido táctico).
 */

/**
 * Archiva una crítica limitante, ya sea seleccionada del menú o escrita a medida.
 * @returns {void}
 */
function archivarCritica() {
    const customInput = document.getElementById('input-critica-custom');
    const select = document.getElementById('input-critica');
    
    if (!customInput || !select) return;
    
    const custom = customInput.value.trim();
    const selected = select.value;
    const texto = custom || selected;
    
    db.criticas.unshift({
        texto,
        fecha: new Date().toLocaleDateString('es-ES')
    });
    
    customInput.value = '';
    saveDB();
    actualizarUI();
    playSynthSound('success');
    triggerHapticFeedback('success');
    showToast(`+${XP.critica} XP. Ruido destruido.`, true);
}

/**
 * Renderiza el listado de ruido de rebaño mandado al olvido táctico.
 * @returns {void}
 */
function renderCriticas() {
    const container = document.getElementById('contenedor-criticas');
    if (!container) return;
    if (!db.criticas.length) {
        container.innerHTML = '<div class="empty-state">El archivo de ruido destruido está vacío.</div>';
        return;
    }
    container.innerHTML = db.criticas.map(c => `
        <div class="critica-item">
            <div class="critica-fecha">${c.fecha}</div>
            <div class="critica-text">${escHtml(c.texto)}</div>
        </div>
    `).join('');
}
