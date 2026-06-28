/**
 * @file db.js
 * @description Manejo de la persistencia de datos local (localStorage) y estructura del objeto DB.
 */

const STORAGE_KEY = 'templo_hierro_v2';

/**
 * Objeto base de la base de datos de usuario con sus valores por defecto.
 * @type {Object}
 */
let db = {
    version: 3,
    diasLimpio: 0,
    rachMaxima: 0,
    ultimoDiaRegistrado: null,
    historialDias: [],
    tareas: [],
    incomodidades: [],
    criticas: [],
    xpTotal: 0,
    checks: {},
    checksHoy: null,
    crisisHistory: [],
    rutinaPlantilla: { manana: [], tarde: [], noche: [] },
    rutinaHoy: null,
    rutinaEstado: {},
    revisiones: [],
    habitos: [
        { id: 'azucar', nombre: 'Cero azúcar procesada', desc: 'Control del humor basal — inamovible' },
        { id: 'proteina', nombre: 'Dignidad con la comida', desc: 'Sin uso emocional de la comida hoy' },
        { id: 'agua', nombre: 'Hidratación completa', desc: '+2 litros de agua hoy' },
        { id: 'sueno', nombre: 'Sueño disciplinado', desc: 'En cama a la hora pactada' }
    ],
    soundEnabled: true
};

/**
 * Carga el estado de la base de datos de localStorage y realiza las migraciones internas.
 * @returns {void}
 */
function loadDB() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            db = { ...db, ...parsed };
            
            // Migraciones internas para campos nuevos
            if (!db.historialDias) db.historialDias = [];
            if (!db.habitos || db.habitos.length === 0) {
                db.habitos = [
                    { id: 'azucar', nombre: 'Cero azúcar procesada', desc: 'Control del humor basal — inamovible' },
                    { id: 'proteina', nombre: 'Dignidad con la comida', desc: 'Sin uso emocional de la comida hoy' },
                    { id: 'agua', nombre: 'Hidratación completa', desc: '+2 litros de agua hoy' },
                    { id: 'sueno', nombre: 'Sueño disciplinado', desc: 'En cama a la hora pactada' }
                ];
            }
            if (db.soundEnabled === undefined) db.soundEnabled = true;
            if (!db.checks) db.checks = {};
            if (!db.crisisHistory) db.crisisHistory = [];
            if (!db.rutinaPlantilla) db.rutinaPlantilla = { manana: [], tarde: [], noche: [] };
            if (!db.rutinaEstado) db.rutinaEstado = {};
            if (!db.revisiones) db.revisiones = [];
            if (!db.updatedAt) db.updatedAt = Date.now();
            
            // Migrar revisiones antiguas que no tienen fechaKey
            db.revisiones = db.revisiones.map((r, i) => {
                if (!r.fechaKey) r.fechaKey = 'legacy-' + i;
                return r;
            });
        } catch (e) {
            console.error('Error al inicializar la base de datos local:', e);
        }
    }
}

/**
 * Guarda el estado actual del objeto global `db` en localStorage.
 * @returns {void}
 */
function saveDB() {
    db.updatedAt = Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    if (typeof syncSupabasePush === 'function') {
        syncSupabasePush();
    }
}
