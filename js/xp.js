/**
 * @file xp.js
 * @description Lógica del sistema de recompensas por XP (Puntos de Experiencia) y Rangos de Identidad.
 */

/**
 * Puntos de XP otorgados por cada tipo de acción disciplinada.
 * @constant
 * @type {Object.<string, number>}
 */
const XP = {
    dia: 10,
    incomodidad: 5,
    tarea: 3,
    critica: 2,
    check: 1
};

/**
 * Rango de identidad según el XP total acumulado.
 * @constant
 * @type {Array.<{nombre: string, min: number, max: number}>}
 */
const RANGOS = [
    { nombre: 'REBAÑO DE LOCOS', min: 0, max: 15 },
    { nombre: 'PRINCIPIANTE DE LA INCOMODIDAD', min: 15, max: 40 },
    { nombre: 'ZONA DE RAREZA ALCANZADA', min: 40, max: 80 },
    { nombre: 'MENTE DE HIERRO EN FORJA', min: 80, max: 150 },
    { nombre: 'IDENTIDAD INQUEBRANTABLE', min: 150, max: 300 },
    { nombre: 'ÉLITE INVICTA — EFECTO TÚNEL TOTAL', min: 300, max: Infinity }
];

/**
 * Devuelve el objeto del Rango actual que corresponde al XP provisto.
 * @param {number} xp - Puntos de XP acumulados.
 * @returns {{nombre: string, min: number, max: number}} Objeto del rango correspondiente.
 */
function getRango(xp) {
    for (let r of RANGOS) {
        if (xp >= r.min && xp < r.max) return r;
    }
    return RANGOS[RANGOS.length - 1];
}

/**
 * Calcula dinámicamente el XP total acumulado basándose en las acciones registradas.
 * @returns {number} Puntos totales de XP.
 */
function calcXP() {
    let xp = 0;
    xp += db.diasLimpio * XP.dia;
    xp += db.incomodidades.length * XP.incomodidad;
    xp += (db.tareas.filter(t => t.done).length + (db.tareasCompletadasTotal || 0)) * XP.tarea;
    xp += db.criticas.length * XP.critica;
    
    // Rutinas completadas hoy
    const totalRutinas = [...db.rutinaPlantilla.manana, ...db.rutinaPlantilla.tarde, ...db.rutinaPlantilla.noche].length;
    const doneRutinas = Object.values(db.rutinaEstado).filter(Boolean).length;
    if (totalRutinas > 0 && doneRutinas === totalRutinas) {
        xp += 5; // Bonus completo por cerrar todas las rutinas
    }
    
    // Revisiones
    xp += db.revisiones.length * 3;
    
    // Racha bonus
    if (db.diasLimpio >= 7) xp += 20;
    if (db.diasLimpio >= 30) xp += 50;
    return xp;
}
