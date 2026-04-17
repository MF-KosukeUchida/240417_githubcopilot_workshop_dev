"""
Service 層: Session ロジック

ビジネスロジックを集約。Repository へのアクセスを制御。
"""
from pomodoro.models.dto import SessionDTO, validate_session
from pomodoro.repositories import session_repository


def record_session(data: dict) -> tuple[bool, dict | str]:
    """
    セッション記録を保存する。

    @param data セッションデータ
    @return (success, result_or_error)
    """
    # バリデーション
    is_valid, error = validate_session(data)
    if not is_valid:
        return False, error

    # DTO 作成・保存
    dto = SessionDTO.from_dict(data)
    session_id = session_repository.save_session(dto)

    return True, {'session_id': session_id}


def get_today_stats() -> dict:
    """
    当日の統計を取得する。

    @return { 'completed_count', 'focus_minutes' }
    """
    sessions = session_repository.get_sessions_today()

    # 作業セッションのみをカウント・合計
    completed_count = sum(1 for s in sessions if s.phase_type == 'focus' and s.completed)
    total_focus_seconds = sum(
        s.duration_seconds for s in sessions
        if s.phase_type == 'focus' and s.completed
    )
    focus_minutes = round(total_focus_seconds / 60)

    return {
        'completed_count': completed_count,
        'focus_minutes': focus_minutes,
    }
