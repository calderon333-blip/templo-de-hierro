/**
 * @file init.js
 * @description Script de inicio de la aplicación. Carga datos, ejecuta resets y configura listeners globales.
 */

/**
 * Resetea el contador de días invictos a 0 (simulación de recaída/reinicio).
 * No borra el historial de días ni el XP acumulado.
 * @returns {void}
 */
function resetearDias() {
    if (!confirm('¿Resetear la racha? Esto simula una recaída. El historial y XP no se borran.')) return;
    db.diasLimpio = 0;
    db.ultimoDiaRegistrado = null;
    saveDB();
    actualizarUI();
    playSynthSound('error');
    showToast('Racha reseteada. Vuelve a empezar. Más fuerte.', false);
}

// Inicialización de la aplicación al cargar los scripts
loadDB();
checkDailyReset();
selDiff(2);
actualizarUI();

// Listener global para cerrar el modal de crisis al hacer clic en la zona difuminada del fondo
const modalCrisis = document.getElementById('modal-crisis');
if (modalCrisis) {
    modalCrisis.addEventListener('click', function(e) {
        if (e.target === this) {
            cerrarCrisis();
        }
    });
}
// Registro de Service Worker para soporte offline (PWA)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registrado con éxito:', reg.scope))
            .catch(err => console.error('Error al registrar el Service Worker:', err));
    });
}
