/**
 * Timer State Machine
 *
 * タイマーの全状態遷移を純粋関数で管理する。
 * state + event → nextState を一元管理する。
 * 不正遷移は null を返す（無視ポリシー）。
 */

/**
 * 状態定数
 */
export const STATE = {
    IDLE: 'idle',
    RUNNING_FOCUS: 'running_focus',
    RUNNING_BREAK_SHORT: 'running_break_short',
    RUNNING_BREAK_LONG: 'running_break_long',
    PAUSED: 'paused',
    COMPLETED: 'completed',
};

/**
 * イベント定数
 */
export const EVENT = {
    START: 'START',
    PAUSE: 'PAUSE',
    RESUME: 'RESUME',
    RESET: 'RESET',
    COMPLETE_PHASE: 'COMPLETE_PHASE',
};

/**
 * 状態遷移テーブル
 * key: `${state}:${event}` → nextState
 */
const TRANSITIONS = {
    [`${STATE.IDLE}:${EVENT.START}`]: STATE.RUNNING_FOCUS,
    [`${STATE.IDLE}:${EVENT.RESET}`]: STATE.IDLE,

    [`${STATE.RUNNING_FOCUS}:${EVENT.PAUSE}`]: STATE.PAUSED,
    [`${STATE.RUNNING_FOCUS}:${EVENT.RESET}`]: STATE.IDLE,
    [`${STATE.RUNNING_FOCUS}:${EVENT.COMPLETE_PHASE}`]: STATE.COMPLETED,

    [`${STATE.RUNNING_BREAK_SHORT}:${EVENT.PAUSE}`]: STATE.PAUSED,
    [`${STATE.RUNNING_BREAK_SHORT}:${EVENT.RESET}`]: STATE.IDLE,
    [`${STATE.RUNNING_BREAK_SHORT}:${EVENT.COMPLETE_PHASE}`]: STATE.COMPLETED,

    [`${STATE.RUNNING_BREAK_LONG}:${EVENT.PAUSE}`]: STATE.PAUSED,
    [`${STATE.RUNNING_BREAK_LONG}:${EVENT.RESET}`]: STATE.IDLE,
    [`${STATE.RUNNING_BREAK_LONG}:${EVENT.COMPLETE_PHASE}`]: STATE.COMPLETED,

    [`${STATE.PAUSED}:${EVENT.RESUME}`]: null, // context に依存（後述）
    [`${STATE.PAUSED}:${EVENT.RESET}`]: STATE.IDLE,

    [`${STATE.COMPLETED}:${EVENT.START}`]: STATE.RUNNING_FOCUS,
    [`${STATE.COMPLETED}:${EVENT.RESET}`]: STATE.IDLE,
};

/**
 * 一時停止中の再開後の状態。
 * 一時停止前のフェーズに戻る。
 *
 * @param {string} pausedPhase - 一時停止前のフェーズ ('focus' | 'short_break' | 'long_break')
 * @returns {string} 対応する RUNNING 状態
 */
function resumeStateFromPhase(pausedPhase) {
    switch (pausedPhase) {
        case 'focus': return STATE.RUNNING_FOCUS;
        case 'short_break': return STATE.RUNNING_BREAK_SHORT;
        case 'long_break': return STATE.RUNNING_BREAK_LONG;
        default: return STATE.RUNNING_FOCUS;
    }
}

/**
 * 状態遷移を実行する。
 *
 * @param {string} currentState - 現在の状態（STATE 定数）
 * @param {string} event - イベント（EVENT 定数）
 * @param {object} [context] - 追加コンテキスト
 * @param {string} [context.pausedPhase] - 一時停止前のフェーズ（RESUME 時に必要）
 * @returns {string|null} 次の状態。遷移不可能な場合は null（無視ポリシー）。
 */
export function transition(currentState, event, context = {}) {
    // RESUME は一時停止前のフェーズに依存するので個別処理
    if (currentState === STATE.PAUSED && event === EVENT.RESUME) {
        const phase = context.pausedPhase || 'focus';
        return resumeStateFromPhase(phase);
    }

    const key = `${currentState}:${event}`;
    if (key in TRANSITIONS) {
        return TRANSITIONS[key];
    }

    // 定義外の遷移は無視（null を返す）
    return null;
}

/**
 * 指定状態でタイマーが動作中かどうかを返す。
 *
 * @param {string} state - STATE 定数
 * @returns {boolean}
 */
export function isRunning(state) {
    return (
        state === STATE.RUNNING_FOCUS ||
        state === STATE.RUNNING_BREAK_SHORT ||
        state === STATE.RUNNING_BREAK_LONG
    );
}

/**
 * 指定状態が休憩中かどうかを返す。
 *
 * @param {string} state - STATE 定数
 * @returns {boolean}
 */
export function isBreak(state) {
    return (
        state === STATE.RUNNING_BREAK_SHORT ||
        state === STATE.RUNNING_BREAK_LONG
    );
}

/**
 * 状態から表示用フェーズラベルを返す。
 *
 * @param {string} state - STATE 定数
 * @returns {string} 日本語ラベル
 */
export function getPhaseLabel(state) {
    switch (state) {
        case STATE.IDLE: return '作業中';
        case STATE.RUNNING_FOCUS: return '作業中';
        case STATE.RUNNING_BREAK_SHORT: return '短い休憩';
        case STATE.RUNNING_BREAK_LONG: return '長い休憩';
        case STATE.PAUSED: return '一時停止中';
        case STATE.COMPLETED: return '完了！';
        default: return '作業中';
    }
}

/**
 * 状態から現在のフェーズ文字列を返す（timerEngine.PHASE との対応）。
 *
 * @param {string} state - STATE 定数
 * @returns {string} 'focus' | 'short_break' | 'long_break'
 */
export function stateToPhase(state) {
    switch (state) {
        case STATE.RUNNING_FOCUS: return 'focus';
        case STATE.RUNNING_BREAK_SHORT: return 'short_break';
        case STATE.RUNNING_BREAK_LONG: return 'long_break';
        default: return 'focus';
    }
}
