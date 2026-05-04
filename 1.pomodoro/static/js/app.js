/**
 * App エントリーポイント
 *
 * 初期化・ボタンイベント・タイマーティックを管理する。
 * Application ↔ Presentation の橋渡しをする。
 */
import { SystemClock } from './domain/clock.js';
import {
    createInitialState,
    startSession,
    pauseSession,
    resumeSession,
    resetSession,
    completePhase,
    autoStartNextPhase,
    computeDisplayData,
} from './application.js';
import { initElements, render } from './presentation.js';
import { loadSettings } from './infrastructure/settingsRepository.js';
import { saveSession } from './infrastructure/sessionRepository.js';
import { isRunning, STATE } from './domain/timerStateMachine.js';

// ============================================================
// グローバル状態
// ============================================================

const clock = new SystemClock();
let appState = createInitialState();
let tickInterval = null;

// フェーズ開始時刻（saveSession 用）
let phaseStartTime = null;

// ============================================================
// ティック処理（毎秒）
// ============================================================

function tick() {
    if (!isRunning(appState.timerState)) return;

    const displayData = computeDisplayData(appState, clock);

    // 残り 0 秒になったらフェーズ完了
    if (displayData.remainingSeconds <= 0) {
        handlePhaseComplete();
        return;
    }

    render(displayData);
}

// ============================================================
// フェーズ完了処理
// ============================================================

async function handlePhaseComplete() {
    // セッション記録（スタブ）
    if (phaseStartTime !== null) {
        await saveSession({
            phaseType: appState.currentPhase,
            startedAt: phaseStartTime,
            endedAt: clock.now(),
            durationSeconds: Math.round((clock.now() - phaseStartTime) / 1000),
            completed: true,
        });
    }

    // フェーズ完了 → 次フェーズへ自動遷移
    appState = completePhase(appState, clock);
    appState = autoStartNextPhase(appState, clock);
    phaseStartTime = clock.now();

    render(computeDisplayData(appState, clock));
}

// ============================================================
// ボタンイベントハンドラ
// ============================================================

function handleStartBtn() {
    const { timerState } = appState;

    if (timerState === STATE.IDLE || timerState === STATE.COMPLETED) {
        // 開始 / 次へ
        appState = startSession(appState, clock);
        if (timerState === STATE.COMPLETED) {
            // autoStart 済みのため再度 autoStart は不要
            // ただし次フェーズ RUNNING へ遷移させる
            appState = autoStartNextPhase(
                { ...appState, timerState: STATE.COMPLETED },
                clock
            );
        }
        phaseStartTime = clock.now();

    } else if (isRunning(timerState)) {
        // 一時停止
        appState = pauseSession(appState, clock);

    } else if (timerState === STATE.PAUSED) {
        // 再開
        appState = resumeSession(appState, clock);
    }

    render(computeDisplayData(appState, clock));
}

function handleResetBtn() {
    appState = resetSession(appState);
    phaseStartTime = null;
    render(computeDisplayData(appState, clock));
}

// ============================================================
// 初期化
// ============================================================

async function init() {
    // DOM 要素を取得
    initElements();

    // 設定を読み込む（スタブはデフォルト設定を返す）
    const config = await loadSettings();
    appState = createInitialState(config);

    // ボタンイベントを登録
    document.getElementById('startBtn').addEventListener('click', handleStartBtn);
    document.getElementById('resetBtn').addEventListener('click', handleResetBtn);

    // タイマーティック（1秒間隔）
    tickInterval = setInterval(tick, 1000);

    // 初回描画
    render(computeDisplayData(appState, clock));
}

// DOMContentLoaded が既に完了していれば即実行
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
