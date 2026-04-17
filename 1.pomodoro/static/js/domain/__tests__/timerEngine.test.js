/**
 * timerEngine のユニットテスト
 */
import { describe, it, expect } from 'vitest';
import {
    PHASE,
    DEFAULT_CONFIG,
    getPhaseSeconds,
    calculateRemaining,
    formatTime,
    calculateProgress,
    getNextPhase,
} from '../../domain/timerEngine.js';

// ============================================================
// getPhaseSeconds
// ============================================================
describe('getPhaseSeconds', () => {
    it('focus フェーズの秒数を返す', () => {
        expect(getPhaseSeconds(PHASE.FOCUS, DEFAULT_CONFIG)).toBe(25 * 60);
    });

    it('short_break フェーズの秒数を返す', () => {
        expect(getPhaseSeconds(PHASE.SHORT_BREAK, DEFAULT_CONFIG)).toBe(5 * 60);
    });

    it('long_break フェーズの秒数を返す', () => {
        expect(getPhaseSeconds(PHASE.LONG_BREAK, DEFAULT_CONFIG)).toBe(15 * 60);
    });

    it('カスタム設定を使える', () => {
        const custom = { focusMinutes: 50, shortBreakMinutes: 10, longBreakMinutes: 20 };
        expect(getPhaseSeconds(PHASE.FOCUS, custom)).toBe(50 * 60);
    });

    it('不明なフェーズでエラーをスローする', () => {
        expect(() => getPhaseSeconds('unknown', DEFAULT_CONFIG)).toThrow();
    });
});

// ============================================================
// calculateRemaining
// ============================================================
describe('calculateRemaining', () => {
    it('開始直後は合計秒数をそのまま返す', () => {
        const start = 1000;
        const duration = 1500;
        const now = 1000; // 経過0秒
        expect(calculateRemaining(start, duration, now)).toBe(1500);
    });

    it('10秒経過後に残り秒数を返す', () => {
        const start = 0;
        const duration = 1500;
        const now = 10 * 1000; // 10秒経過
        expect(calculateRemaining(start, duration, now)).toBe(1490);
    });

    it('ちょうど終了時に 0 を返す', () => {
        const start = 0;
        const duration = 1500;
        const now = 1500 * 1000;
        expect(calculateRemaining(start, duration, now)).toBe(0);
    });

    it('時間超過時でも 0 未満にならない', () => {
        const start = 0;
        const duration = 100;
        const now = 200 * 1000; // 200秒経過（100秒オーバー）
        expect(calculateRemaining(start, duration, now)).toBe(0);
    });

    it('1秒前は残り 1 を返す（0秒境界）', () => {
        const start = 0;
        const duration = 1500;
        const now = 1499 * 1000;
        expect(calculateRemaining(start, duration, now)).toBe(1);
    });

    it('ミリ秒端数は切り捨てる', () => {
        const start = 0;
        const duration = 1500;
        const now = 999; // 0.999秒経過 → 0秒として扱う
        expect(calculateRemaining(start, duration, now)).toBe(1500);
    });
});

// ============================================================
// formatTime
// ============================================================
describe('formatTime', () => {
    it('1500秒 → "25:00"', () => {
        expect(formatTime(1500)).toBe('25:00');
    });

    it('0秒 → "00:00"', () => {
        expect(formatTime(0)).toBe('00:00');
    });

    it('61秒 → "01:01"', () => {
        expect(formatTime(61)).toBe('01:01');
    });

    it('59秒 → "00:59"', () => {
        expect(formatTime(59)).toBe('00:59');
    });

    it('3600秒 → "60:00"', () => {
        expect(formatTime(3600)).toBe('60:00');
    });

    it('負の値は 0 として扱う', () => {
        expect(formatTime(-10)).toBe('00:00');
    });

    it('小数点以下は切り捨てる', () => {
        expect(formatTime(1500.9)).toBe('25:00');
    });
});

// ============================================================
// calculateProgress
// ============================================================
describe('calculateProgress', () => {
    it('開始直後は 0.0 を返す', () => {
        expect(calculateProgress(0, 1500, 0)).toBe(0.0);
    });

    it('50%経過時に 0.5 を返す', () => {
        const start = 0;
        const duration = 1000;
        const now = 500 * 1000; // 500秒経過
        expect(calculateProgress(start, duration, now)).toBe(0.5);
    });

    it('完了時に 1.0 を返す', () => {
        expect(calculateProgress(0, 1500, 1500 * 1000)).toBe(1.0);
    });

    it('超過時も 1.0 を超えない', () => {
        expect(calculateProgress(0, 100, 9999 * 1000)).toBe(1.0);
    });

    it('duration が 0 の場合は 1.0 を返す', () => {
        expect(calculateProgress(0, 0, 1000)).toBe(1.0);
    });
});

// ============================================================
// getNextPhase
// ============================================================
describe('getNextPhase', () => {
    const cycles = 4;

    it('focus 完了後、規定サイクル未達なら short_break', () => {
        expect(getNextPhase(PHASE.FOCUS, 1, cycles)).toBe(PHASE.SHORT_BREAK);
        expect(getNextPhase(PHASE.FOCUS, 2, cycles)).toBe(PHASE.SHORT_BREAK);
        expect(getNextPhase(PHASE.FOCUS, 3, cycles)).toBe(PHASE.SHORT_BREAK);
    });

    it('focus 完了後、規定サイクル達成なら long_break', () => {
        expect(getNextPhase(PHASE.FOCUS, 4, cycles)).toBe(PHASE.LONG_BREAK);
        expect(getNextPhase(PHASE.FOCUS, 8, cycles)).toBe(PHASE.LONG_BREAK);
    });

    it('short_break 完了後は focus', () => {
        expect(getNextPhase(PHASE.SHORT_BREAK, 1, cycles)).toBe(PHASE.FOCUS);
    });

    it('long_break 完了後は focus', () => {
        expect(getNextPhase(PHASE.LONG_BREAK, 4, cycles)).toBe(PHASE.FOCUS);
    });
});
