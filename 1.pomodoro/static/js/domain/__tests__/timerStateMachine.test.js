/**
 * timerStateMachine のユニットテスト
 *
 * 全状態 × 主要イベントの遷移表を網羅する。
 */
import { describe, it, expect } from 'vitest';
import {
    STATE,
    EVENT,
    transition,
    isRunning,
    isBreak,
    getPhaseLabel,
    stateToPhase,
} from '../../domain/timerStateMachine.js';

// ============================================================
// transition - 正常遷移
// ============================================================
describe('transition - 正常遷移', () => {
    // idle
    it('idle + START → running_focus', () => {
        expect(transition(STATE.IDLE, EVENT.START)).toBe(STATE.RUNNING_FOCUS);
    });

    it('idle + RESET → idle（自己遷移）', () => {
        expect(transition(STATE.IDLE, EVENT.RESET)).toBe(STATE.IDLE);
    });

    // running_focus
    it('running_focus + PAUSE → paused', () => {
        expect(transition(STATE.RUNNING_FOCUS, EVENT.PAUSE)).toBe(STATE.PAUSED);
    });

    it('running_focus + RESET → idle', () => {
        expect(transition(STATE.RUNNING_FOCUS, EVENT.RESET)).toBe(STATE.IDLE);
    });

    it('running_focus + COMPLETE_PHASE → completed', () => {
        expect(transition(STATE.RUNNING_FOCUS, EVENT.COMPLETE_PHASE)).toBe(STATE.COMPLETED);
    });

    // running_break_short
    it('running_break_short + PAUSE → paused', () => {
        expect(transition(STATE.RUNNING_BREAK_SHORT, EVENT.PAUSE)).toBe(STATE.PAUSED);
    });

    it('running_break_short + RESET → idle', () => {
        expect(transition(STATE.RUNNING_BREAK_SHORT, EVENT.RESET)).toBe(STATE.IDLE);
    });

    it('running_break_short + COMPLETE_PHASE → completed', () => {
        expect(transition(STATE.RUNNING_BREAK_SHORT, EVENT.COMPLETE_PHASE)).toBe(STATE.COMPLETED);
    });

    // running_break_long
    it('running_break_long + PAUSE → paused', () => {
        expect(transition(STATE.RUNNING_BREAK_LONG, EVENT.PAUSE)).toBe(STATE.PAUSED);
    });

    it('running_break_long + RESET → idle', () => {
        expect(transition(STATE.RUNNING_BREAK_LONG, EVENT.RESET)).toBe(STATE.IDLE);
    });

    it('running_break_long + COMPLETE_PHASE → completed', () => {
        expect(transition(STATE.RUNNING_BREAK_LONG, EVENT.COMPLETE_PHASE)).toBe(STATE.COMPLETED);
    });

    // paused
    it('paused + RESUME (focus) → running_focus', () => {
        expect(transition(STATE.PAUSED, EVENT.RESUME, { pausedPhase: 'focus' })).toBe(STATE.RUNNING_FOCUS);
    });

    it('paused + RESUME (short_break) → running_break_short', () => {
        expect(transition(STATE.PAUSED, EVENT.RESUME, { pausedPhase: 'short_break' })).toBe(STATE.RUNNING_BREAK_SHORT);
    });

    it('paused + RESUME (long_break) → running_break_long', () => {
        expect(transition(STATE.PAUSED, EVENT.RESUME, { pausedPhase: 'long_break' })).toBe(STATE.RUNNING_BREAK_LONG);
    });

    it('paused + RESET → idle', () => {
        expect(transition(STATE.PAUSED, EVENT.RESET)).toBe(STATE.IDLE);
    });

    // completed
    it('completed + START → running_focus', () => {
        expect(transition(STATE.COMPLETED, EVENT.START)).toBe(STATE.RUNNING_FOCUS);
    });

    it('completed + RESET → idle', () => {
        expect(transition(STATE.COMPLETED, EVENT.RESET)).toBe(STATE.IDLE);
    });
});

