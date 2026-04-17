"""
Repository 層のテスト（SQLite 版）
"""
import os
import tempfile
from datetime import datetime

import pytest

from pomodoro import db as pomodoro_db
from pomodoro.models.dto import SettingsDTO, SessionDTO
from pomodoro.repositories import settings_repository, session_repository


@pytest.fixture(autouse=True)
def isolated_db():
    """テストごとに独立した SQLite DB を準備する。"""
    fd, db_path = tempfile.mkstemp(suffix='.db')
    os.close(fd)

    pomodoro_db.set_database_path(db_path)
    pomodoro_db.init_db()

    yield

    pomodoro_db.reset_database_path()
    os.remove(db_path)


def test_settings_repository_default_and_save():
    """設定の初期値取得と保存を検証する。"""
    default_settings = settings_repository.get_settings()
    assert default_settings.focus_minutes == 25
    assert default_settings.short_break_minutes == 5

    settings_repository.save_settings(
        SettingsDTO(
            focus_minutes=35,
            short_break_minutes=7,
            long_break_minutes=20,
            cycles_before_long_break=3,
        )
    )

    updated = settings_repository.get_settings()
    assert updated.focus_minutes == 35
    assert updated.short_break_minutes == 7
    assert updated.long_break_minutes == 20
    assert updated.cycles_before_long_break == 3


def test_session_repository_save_and_get_today():
    """当日セッションの保存・取得を検証する。"""
    now_ms = int(datetime.now().timestamp() * 1000)

    session_id = session_repository.save_session(
        SessionDTO(
            phase_type='focus',
            started_at=now_ms - 25 * 60 * 1000,
            ended_at=now_ms,
            duration_seconds=25 * 60,
            completed=True,
        )
    )

    sessions = session_repository.get_sessions_today()
    assert len(sessions) == 1
    assert sessions[0].session_id == session_id
    assert sessions[0].phase_type == 'focus'
    assert sessions[0].completed is True


def test_session_repository_today_filter_boundary():
    """日付境界: 明日のセッションは当日集計に含まれない。"""
    now = datetime.now()
    tomorrow_start = datetime.fromtimestamp(
        datetime(now.year, now.month, now.day).timestamp() + 86400
    )

    tomorrow_ms = int(tomorrow_start.timestamp() * 1000)

    session_repository.save_session(
        SessionDTO(
            phase_type='focus',
            started_at=tomorrow_ms,
            ended_at=tomorrow_ms + 25 * 60 * 1000,
            duration_seconds=25 * 60,
            completed=True,
        )
    )

    sessions_today = session_repository.get_sessions_today()
    assert len(sessions_today) == 0
