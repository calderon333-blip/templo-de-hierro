/**
 * @file notificaciones.js
 * @description Gestión de recordatorios diarios locales y permisos de notificaciones de la PWA.
 */

// Inicialización por defecto de las preferencias en el objeto db si no existen
if (!db.notifSettings) {
    db.notifSettings = {
        morningTime: '07:00',
        morningEnabled: false,
        afternoonTime: '14:00',
        afternoonEnabled: false,
        eveningTime: '21:00',
        eveningEnabled: false,
        lastSentDates: { morning: '', afternoon: '', evening: '' }
    };
}

/**
 * Solicita el permiso de notificaciones en el navegador.
 * @returns {Promise<void>}
 */
async function solicitarPermisoNotif() {
    if (!('Notification' in window)) {
        showToast('Las notificaciones no están soportadas en este navegador.', false);
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        actualizarPermisoUI();
        if (permission === 'granted') {
            showToast('Permiso de notificaciones concedido.', true);
        } else {
            showToast('Permiso denegado. No recibirás recordatorios.', false);
        }
    } catch (e) {
        console.error('Error al solicitar permiso de notificaciones:', e);
    }
}

/**
 * Actualiza la UI de configuración con el estado del permiso de notificaciones.
 * @returns {void}
 */
function actualizarPermisoUI() {
    const lbl = document.getElementById('notif-permission-lbl');
    const btn = document.getElementById('btn-request-notif');
    if (!lbl || !btn) return;

    if (!('Notification' in window)) {
        lbl.textContent = 'No soportado';
        lbl.style.color = 'var(--red)';
        btn.style.display = 'none';
        return;
    }

    const state = Notification.permission;
    if (state === 'granted') {
        lbl.textContent = 'Permitido';
        lbl.style.color = 'var(--green)';
        btn.style.display = 'none';
    } else if (state === 'denied') {
        lbl.textContent = 'Bloqueado';
        lbl.style.color = 'var(--red)';
        btn.textContent = 'Desbloquear';
        btn.style.display = 'block';
    } else {
        lbl.textContent = 'Sin configurar';
        lbl.style.color = 'var(--text-muted)';
        btn.textContent = 'Solicitar';
        btn.style.display = 'block';
    }
}

/**
 * Carga los valores actuales de configuración en los elementos HTML de la pestaña Forja.
 * @returns {void}
 */
function cargarNotifSettingsUI() {
    const s = db.notifSettings;
    
    const morningTime = document.getElementById('notif-time-morning');
    const morningEnabled = document.getElementById('notif-enabled-morning');
    const afternoonTime = document.getElementById('notif-time-afternoon');
    const afternoonEnabled = document.getElementById('notif-enabled-afternoon');
    const eveningTime = document.getElementById('notif-time-evening');
    const eveningEnabled = document.getElementById('notif-enabled-evening');

    if (morningTime) morningTime.value = s.morningTime || '07:00';
    if (morningEnabled) morningEnabled.checked = !!s.morningEnabled;
    
    if (afternoonTime) afternoonTime.value = s.afternoonTime || '14:00';
    if (afternoonEnabled) afternoonEnabled.checked = !!s.afternoonEnabled;
    
    if (eveningTime) eveningTime.value = s.eveningTime || '21:00';
    if (eveningEnabled) eveningEnabled.checked = !!s.eveningEnabled;

    actualizarPermisoUI();
}

/**
 * Lee los valores de la UI y los guarda en la base de datos de usuario.
 * @returns {void}
 */
function saveNotifSettings() {
    const morningTime = document.getElementById('notif-time-morning');
    const morningEnabled = document.getElementById('notif-enabled-morning');
    const afternoonTime = document.getElementById('notif-time-afternoon');
    const afternoonEnabled = document.getElementById('notif-enabled-afternoon');
    const eveningTime = document.getElementById('notif-time-evening');
    const eveningEnabled = document.getElementById('notif-enabled-evening');

    db.notifSettings = {
        morningTime: morningTime ? morningTime.value : '07:00',
        morningEnabled: morningEnabled ? morningEnabled.checked : false,
        afternoonTime: afternoonTime ? afternoonTime.value : '14:00',
        afternoonEnabled: afternoonEnabled ? afternoonEnabled.checked : false,
        eveningTime: eveningTime ? eveningTime.value : '21:00',
        eveningEnabled: eveningEnabled ? eveningEnabled.checked : false,
        lastSentDates: db.notifSettings.lastSentDates || { morning: '', afternoon: '', evening: '' }
    };

    saveDB();
    showToast('Preferencias de recordatorios guardadas.', true);
}

