/**
 * Presentation 層
 *
 * state から DOM 更新へのマッピングを担当する。
 * Application層から渡された表示用データをそのまま DOM に反映する。
 * ビジネスロジックは一切持たない。
 */

// SVG 円の周長（r=90 の場合： 2 * π * 90 ≈ 565.49）
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * 90;

/**
 * DOM 要素キャッシュ（初回取得後は再取得しない）
 */
const el = {};

/**
 * DOM 要素を初期化する。
 * app.js の初期化時に1回呼ぶ。
 */
export function initElements() {
    el.timerText     = document.getElementById('timerText');
    el.phaseLabel    = document.getElementById('phaseLabel');
    el.progressRing  = document.getElementById('progressRing');
    el.startBtn      = document.getElementById('startBtn');
    el.resetBtn      = document.getElementById('resetBtn');
    el.completedCount = document.getElementById('completedCount');
    el.focusMinutes  = document.getElementById('focusMinutes');
}

/**
 * タイマー表示を更新する。
 * @param {string} text - "mm:ss" 形式の文字列
 */
export function renderTimer(text) {
    if (el.timerText) el.timerText.textContent = text;
}

/**
 * 円形プログレスバーを更新する。
 * stroke-dashoffset を変化させてリングの進行を表現する。
 *
 * @param {number} progress - 0.0〜1.0 の経過率
 */
export function renderCircleProgress(progress) {
    if (!el.progressRing) return;
    // 経過率に応じて dashoffset を計算
    // 0%（未開始）: offset = circumference（リング非表示）
    // 100%（完了）: offset = 0（リング全周表示）
    const offset = CIRCLE_CIRCUMFERENCE * (1 - progress);
    el.progressRing.style.strokeDashoffset = offset;
}

/**
 * フェーズラベルを更新する。
 * @param {string} label - 表示テキスト
 */
export function renderPhaseLabel(label) {
    if (el.phaseLabel) el.phaseLabel.textContent = label;
}

/**
 * 今日の進捗表示を更新する。
 * @param {number} completedCount - 完了セッション数
 * @param {string} focusTimeLabel - "X時間Y分" 形式
 */
export function renderStats(completedCount, focusTimeLabel) {
    if (el.completedCount) el.completedCount.textContent = completedCount;
    if (el.focusMinutes) el.focusMinutes.textContent = focusTimeLabel;
}

/**
 * ボタンの表示とラベルを状態に応じて更新する。
 *
 * @param {object} displayData - computeDisplayData の戻り値
 */
export function renderButtonStates(displayData) {
    if (!el.startBtn || !el.resetBtn) return;

    if (displayData.isRunning) {
        el.startBtn.textContent = '一時停止';
        el.startBtn.disabled = false;
        el.resetBtn.disabled = false;
    } else if (displayData.isPaused) {
        el.startBtn.textContent = '再開';
        el.startBtn.disabled = false;
        el.resetBtn.disabled = false;
    } else if (displayData.isCompleted) {
        el.startBtn.textContent = '次へ';
        el.startBtn.disabled = false;
        el.resetBtn.disabled = false;
    } else {
        // idle
        el.startBtn.textContent = '開始';
        el.startBtn.disabled = false;
        el.resetBtn.disabled = false;
    }
}

/**
 * 全 UI を一括更新する（単方向レンダリング）。
 * Application層の computeDisplayData の戻り値を受け取る。
 *
 * @param {object} displayData
 */
export function render(displayData) {
    renderTimer(displayData.timerText);
    renderCircleProgress(displayData.progress);
    renderPhaseLabel(displayData.phaseLabel);
    renderButtonStates(displayData);
    renderStats(displayData.completedCount, displayData.focusTimeLabel);
}
