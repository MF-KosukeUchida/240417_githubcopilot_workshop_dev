/**
 * Application 層
 *
 * ユースケースを実行する。Domain層とInfrastructure層を仲介する。
 * 副作用（API呼び出し、setInterval）はここで管理するが、
 * DOM操作は行わず Presentation層へ委譲する。
 */
import { STATE, EVENT, transition, isRunning, stateToPhase, getPhaseLabel } from './domain/timerStateMachine.js';
import {
    PHASE,
    DEFAULT_CONFIG,
    getPhaseSeconds,
    calculateRemaining,
    calculateProgress,
    formatTime,
    getNextPhase,
} from './domain/timerEngine.js';

/**
 * アプリケーション状態
 * @typedef {object} AppState
 * @property {string} timerState - STATE 定数
 * @property {string} currentPhase - PHASE 定数
 * @property {number|null} startTime - セッション開始時刻（ミリ秒）
 * @property {number} pausedRemaining - 一時停止時の残り秒数
 * @property {number} completedFocusSessions - 今日完了した作業セッション数
 * @property {number} totalFocusSeconds - 今日の合計集中秒数
 * @property {object} config - タイマー設定
 */

/**
 * 初期状態を生成する。
 * @param {object} [config]
 * @returns {AppState}
 */
export function createInitialState(config = DEFAULT_CONFIG) {
    return {
        timerState: STATE.IDLE,
        currentPhase: PHASE.FOCUS,
        startTime: null,
        pausedRemaining: null,
        completedFocusSessions: 0,
        totalFocusSeconds: 0,
        config,
    };
}

/**
 * 開始ユースケース
 * @param {AppState} state
 * @param {object} clock - Clock インスタンス
 * @returns {AppState} 新しい状態
 */
export function startSession(state, clock) {
    const nextTimerState = transition(state.timerState, EVENT.START);
    if (!nextTimerState) return state;

    return {
        ...state,
        timerState: nextTimerState,
        currentPhase: PHASE.FOCUS,
        startTime: clock.now(),
        pausedRemaining: null,
    };
}

/**
 * 一時停止ユースケース
 * @param {AppState} state
 * @param {object} clock
 * @returns {AppState}
 */
export function pauseSession(state, clock) {
    const nextTimerState = transition(state.timerState, EVENT.PAUSE);
    if (!nextTimerState) return state;

    const duration = getPhaseSeconds(state.currentPhase, state.config);
    const remaining = calculateRemaining(state.startTime, duration, clock.now());

    return {
        ...state,
        timerState: nextTimerState,
        pausedRemaining: remaining,
        startTime: null,
    };
}

/**
 * 再開ユースケース
 * @param {AppState} state
 * @param {object} clock
 * @returns {AppState}
 */
export function resumeSession(state, clock) {
    const nextTimerState = transition(state.timerState, EVENT.RESUME, {
        pausedPhase: state.currentPhase,
    });
    if (!nextTimerState) return state;

    // 一時停止時の残り秒分だけ「過去」から開始したように見せる
    const duration = getPhaseSeconds(state.currentPhase, state.config);
    const adjusted = clock.now() - (duration - state.pausedRemaining) * 1000;

    return {
        ...state,
        timerState: nextTimerState,
        startTime: adjusted,
        pausedRemaining: null,
    };
}

/**
 * リセットユースケース
 * @param {AppState} state
 * @param {object} config - リセット後の設定（省略時は現在の設定を継続）
 * @returns {AppState}
 */
export function resetSession(state, config) {
    return createInitialState(config || state.config);
}

/**
 * フェーズ完了ユースケース
 * @param {AppState} state
 * @param {object} clock
 * @returns {AppState}
 */
export function completePhase(state, clock) {
    const nextTimerState = transition(state.timerState, EVENT.COMPLETE_PHASE);
    if (!nextTimerState) return state;

    // 作業セッション完了の場合はカウント・集中時間を更新
    let completedFocusSessions = state.completedFocusSessions;
    let totalFocusSeconds = state.totalFocusSeconds;

    if (state.currentPhase === PHASE.FOCUS) {
        completedFocusSessions += 1;
        totalFocusSeconds += getPhaseSeconds(PHASE.FOCUS, state.config);
    }

    // 次フェーズを決定
    const nextPhase = getNextPhase(
        state.currentPhase,
        completedFocusSessions,
        state.config.cyclesBeforeLongBreak
    );

    return {
        ...state,
        timerState: nextTimerState,
        currentPhase: nextPhase,
        startTime: null,
        pausedRemaining: null,
        completedFocusSessions,
        totalFocusSeconds,
    };
}

/**
 * フェーズ完了後に自動で次セッションを開始する。
 * @param {AppState} state - completePhase の戻り値
 * @param {object} clock
 * @returns {AppState}
 */
export function autoStartNextPhase(state, clock) {
    // COMPLETED 状態から START イベントで次フェーズへ
    const nextTimerState = transition(STATE.COMPLETED, EVENT.START);
    if (!nextTimerState) return state;

    // 次フェーズに対応した RUNNING 状態へ変換
    let runningState;
    switch (state.currentPhase) {
        case PHASE.SHORT_BREAK:
            runningState = STATE.RUNNING_BREAK_SHORT;
            break;
        case PHASE.LONG_BREAK:
            runningState = STATE.RUNNING_BREAK_LONG;
            break;
        default:
            runningState = STATE.RUNNING_FOCUS;
    }

    return {
        ...state,
        timerState: runningState,
        startTime: clock.now(),
        pausedRemaining: null,
    };
}

/**
 * 現在の表示用データを計算して返す。
 * Presentation層が必要とするデータをまとめて提供する。
 *
 * @param {AppState} state
 * @param {object} clock
 * @returns {object} 表示用データ
 */
export function computeDisplayData(state, clock) {
    const duration = getPhaseSeconds(state.currentPhase, state.config);

    let remainingSeconds;
    let progress;

    if (state.timerState === STATE.PAUSED && state.pausedRemaining !== null) {
        remainingSeconds = state.pausedRemaining;
        progress = 1 - remainingSeconds / duration;
    } else if (isRunning(state.timerState) && state.startTime !== null) {
        remainingSeconds = calculateRemaining(state.startTime, duration, clock.now());
        progress = calculateProgress(state.startTime, duration, clock.now());
    } else {
        remainingSeconds = duration;
        progress = 0;
    }

    // 集中時間を "X時間Y分" 形式に変換
    const totalMinutes = Math.floor(state.totalFocusSeconds / 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    let focusTimeLabel;
    if (hours > 0 && minutes > 0) {
        focusTimeLabel = `${hours}時間${minutes}分`;
    } else if (hours > 0) {
        focusTimeLabel = `${hours}時間`;
    } else {
        focusTimeLabel = `${minutes}分`;
    }

    return {
        timerText: formatTime(remainingSeconds),
        progress,
        phaseLabel: getPhaseLabel(state.timerState),
        completedCount: state.completedFocusSessions,
        focusTimeLabel,
        isRunning: isRunning(state.timerState),
        isPaused: state.timerState === STATE.PAUSED,
        isIdle: state.timerState === STATE.IDLE,
        isCompleted: state.timerState === STATE.COMPLETED,
        remainingSeconds,
    };
}