/**
 * Lanza una notificación física e inmediata en el dispositivo.
 * @param {string} title - Título de la alerta
 * @param {string} body - Mensaje secundario
 * @returns {void}
 */
function triggerLocalNotification(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;

    // Si el Service Worker está activo y controlando la página, usarlo (requerido en móviles)
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.ready.then(reg => {
            reg.showNotification(title, {
                body: body,
                icon: 'assets/icons/icon-192.png',
                badge: 'assets/icons/icon-192.png',
                vibrate: [200, 100, 200],
                tag: 'templo-hierro-alert',
                renotify: true
            });
        }).catch(() => {
            new Notification(title, { body: body, icon: 'assets/icons/icon-192.png' });
        });
    } else {
        // Fallback instantáneo para escritorio/local sin SW activo
        new Notification(title, { 
            body: body, 
            icon: 'assets/icons/icon-192.png' 
        });
    }
}

/**
 * Envía una notificación de prueba.
 * @returns {void}
 */
function probarNotificacion() {
    if (Notification.permission !== 'granted') {
        solicitarPermisoNotif();
        return;
    }
    triggerLocalNotification('Templo de Hierro ⚡', 'Alerta de prueba — Sigue enfocado en la forja de tu disciplina.');
}

/**
 * Comprueba los tiempos configurados de forma activa (Alarma de fondo).
 * Se ejecuta en un intervalo continuo cada 30 segundos.
 * @returns {void}
 */
function checkNotificationSchedule() {
    if (Notification.permission !== 'granted') return;

    const ahora = new Date();
    const hh = String(ahora.getHours()).padStart(2, '0');
    const mm = String(ahora.getMinutes()).padStart(2, '0');
    const horaActualStr = `${hh}:${mm}`;
    
    // Generar llave de fecha para evitar duplicar alertas el mismo día (ej. '2026-06-27')
    const hoyKey = ahora.toISOString().split('T')[0];
    
    const s = db.notifSettings;
    if (!s.lastSentDates) s.lastSentDates = { morning: '', afternoon: '', evening: '' };

    // 1. Alerta de Mañana
    if (s.morningEnabled && s.morningTime === horaActualStr && s.lastSentDates.morning !== hoyKey) {
        triggerLocalNotification('Amanecer Guerrero ⚡', 'Hora de iniciar el día. Configura tu plan de ataque y blinda tu dopamina.');
        s.lastSentDates.morning = hoyKey;
        saveDB();
    }

    // 2. Alerta de Racha / Ataque
    if (s.afternoonEnabled && s.afternoonTime === horaActualStr && s.lastSentDates.afternoon !== hoyKey) {
        triggerLocalNotification('Foco de Ataque ⚔', 'Mitad del día. Es momento de atacar las tareas más difíciles de tu cola de ataque.');
        s.lastSentDates.afternoon = hoyKey;
        saveDB();
    }

    // 3. Alerta de Cierre
    if (s.eveningEnabled && s.eveningTime === horaActualStr && s.lastSentDates.evening !== hoyKey) {
        triggerLocalNotification('Cierre del Templo 🕯', 'El día termina. Completa tu bitácora nocturna y declara tu día invicto.');
        s.lastSentDates.evening = hoyKey;
        saveDB();
    }
}

// Inicialización automática de la UI de permisos y bucle de alarmas
document.addEventListener('DOMContentLoaded', () => {
    cargarNotifSettingsUI();
    
    // Verificar cada 30 segundos el cronograma de recordatorios
    setInterval(checkNotificationSchedule, 30000);
});
