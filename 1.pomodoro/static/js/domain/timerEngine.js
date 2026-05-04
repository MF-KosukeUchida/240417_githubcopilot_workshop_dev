/**
 * Timer Engine
 *
 * タイマー計算を純粋関数で提供する。
 * DOM 操作・副作用なし。ブラウザ依存なし。
 */

/**
 * フェーズ定数
 */
export const PHASE = {
    FOCUS: 'focus',
    SHORT_BREAK: 'short_break',
    LONG_BREAK: 'long_break',
};

/**
 * デフォルト設定
 */
export const DEFAULT_CONFIG = {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    cyclesBeforeLongBreak: 4,
};

/**
 * フェーズに対応した合計秒数を返す。
 *
 * @param {string} phase - PHASE 定数のいずれか
 * @param {object} config - タイマー設定
 * @param {number} config.focusMinutes
 * @param {number} config.shortBreakMinutes
 * @param {number} config.longBreakMinutes
 * @returns {number} 合計秒数
 */
export function getPhaseSeconds(phase, config) {
    switch (phase) {
        case PHASE.FOCUS:
            return config.focusMinutes * 60;
        case PHASE.SHORT_BREAK:
            return config.shortBreakMinutes * 60;
        case PHASE.LONG_BREAK:
            return config.longBreakMinutes * 60;
        default:
            throw new Error(`Unknown phase: ${phase}`);
    }
}

/**
 * 残り時間（秒）を計算する。
 *
 * setInterval の遅延に依存せず、開始時刻との差分で計算する。
 * これにより、バックグラウンド復帰時もズレが生じない。
 *
 * @param {number} startTime - セッション開始時刻（ミリ秒）
 * @param {number} durationSeconds - フェーズ合計秒数
 * @param {number} currentTime - 現在時刻（ミリ秒）
 * @returns {number} 残り秒数。0 未満にはならない。
 */
export function calculateRemaining(startTime, durationSeconds, currentTime) {
    const elapsedSeconds = Math.floor((currentTime - startTime) / 1000);
    const remaining = durationSeconds - elapsedSeconds;
    return Math.max(0, remaining);
}

/**
 * 残り秒数を mm:ss 形式の文字列に変換する。
 *
 * @param {number} seconds - 0以上の秒数
 * @returns {string} "mm:ss" 形式の文字列
 */
export function formatTime(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
}

/**
 * 経過率（0.0〜1.0）を計算する。
 * 円形プログレスバーの表示に使用する。
 *
 * @param {number} startTime - セッション開始時刻（ミリ秒）
 * @param {number} durationSeconds - フェーズ合計秒数
 * @param {number} currentTime - 現在時刻（ミリ秒）
 * @returns {number} 0.0〜1.0 の経過率
 */
export function calculateProgress(startTime, durationSeconds, currentTime) {
    if (durationSeconds <= 0) return 1.0;
    const elapsed = Math.floor((currentTime - startTime) / 1000);
    const progress = elapsed / durationSeconds;
    return Math.min(1.0, Math.max(0.0, progress));
}

/**
 * 次フェーズを決定する。
 *
 * @param {string} currentPhase - 現在のフェーズ
 * @param {number} completedFocusSessions - 完了済み作業セッション数（今回のカウント含む）
 * @param {number} cyclesBeforeLongBreak - 長休憩になるサイクル数
 * @returns {string} 次のフェーズ
 */
export function getNextPhase(currentPhase, completedFocusSessions, cyclesBeforeLongBreak) {
    if (currentPhase === PHASE.FOCUS) {
        if (completedFocusSessions % cyclesBeforeLongBreak === 0) {
            return PHASE.LONG_BREAK;
        }
        return PHASE.SHORT_BREAK;
    }
    return PHASE.FOCUS;
}
