"""
Service 層のテスト
"""
import pytest
import tempfile
import os
from pomodoro.services import settings_service, session_service
from pomodoro.repositories import session_repository, settings_repository
from pomodoro import db as pomodoro_db


@pytest.fixture(autouse=True)
def cleanup():
    """テスト前後のクリーンアップ"""
    fd, db_path = tempfile.mkstemp(suffix='.db')
    os.close(fd)
    pomodoro_db.set_database_path(db_path)
    pomodoro_db.init_db()

    settings_repository.reset()
    session_repository.clear_sessions()

    yield

    settings_repository.reset()
    session_repository.clear_sessions()
    pomodoro_db.reset_database_path()
    os.remove(db_path)


# ============================================================
# Settings Service
# ============================================================

def test_fetch_settings():
    """fetch_settings 正常系"""
    settings = settings_service.fetch_settings()
    assert settings['focus_minutes'] == 25
    assert settings['short_break_minutes'] == 5


def test_update_settings_success():
    """update_settings 正常系"""
    success, result = settings_service.update_settings({'focus_minutes': 30})
    assert success is True
    assert result['focus_minutes'] == 30
    
    # 設定が保存されたことを確認
    settings = settings_service.fetch_settings()
    assert settings['focus_minutes'] == 30


def test_update_settings_validation_error():
    """update_settings バリデーションエラー"""
    success, error = settings_service.update_settings({'focus_minutes': -1})
    assert success is False
    assert '1 以上' in error


def test_update_settings_validation_type_error():
    """update_settings 型不正"""
    success, error = settings_service.update_settings({'focus_minutes': '30'})
    assert success is False
    assert '整数' in error


def test_update_settings_partial():
    """update_settings 一部だけ更新"""
    settings_service.update_settings({'focus_minutes': 40})
    success, result = settings_service.update_settings({'short_break_minutes': 10})
    
    # focus_minutes は前の値を保持、short_break_minutes は新値
    assert result['focus_minutes'] == 40
    assert result['short_break_minutes'] == 10


# ============================================================
# Session Service
# ============================================================

def test_record_session_success():
    """record_session 正常系"""
    success, result = session_service.record_session({
        'phase_type': 'focus',
        'started_at': 1000000,
        'ended_at': 1000000 + 1500 * 1000,
        'duration_seconds': 1500,
        'completed': True,
    })
    assert success is True
    assert 'session_id' in result


def test_record_session_validation_error():
    """record_session バリデーションエラー"""
    success, error = session_service.record_session({
        'phase_type': 'invalid',
        'started_at': 1000000,
        'ended_at': 1000000 + 1000,
        'duration_seconds': 1000,
    })
    assert success is False


def test_record_session_missing_required_field():
    """record_session 必須項目欠落"""
    success, error = session_service.record_session({
        'phase_type': 'focus',
        'started_at': 1000000,
    })
    assert success is False
    assert 'ended_at' in error


def test_get_today_stats_empty():
    """get_today_stats 当日セッションなし"""
    stats = session_service.get_today_stats()
    assert stats['completed_count'] == 0
    assert stats['focus_minutes'] == 0


def test_get_today_stats_with_sessions():
    """get_today_stats セッションあり"""
    import time
    now_ms = int(time.time() * 1000)

    # 2つの作業セッションを記録
    session_service.record_session({
        'phase_type': 'focus',
        'started_at': now_ms - 25 * 60 * 1000,
        'ended_at': now_ms,
        'duration_seconds': 25 * 60,
        'completed': True,
    })

    session_service.record_session({
        'phase_type': 'focus',
        'started_at': now_ms,
        'ended_at': now_ms + 25 * 60 * 1000,
        'duration_seconds': 25 * 60,
        'completed': True,
    })

    stats = session_service.get_today_stats()
    assert stats['completed_count'] == 2
    assert stats['focus_minutes'] == 50


def test_get_today_stats_only_focus():
    """get_today_stats 作業セッションのみカウント"""
    import time
    now_ms = int(time.time() * 1000)

    # 作業セッション
    session_service.record_session({
        'phase_type': 'focus',
        'started_at': now_ms - 25 * 60 * 1000,
        'ended_at': now_ms,
        'duration_seconds': 25 * 60,
        'completed': True,
    })

    # 短休憩（カウント対象外）
    session_service.record_session({
        'phase_type': 'short_break',
        'started_at': now_ms,
        'ended_at': now_ms + 5 * 60 * 1000,
        'duration_seconds': 5 * 60,
        'completed': True,
    })

    stats = session_service.get_today_stats()
    assert stats['completed_count'] == 1  # 作業セッション1つのみ
    assert stats['focus_minutes'] == 25


def test_get_today_stats_excludes_incomplete_focus():
    """未完了の作業セッションは集計対象外"""
    import time
    now_ms = int(time.time() * 1000)

    session_service.record_session({
        'phase_type': 'focus',
        'started_at': now_ms - 10 * 60 * 1000,
        'ended_at': now_ms,
        'duration_seconds': 10 * 60,
        'completed': False,
    })

    stats = session_service.get_today_stats()
    assert stats['completed_count'] == 0
    assert stats['focus_minutes'] == 0
