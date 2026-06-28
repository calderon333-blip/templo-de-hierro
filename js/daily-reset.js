/**
 * @file daily-reset.js
 * @description Lógica del cambio de día natural para reiniciar los hábitos del blindaje dopaminérgico y rutinas.
 */

/**
 * Verifica si ha cambiado la fecha del sistema con respecto al último registro guardado.
 * Si es un día nuevo, vacía el estado de los checks de hábitos y el progreso diario de rutinas.
 * @returns {void}
 */
function checkDailyReset() {
    const hoy = new Date().toDateString();
    if (db.checksHoy !== hoy) {
        db.checks = {};
        db.habitos.forEach(h => {
            db.checks[h.id] = false;
        });
        db.checksHoy = hoy;
        
        // Reset del estado diario de las rutinas de mañana, tarde y noche
        if (db.rutinaHoy !== hoy) {
            db.rutinaEstado = {};
            db.rutinaHoy = hoy;
        }
        saveDB();
    }
}
