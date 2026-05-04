/**
 * Settings Repository（実装版）
 *
 * API 経由で設定を取得・保存する。
 */
import { DEFAULT_CONFIG } from '../domain/timerEngine.js';

/**
 * 設定を取得する。
 * GET /api/settings を呼び出す。
 *
 * @returns {Promise<object>} タイマー設定
 */
export async function loadSettings() {
    try {
        const response = await fetch('/api/settings');
        if (!response.ok) {
            console.warn('[SettingsRepository] loadSettings failed:', response.status);
            return { ...DEFAULT_CONFIG };
        }

        const data = await response.json();
        console.debug('[SettingsRepository] loadSettings success:', data);
        return {
            focusMinutes: data.focus_minutes || DEFAULT_CONFIG.focusMinutes,
            shortBreakMinutes: data.short_break_minutes || DEFAULT_CONFIG.shortBreakMinutes,
            longBreakMinutes: data.long_break_minutes || DEFAULT_CONFIG.longBreakMinutes,
            cyclesBeforeLongBreak: data.cycles_before_long_break || DEFAULT_CONFIG.cyclesBeforeLongBreak,
        };

    } catch (err) {
        console.error('[SettingsRepository] loadSettings exception:', err);
        return { ...DEFAULT_CONFIG };
    }
}

/**
 * 設定を保存する。
 * POST /api/settings を呼び出す。
 *
 * @param {object} settings
 * @returns {Promise<void>}
 */
export async function saveSettings(settings) {
    try {
        const response = await fetch('/api/settings', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                focus_minutes: settings.focusMinutes,
                short_break_minutes: settings.shortBreakMinutes,
                long_break_minutes: settings.longBreakMinutes,
                cycles_before_long_break: settings.cyclesBeforeLongBreak,
            }),
        });

        if (!response.ok) {
            console.error('[SettingsRepository] saveSettings failed:', response.status);
            return;
        }

        console.debug('[SettingsRepository] saveSettings success');

    } catch (err) {
        console.error('[SettingsRepository] saveSettings exception:', err);
    }
}
