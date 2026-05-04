"""
Repository 層: Settings を管理

ファイル・DB・キャッシュなど、データソースの詳細を隠蔽する。
"""
from pomodoro.models.dto import SettingsDTO
from pomodoro.db import get_connection


DEFAULT_SETTINGS = {
    'focus_minutes': 25,
    'short_break_minutes': 5,
    'long_break_minutes': 15,
    'cycles_before_long_break': 4,
}


def _ensure_default_settings():
    with get_connection() as conn:
        row = conn.execute('SELECT id FROM settings WHERE id = 1').fetchone()
        if row is None:
            conn.execute(
                '''
                INSERT INTO settings (
                    id,
                    focus_minutes,
                    short_break_minutes,
                    long_break_minutes,
                    cycles_before_long_break
                ) VALUES (?, ?, ?, ?, ?)
                ''',
                (
                    1,
                    DEFAULT_SETTINGS['focus_minutes'],
                    DEFAULT_SETTINGS['short_break_minutes'],
                    DEFAULT_SETTINGS['long_break_minutes'],
                    DEFAULT_SETTINGS['cycles_before_long_break'],
                ),
            )
            conn.commit()


def reset():
    """テスト用: 設定を初期状態へ戻す。"""
    with get_connection() as conn:
        conn.execute('DELETE FROM settings')
        conn.commit()

def get_settings() -> SettingsDTO:
    """
    設定を取得する。

    @return SettingsDTO
    """
    _ensure_default_settings()

    with get_connection() as conn:
        row = conn.execute(
            '''
            SELECT
                focus_minutes,
                short_break_minutes,
                long_break_minutes,
                cycles_before_long_break
            FROM settings
            WHERE id = 1
            '''
        ).fetchone()

    if row is None:
        row = DEFAULT_SETTINGS

    return SettingsDTO(
        focus_minutes=row['focus_minutes'],
        short_break_minutes=row['short_break_minutes'],
        long_break_minutes=row['long_break_minutes'],
        cycles_before_long_break=row['cycles_before_long_break'],
    )


def save_settings(dto: SettingsDTO) -> bool:
    """
    設定を保存する。

    @param dto SettingsDTO
    @return True（成功）
    """
    _ensure_default_settings()

    with get_connection() as conn:
        conn.execute(
            '''
            UPDATE settings
            SET
                focus_minutes = ?,
                short_break_minutes = ?,
                long_break_minutes = ?,
                cycles_before_long_break = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = 1
            ''',
            (
                dto.focus_minutes,
                dto.short_break_minutes,
                dto.long_break_minutes,
                dto.cycles_before_long_break,
            ),
        )
        conn.commit()

    return True
