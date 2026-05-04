"""
Routes 層のテスト
"""
import pytest
import tempfile
import os
from app import app
from pomodoro.repositories import session_repository
from pomodoro.repositories import settings_repository
from pomodoro import db as pomodoro_db



@pytest.fixture
def client():
    """Flask テストクライアント"""
    app.config['TESTING'] = True

    # テストごとに独立した SQLite DB を使う
    fd, db_path = tempfile.mkstemp(suffix='.db')
    os.close(fd)
    pomodoro_db.set_database_path(db_path)
    pomodoro_db.init_db()

    # テスト前にリセット
    settings_repository.reset()
    session_repository.clear_sessions()

    with app.test_client() as c:
        yield c

    # テスト後にクリア
    settings_repository.reset()
    session_repository.clear_sessions()
    pomodoro_db.reset_database_path()
    os.remove(db_path)


# ============================================================
# GET /api/settings
# ============================================================

def test_get_settings_success(client):
    """GET /api/settings 正常系"""
    response = client.get('/api/settings')
    assert response.status_code == 200
    data = response.get_json()
    assert 'focus_minutes' in data
    assert 'short_break_minutes' in data
    assert data['focus_minutes'] == 25


# ============================================================
# POST /api/settings
# ============================================================

def test_post_settings_success(client):
    """POST /api/settings 正常系"""
    response = client.post(
        '/api/settings',
        json={'focus_minutes': 30}
    )
    assert response.status_code == 200
    data = response.get_json()
    assert data['focus_minutes'] == 30


def test_post_settings_validation_error(client):
    """POST /api/settings バリデーションエラー"""
    response = client.post(
        '/api/settings',
        json={'focus_minutes': -1}  # 負値は不正
    )
    assert response.status_code == 400
    data = response.get_json()
    assert data['code'] == 'VALIDATION_ERROR'


def test_post_settings_invalid_type(client):
    """POST /api/settings 型不正"""
    response = client.post(
        '/api/settings',
        json={'focus_minutes': '30'}
    )
    assert response.status_code == 400
    data = response.get_json()
    assert data['code'] == 'VALIDATION_ERROR'


def test_post_settings_no_json(client):
    """POST /api/settings JSON なし"""
    response = client.post(
        '/api/settings',
        data='',
        content_type='application/json'
    )
    assert response.status_code == 400
    data = response.get_json()
    assert data['code'] == 'INVALID_REQUEST'


# ============================================================
# POST /api/sessions
# ============================================================

def test_post_session_success(client):
    """POST /api/sessions 正常系"""
    response = client.post(
        '/api/sessions',
        json={
            'phase_type': 'focus',
            'started_at': 1000000,
            'ended_at': 1000000 + 25 * 60 * 1000,
            'duration_seconds': 25 * 60,
            'completed': True,
        }
    )
    assert response.status_code == 201
    data = response.get_json()
    assert 'session_id' in data


def test_post_session_invalid_phase(client):
    """POST /api/sessions 不正なフェーズ"""
    response = client.post(
        '/api/sessions',
        json={
            'phase_type': 'invalid_phase',
            'started_at': 1000000,
            'ended_at': 1000000 + 100,
            'duration_seconds': 100,
        }
    )
    assert response.status_code == 400


def test_post_session_missing_field(client):
    """POST /api/sessions 必須フィールド欠落"""
    response = client.post(
        '/api/sessions',
        json={'phase_type': 'focus'}  # started_at などが欠落
    )
    assert response.status_code == 400


def test_post_session_no_json(client):
    """POST /api/sessions JSON なし"""
    response = client.post(
        '/api/sessions',
        data='',
        content_type='application/json'
    )
    assert response.status_code == 400
    data = response.get_json()
    assert data['code'] == 'INVALID_REQUEST'


def test_post_session_invalid_started_at_type(client):
    """POST /api/sessions started_at が型不正"""
    response = client.post(
        '/api/sessions',
        json={
            'phase_type': 'focus',
            'started_at': '1000000',
            'ended_at': 1000100,
            'duration_seconds': 100,
            'completed': True,
        }
    )
    assert response.status_code == 400
    data = response.get_json()
    assert data['code'] == 'VALIDATION_ERROR'


# ============================================================
# GET /api/stats/today
# ============================================================

def test_get_stats_today_empty(client):
    """GET /api/stats/today 当日セッションなし"""
    response = client.get('/api/stats/today')
    assert response.status_code == 200
    data = response.get_json()
    assert data['completed_count'] == 0
    assert data['focus_minutes'] == 0


def test_get_stats_today_with_sessions(client):
    """GET /api/stats/today セッションあり"""
    # 2つのセッションを記録
    now_ms = int(__import__('time').time() * 1000)

    client.post(
        '/api/sessions',
        json={
            'phase_type': 'focus',
            'started_at': now_ms - 25 * 60 * 1000,
            'ended_at': now_ms,
            'duration_seconds': 25 * 60,
            'completed': True,
        }
    )

    client.post(
        '/api/sessions',
        json={
            'phase_type': 'focus',
            'started_at': now_ms,
            'ended_at': now_ms + 25 * 60 * 1000,
            'duration_seconds': 25 * 60,
            'completed': True,
        }
    )

    response = client.get('/api/stats/today')
    assert response.status_code == 200
    data = response.get_json()
    assert data['completed_count'] == 2
    assert data['focus_minutes'] == 50
