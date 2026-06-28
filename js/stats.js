/**
 * @file stats.js
 * @description Lógica estadística para calcular las rachas consecutivas (invictas) y renderizar la pestaña de progreso.
 */

/**
 * Calcula la racha actual e invicta máxima de días consecutivos analizando el historial.
 * @returns {{actual: number, maxima: number}} Objeto con la racha actual y la máxima histórica.
 */
function calcularRachas() {
    if (db.historialDias.length === 0) return { actual: 0, maxima: 0 };
    
    // Ordenar fechas cronológicamente
    const dates = db.historialDias.map(d => new Date(d)).sort((a, b) => a - b);
    
    let maxStreak = 0;
    let tempStreak = 0;
    
    /**
     * Devuelve la diferencia en días naturales entre dos fechas.
     * @param {Date} d1 - Fecha inicial.
     * @param {Date} d2 - Fecha final.
     * @returns {number} Número de días transcurridos.
     */
    const diffDays = (d1, d2) => {
        const utc1 = Date.UTC(d1.getFullYear(), d1.getMonth(), d1.getDate());
        const utc2 = Date.UTC(d2.getFullYear(), d2.getMonth(), d2.getDate());
        return Math.floor((utc2 - utc1) / (1000 * 60 * 60 * 24));
    };
    
    for (let i = 0; i < dates.length; i++) {
        if (i === 0) {
            tempStreak = 1;
        } else {
            const diff = diffDays(dates[i-1], dates[i]);
            if (diff === 1) {
                tempStreak++;
            } else if (diff > 1) {
                if (tempStreak > maxStreak) maxStreak = tempStreak;
                tempStreak = 1;
            }
        }
    }
    if (tempStreak > maxStreak) maxStreak = tempStreak;
    
    const hoy = new Date();
    const yesterday = new Date();
    yesterday.setDate(hoy.getDate() - 1);
    
    let hasToday = db.historialDias.includes(hoy.toDateString());
    let hasYesterday = db.historialDias.includes(yesterday.toDateString());
    
    let currentStreak = 0;
    if (hasToday || hasYesterday) {
        let lastDate = new Date(dates[dates.length - 1]);
        if (diffDays(lastDate, hoy) <= 1) {
            currentStreak = 1;
            for (let i = dates.length - 2; i >= 0; i--) {
                const diff = diffDays(new Date(dates[i]), lastDate);
                if (diff === 1) {
                    currentStreak++;
                    lastDate = new Date(dates[i]);
                } else if (diff > 1) {
                    break;
                }
            }
        }
    }
    
    return { actual: currentStreak, maxima: maxStreak };
}

/**
 * Renderiza el gráfico de barras semanales, el desglose de XP y los récords personales.
 * @returns {void}
 */
function renderStats() {
    // Gráfica semanal (últimas 4 semanas)
    const chartWrap = document.getElementById('chart-semanal');
    const chartLabels = document.getElementById('chart-labels');
    if (!chartWrap || !chartLabels) return;
    
    const today = new Date();
    let barHTML = '', labelHTML = '';
    let weeklyData = [];

    for (let w = 3; w >= 0; w--) {
        let count = 0;
        for (let d = 6; d >= 0; d--) {
            const date = new Date(today);
            date.setDate(today.getDate() - (w * 7 + d));
            if (db.historialDias.includes(date.toDateString())) count++;
        }
        weeklyData.push(count);
    }

    const maxVal = Math.max(...weeklyData, 1);
    weeklyData.forEach((v, i) => {
        const pct = (v / maxVal * 100);
        barHTML += `<div class="bar-item">
            <div class="bar-fill ${v > 0 ? 'won' : ''}" style="height:${pct}%"></div>
        </div>`;
        labelHTML += `<span style="font-size:9px;color:var(--text-dim);font-family:'Space Mono',monospace;flex:1;text-align:center">S-${3-i} (${v}/7)</span>`;
    });

    chartWrap.innerHTML = barHTML;
    chartLabels.innerHTML = labelHTML;

    // Desglose de XP (fuentes de XP)
    const xpBreakdown = document.getElementById('xp-breakdown');
    if (xpBreakdown) {
        xpBreakdown.innerHTML = `
            <div class="score-row"><span class="score-label">Días invictos (×${XP.dia})</span><span class="score-val">+${db.diasLimpio * XP.dia}</span></div>
            <div class="score-row"><span class="score-label">Incomodidades (×${XP.incomodidad})</span><span class="score-val">+${db.incomodidades.length * XP.incomodidad}</span></div>
            <div class="score-row"><span class="score-label">Tareas completadas (×${XP.tarea})</span><span class="score-val">+${(db.tareas.filter(t=>t.done).length + (db.tareasCompletadasTotal || 0)) * XP.tarea}</span></div>
            <div class="score-row"><span class="score-label">Ruido archivado (×${XP.critica})</span><span class="score-val">+${db.criticas.length * XP.critica}</span></div>
            ${db.diasLimpio >= 7 ? '<div class="score-row"><span class="score-label">Bonus racha 7d</span><span class="score-val">+20</span></div>' : ''}
            ${db.diasLimpio >= 30 ? '<div class="score-row"><span class="score-label">Bonus racha 30d</span><span class="score-val">+50</span></div>' : ''}
            <div class="score-row" style="border-top:1px solid var(--border2);margin-top:4px"><span style="font-weight:700">TOTAL XP</span><span class="score-val" style="color:var(--red)">${db.xpTotal}</span></div>
        `;
    }

    // Récords personales
    const records = document.getElementById('records');
    if (records) {
        records.innerHTML = `
            <div class="score-row"><span class="score-label">Racha máxima</span><span class="score-val">${db.rachMaxima} días</span></div>
            <div class="score-row"><span class="score-label">Racha actual</span><span class="score-val">${db.diasLimpio} días</span></div>
            <div class="score-row"><span class="score-label">Total crisis superadas</span><span class="score-val">${db.crisisHistory.length}</span></div>
            <div class="score-row"><span class="score-label">Días con datos</span><span class="score-val">${db.historialDias.length}</span></div>
        `;
    }
}
