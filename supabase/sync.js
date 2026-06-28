/**
 * @file sync.js
 * @description Gestión de autenticación de Supabase y sincronización bidireccional de datos.
 */

let authUser = null;
let syncStatus = 'local'; // 'local', 'syncing', 'synced', 'error'

/**
 * Actualiza el indicador visual del estado de sincronización en el sidebar.
 * @param {string} status - Nuevo estado ('local', 'syncing', 'synced', 'error')
 * @param {string} [msg] - Mensaje descriptivo
 */
function updateSyncStatusUI(status, msg) {
    syncStatus = status;
    const dot = document.querySelector('.sync-dot');
    const text = document.querySelector('.sync-text');
    if (!dot || !text) return;

    dot.className = 'sync-dot ' + status;
    
    switch (status) {
        case 'local':
            text.textContent = msg || 'Modo Local';
            break;
        case 'syncing':
            text.textContent = msg || 'Sincronizando...';
            break;
        case 'synced':
            text.textContent = msg || 'Nube Sincronizada';
            break;
        case 'error':
            text.textContent = msg || 'Error de Conexión';
            break;
    }
}

/**
 * Sube el estado actual de la base de datos local a Supabase.
 * @returns {Promise<void>}
 */
async function syncSupabasePush() {
    if (!authUser) return;
    
    updateSyncStatusUI('syncing');
    try {
        const { error } = await supabaseClient
            .from('datos_usuario')
            .upsert({
                id: authUser.id,
                data: db,
                updated_at: new Date(db.updatedAt).toISOString()
            });

        if (error) throw error;
        updateSyncStatusUI('synced');
    } catch (e) {
        console.error('Error al subir datos a Supabase:', e);
        updateSyncStatusUI('error', 'Fallo al respaldar');
    }
}

/**
 * Descarga y sincroniza los datos desde Supabase con localStorage usando marcas de tiempo.
 * @returns {Promise<void>}
 */
async function syncSupabasePull() {
    if (!authUser) return;

    updateSyncStatusUI('syncing');
    try {
        const { data, error } = await supabaseClient
            .from('datos_usuario')
            .select('data, updated_at')
            .eq('id', authUser.id)
            .maybeSingle();

        if (error) throw error;

        if (data) {
            const remoteDb = data.data;
            const remoteUpdatedAt = remoteDb.updatedAt || new Date(data.updated_at).getTime();
            const localUpdatedAt = db.updatedAt || 0;

            if (remoteUpdatedAt > localUpdatedAt) {
                // Los datos de la nube son más recientes: sobrescribir localmente
                db = remoteDb;
                localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
                actualizarUI();
                showToast('Datos actualizados desde la nube.', true);
                updateSyncStatusUI('synced');
            } else if (localUpdatedAt > remoteUpdatedAt) {
                // Los datos locales son más recientes: subirlos a la nube
                await syncSupabasePush();
            } else {
                updateSyncStatusUI('synced');
            }
        } else {
            // No hay datos remotos aún: inicializar la nube con los datos locales
            await syncSupabasePush();
        }
    } catch (e) {
        console.error('Error al descargar datos de Supabase:', e);
        updateSyncStatusUI('error', 'Fallo al sincronizar');
    }
}

/**
 * Realiza el login de usuario con Supabase.
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<void>}
 */
async function handleLogin(email, password) {
    updateSyncStatusUI('syncing', 'Iniciando sesión...');
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
        updateSyncStatusUI('local');
        throw error;
    }
    showToast('Sesión iniciada.', true);
}

/**
 * Registra un nuevo usuario en Supabase.
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<void>}
 */
async function handleSignUp(email, password) {
    updateSyncStatusUI('syncing', 'Creando cuenta...');
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) {
        updateSyncStatusUI('local');
        throw error;
    }
    showToast('Cuenta creada con éxito.', true);
}

/**
 * Cierra la sesión del usuario.
 * @returns {Promise<void>}
 */
async function handleLogout() {
    updateSyncStatusUI('syncing', 'Cerrando sesión...');
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
        updateSyncStatusUI('error');
        throw error;
    }
    // Por privacidad, limpiamos los datos locales al cerrar sesión
    localStorage.removeItem(STORAGE_KEY);
    window.location.reload();
}

// Suscripción al estado de autenticación de Supabase
supabaseClient.auth.onAuthStateChange(async (event, session) => {
    const authOverlay = document.getElementById('auth-overlay');
    const authLoading = document.getElementById('auth-loading');
    const authForm = document.getElementById('auth-form');
    const modalIcon = document.querySelector('#auth-overlay .modal-icon');
    
    // Ocultar spinner inicial de carga
    if (authLoading) authLoading.style.display = 'none';
    
    if (session) {
        authUser = session.user;
        
        // Ocultar pantalla de bloqueo
        if (authOverlay) {
            authOverlay.classList.remove('open');
        }
        
        // Ejecutar sincronización inicial
        await syncSupabasePull();
    } else {
        authUser = null;
        
        // Mostrar formulario de login e icono si no hay sesión
        if (authForm) authForm.style.display = 'block';
        if (modalIcon) modalIcon.style.display = 'flex';
        
        // Mostrar pantalla de bloqueo
        if (authOverlay) {
            authOverlay.classList.add('open');
        }
        updateSyncStatusUI('local', 'Requiere Sesión');
    }
});

// Captura de eventos del formulario de autenticación en el DOM
document.addEventListener('DOMContentLoaded', () => {
    const authForm = document.getElementById('auth-form');
    const authEmail = document.getElementById('auth-email');
    const authPassword = document.getElementById('auth-password');
    const authTitle = document.getElementById('auth-title');
    const authSubmitBtn = document.getElementById('auth-submit-btn');
    const authToggleBtn = document.getElementById('auth-toggle-btn');
    
    let isLoginMode = true;

    if (authToggleBtn) {
        authToggleBtn.addEventListener('click', () => {
            isLoginMode = !isLoginMode;
            if (isLoginMode) {
                authTitle.textContent = 'Iniciar Sesión';
                authSubmitBtn.textContent = 'INICIAR SESIÓN';
                authToggleBtn.textContent = '¿No tienes cuenta? Regístrate';
            } else {
                authTitle.textContent = 'Registrarse';
                authSubmitBtn.textContent = 'CREAR CUENTA';
                authToggleBtn.textContent = '¿Ya tienes cuenta? Inicia sesión';
            }
        });
    }

    if (authForm) {
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = authEmail.value.trim();
            const password = authPassword.value;

            if (!email || !password) return;

            try {
                authSubmitBtn.disabled = true;
                if (isLoginMode) {
                    await handleLogin(email, password);
                } else {
                    await handleSignUp(email, password);
                }
            } catch (err) {
                console.error(err);
                showToast(err.message || 'Error en autenticación', false);
            } finally {
                authSubmitBtn.disabled = false;
            }
        });
    }
});
