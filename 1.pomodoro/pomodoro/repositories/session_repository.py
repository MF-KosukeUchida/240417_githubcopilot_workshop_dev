"""
Repository 層: Session を管理

ファイル・DB・キャッシュなど、データソースの詳細を隠蔽する。
"""
from datetime import datetime
from pomodoro.models.dto import SessionDTO
from pomodoro.db import get_connection


def save_session(dto: SessionDTO) -> str:
    """
    セッションを保存する。

    @param dto SessionDTO
    @return session_id
    """
    with get_connection() as conn:
        cursor = conn.execute(
            '''
            INSERT INTO sessions (
                phase_type,
                started_at,
                ended_at,
                duration_seconds,
                completed
            ) VALUES (?, ?, ?, ?, ?)
            ''',
            (
                dto.phase_type,
                dto.started_at,
                dto.ended_at,
                dto.duration_seconds,
                1 if dto.completed else 0,
            ),
        )
        conn.commit()

        session_id = str(cursor.lastrowid)
        dto.session_id = session_id
        return session_id


def get_sessions_today() -> list[SessionDTO]:
    """
    当日のセッション一覧を取得する。

    @return List[SessionDTO]
    """
    now = datetime.now()
    today_start = datetime(now.year, now.month, now.day)
    tomorrow_start = datetime.fromtimestamp(today_start.timestamp() + 86400)

    today_start_ms = int(today_start.timestamp() * 1000)
    tomorrow_start_ms = int(tomorrow_start.timestamp() * 1000)

    with get_connection() as conn:
        rows = conn.execute(
            '''
            SELECT
                id,
                phase_type,
                started_at,
                ended_at,
                duration_seconds,
                completed
            FROM sessions
            WHERE started_at >= ? AND started_at < ?
            ORDER BY started_at ASC
            ''',
            (today_start_ms, tomorrow_start_ms),
        ).fetchall()

    sessions = []
    for row in rows:
        sessions.append(
            SessionDTO(
                session_id=str(row['id']),
                phase_type=row['phase_type'],
                started_at=row['started_at'],
                ended_at=row['ended_at'],
                duration_seconds=row['duration_seconds'],
                completed=bool(row['completed']),
            )
        )

    return sessions


def clear_sessions():
    """テスト用: 全セッションをクリア"""
    with get_connection() as conn:
        conn.execute('DELETE FROM sessions')
        conn.commit()
