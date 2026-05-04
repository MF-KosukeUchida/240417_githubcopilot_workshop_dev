import { describe, it, expect } from 'vitest';
import { FakeClock } from '../domain/clock.js';
import { PHASE, DEFAULT_CONFIG } from '../domain/timerEngine.js';
import { STATE } from '../domain/timerStateMachine.js';
import {
    createInitialState,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
    completePhase,
    autoStartNextPhase,
    computeDisplayData,
} from '../application.js';

describe('application', () => {
    it('開始すると running_focus になり startTime が設定される', () => {
        const clock = new FakeClock(1000);
        const state = createInitialState();

        const next = startSession(state, clock);

        expect(next.timerState).toBe(STATE.RUNNING_FOCUS);
        expect(next.startTime).toBe(1000);
        expect(next.currentPhase).toBe(PHASE.FOCUS);
    });

    it('一時停止→再開で残り時間を維持して再開できる', () => {
        const clock = new FakeClock(0);
        let state = createInitialState();
        state = startSession(state, clock);

        clock.advance(10 * 1000);
        state = pauseSession(state, clock);

        expect(state.timerState).toBe(STATE.PAUSED);
        expect(state.pausedRemaining).toBe(25 * 60 - 10);

        clock.advance(5 * 1000);
        state = resumeSession(state, clock);

        expect(state.timerState).toBe(STATE.RUNNING_FOCUS);

        const display = computeDisplayData(state, clock);
        expect(display.remainingSeconds).toBe(25 * 60 - 10);
    });

    it('作業フェーズ完了時に完了数と集中時間が加算される', () => {
        const clock = new FakeClock(0);
        let state = createInitialState();
        state = startSession(state, clock);

        const completed = completePhase(state, clock);

        expect(completed.timerState).toBe(STATE.COMPLETED);
        expect(completed.completedFocusSessions).toBe(1);
        expect(completed.totalFocusSeconds).toBe(25 * 60);
        expect(completed.currentPhase).toBe(PHASE.SHORT_BREAK);
    });

    it('フェーズ完了後に自動開始すると次フェーズの running 状態になる', () => {
        const clock = new FakeClock(0);
        let state = createInitialState();
        state = {
            ...state,
            timerState: STATE.COMPLETED,
            currentPhase: PHASE.LONG_BREAK,
        };

        const next = autoStartNextPhase(state, clock);
        expect(next.timerState).toBe(STATE.RUNNING_BREAK_LONG);
        expect(next.startTime).toBe(0);
    });

    it('resetSession は設定を維持して初期化する', () => {
        const customConfig = {
            focusMinutes: 30,
            shortBreakMinutes: 7,
            longBreakMinutes: 18,
            cyclesBeforeLongBreak: 3,
        };

        const state = createInitialState(customConfig);
        const reset = resetSession(
            {
                ...state,
                timerState: STATE.PAUSED,
                pausedRemaining: 100,
                completedFocusSessions: 2,
            },
            undefined
        );

        expect(reset.timerState).toBe(STATE.IDLE);
        expect(reset.completedFocusSessions).toBe(0);
        expect(reset.config).toEqual(customConfig);
    });

    it('computeDisplayData は集中時間ラベルを時間付きで返す', () => {
        const clock = new FakeClock(0);
        const state = {
            ...createInitialState(DEFAULT_CONFIG),
            totalFocusSeconds: 90 * 60,
        };

        const display = computeDisplayData(state, clock);
        expect(display.focusTimeLabel).toBe('1時間30分');
        expect(display.timerText).toBe('25:00');
    });
});