// ============================================================
// transition - 不正遷移（null が返ること）
// ============================================================
describe('transition - 不正遷移は null を返す', () => {
    it('idle + PAUSE → null', () => {
        expect(transition(STATE.IDLE, EVENT.PAUSE)).toBeNull();
    });

    it('idle + RESUME → null', () => {
        expect(transition(STATE.IDLE, EVENT.RESUME)).toBeNull();
    });

    it('idle + COMPLETE_PHASE → null', () => {
        expect(transition(STATE.IDLE, EVENT.COMPLETE_PHASE)).toBeNull();
    });

    it('running_focus + START → null', () => {
        expect(transition(STATE.RUNNING_FOCUS, EVENT.START)).toBeNull();
    });

    it('running_focus + RESUME → null', () => {
        expect(transition(STATE.RUNNING_FOCUS, EVENT.RESUME)).toBeNull();
    });

    it('paused + START → null', () => {
        expect(transition(STATE.PAUSED, EVENT.START)).toBeNull();
    });

    it('paused + PAUSE → null', () => {
        expect(transition(STATE.PAUSED, EVENT.PAUSE)).toBeNull();
    });

    it('paused + COMPLETE_PHASE → null', () => {
        expect(transition(STATE.PAUSED, EVENT.COMPLETE_PHASE)).toBeNull();
    });

    it('completed + PAUSE → null', () => {
        expect(transition(STATE.COMPLETED, EVENT.PAUSE)).toBeNull();
    });

    it('completed + RESUME → null', () => {
        expect(transition(STATE.COMPLETED, EVENT.RESUME)).toBeNull();
    });

    it('completed + COMPLETE_PHASE → null', () => {
        expect(transition(STATE.COMPLETED, EVENT.COMPLETE_PHASE)).toBeNull();
    });

    it('未定義のイベントも null を返す', () => {
        expect(transition(STATE.IDLE, 'UNKNOWN_EVENT')).toBeNull();
    });
});

// ============================================================
// isRunning
// ============================================================
describe('isRunning', () => {
    it('running_focus は true', () => {
        expect(isRunning(STATE.RUNNING_FOCUS)).toBe(true);
    });

    it('running_break_short は true', () => {
        expect(isRunning(STATE.RUNNING_BREAK_SHORT)).toBe(true);
    });

    it('running_break_long は true', () => {
        expect(isRunning(STATE.RUNNING_BREAK_LONG)).toBe(true);
    });

    it('idle は false', () => {
        expect(isRunning(STATE.IDLE)).toBe(false);
    });

    it('paused は false', () => {
        expect(isRunning(STATE.PAUSED)).toBe(false);
    });

    it('completed は false', () => {
        expect(isRunning(STATE.COMPLETED)).toBe(false);
    });
});

// ============================================================
// isBreak
// ============================================================
describe('isBreak', () => {
    it('running_break_short は true', () => {
        expect(isBreak(STATE.RUNNING_BREAK_SHORT)).toBe(true);
    });

    it('running_break_long は true', () => {
        expect(isBreak(STATE.RUNNING_BREAK_LONG)).toBe(true);
    });

    it('running_focus は false', () => {
        expect(isBreak(STATE.RUNNING_FOCUS)).toBe(false);
    });

    it('idle は false', () => {
        expect(isBreak(STATE.IDLE)).toBe(false);
    });
});

// ============================================================
// getPhaseLabel
// ============================================================
describe('getPhaseLabel', () => {
    it('idle → "作業中"', () => {
        expect(getPhaseLabel(STATE.IDLE)).toBe('作業中');
    });

    it('running_focus → "作業中"', () => {
        expect(getPhaseLabel(STATE.RUNNING_FOCUS)).toBe('作業中');
    });

    it('running_break_short → "短い休憩"', () => {
        expect(getPhaseLabel(STATE.RUNNING_BREAK_SHORT)).toBe('短い休憩');
    });

    it('running_break_long → "長い休憩"', () => {
        expect(getPhaseLabel(STATE.RUNNING_BREAK_LONG)).toBe('長い休憩');
    });

    it('paused → "一時停止中"', () => {
        expect(getPhaseLabel(STATE.PAUSED)).toBe('一時停止中');
    });

    it('completed → "完了！"', () => {
        expect(getPhaseLabel(STATE.COMPLETED)).toBe('完了！');
    });
});

// ============================================================
// stateToPhase
// ============================================================
describe('stateToPhase', () => {
    it('running_focus → "focus"', () => {
        expect(stateToPhase(STATE.RUNNING_FOCUS)).toBe('focus');
    });

    it('running_break_short → "short_break"', () => {
        expect(stateToPhase(STATE.RUNNING_BREAK_SHORT)).toBe('short_break');
    });

    it('running_break_long → "long_break"', () => {
        expect(stateToPhase(STATE.RUNNING_BREAK_LONG)).toBe('long_break');
    });

    it('それ以外 → "focus"（デフォルト）', () => {
        expect(stateToPhase(STATE.IDLE)).toBe('focus');
        expect(stateToPhase(STATE.PAUSED)).toBe('focus');
    });
});
