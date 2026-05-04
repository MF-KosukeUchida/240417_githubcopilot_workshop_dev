/**
 * Session Repository（実装版）
 *
 * API 経由でセッションを保存する。
 */

/**
 * セッションを保存する。
 * POST /api/sessions を呼び出す。
 *
 * @param {object} session
 * @param {string} session.phaseType - 'focus' | 'short_break' | 'long_break'
 * @param {number} session.startedAt - ミリ秒
 * @param {number} session.endedAt - ミリ秒
 * @param {number} session.durationSeconds
 * @param {boolean} session.completed
 * @returns {Promise<{sessionId: string}>}
 */
export async function saveSession(session) {
    try {
        const response = await fetch('/api/sessions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                phase_type: session.phaseType,
                started_at: session.startedAt,
                ended_at: session.endedAt,
                duration_seconds: session.durationSeconds,
                completed: session.completed,
            }),
        });

        if (!response.ok) {
            console.error('[SessionRepository] saveSession failed:', response.status);
            return { sessionId: `stub-${Date.now()}` };
        }

        const data = await response.json();
        console.debug('[SessionRepository] saveSession success:', data);
        return { sessionId: data.session_id };

    } catch (err) {
        console.error('[SessionRepository] saveSession exception:', err);
        return { sessionId: `error-${Date.now()}` };
    }
}
