/**
 * @file audio.js
 * @description Sintetizador de audio retro usando Web Audio API (evita depender de archivos de audio externos).
 */

/**
 * Contexto de audio global.
 * @type {AudioContext|null}
 */
let audioCtx = null;

/**
 * Genera y reproduce un sonido sintetizado retro de 8 bits según el tipo de acción realizada.
 * @param {('success'|'error'|'click'|'levelUp')} type - Tipo de sonido a reproducir.
 * @returns {void}
 */
function playSynthSound(type) {
    if (!db.soundEnabled) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }

        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        const now = audioCtx.currentTime;

        if (type === 'success') {
            osc.type = 'square';
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
            osc.frequency.setValueAtTime(523.25, now); // Nota C5
            osc.frequency.setValueAtTime(659.25, now + 0.08); // Nota E5
            osc.frequency.setValueAtTime(783.99, now + 0.16); // Nota G5
            osc.frequency.setValueAtTime(1046.50, now + 0.24); // Nota C6
            osc.start(now);
            osc.stop(now + 0.35);
        } else if (type === 'error') {
            osc.type = 'sawtooth';
            gainNode.gain.setValueAtTime(0.08, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.linearRampToValueAtTime(80, now + 0.4);
            osc.start(now);
            osc.stop(now + 0.4);
        } else if (type === 'click') {
            osc.type = 'sine';
            gainNode.gain.setValueAtTime(0.05, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.frequency.setValueAtTime(800, now);
            osc.start(now);
            osc.stop(now + 0.08);
        } else if (type === 'levelUp') {
            osc.type = 'triangle';
            gainNode.gain.setValueAtTime(0.06, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
            osc.frequency.setValueAtTime(587.33, now); // Nota D5
            osc.frequency.setValueAtTime(587.33, now + 0.08);
            osc.frequency.setValueAtTime(587.33, now + 0.16);
            osc.frequency.setValueAtTime(783.99, now + 0.24); // Nota G5
            osc.frequency.setValueAtTime(987.77, now + 0.36); // Nota B5
            osc.start(now);
            osc.stop(now + 0.6);
        }
    } catch (e) {
        console.error('Error en el sintetizador de audio:', e);
    }
}
