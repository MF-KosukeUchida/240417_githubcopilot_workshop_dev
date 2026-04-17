"""
Routes 層: Flask API ルート定義

HTTP 入出力・ステータスコード・レスポンス形式を処理する。
"""
from flask import Blueprint, jsonify, request
from pomodoro.services import settings_service, session_service

# Blueprint 作成
api_bp = Blueprint('api', __name__, url_prefix='/api')


# ============================================================
# レスポンスヘルパー
# ============================================================

def error_response(code: str, message: str, status_code: int = 400, details=None):
    """エラーレスポンスを生成"""
    resp = {
        'code': code,
        'message': message,
    }
    if details:
        resp['details'] = details
    return jsonify(resp), status_code


def success_response(data=None, status_code: int = 200):
    """成功レスポンスを生成"""
    if data is None:
        data = {}
    return jsonify(data), status_code


# ============================================================
# Settings API
# ============================================================

@api_bp.route('/settings', methods=['GET'])
def get_settings():
    """GET /api/settings"""
    try:
        settings = settings_service.fetch_settings()
        return success_response(settings)
    except Exception as e:
        return error_response(
            'INTERNAL_ERROR',
            '設定取得に失敗しました',
            500,
            str(e)
        )


@api_bp.route('/settings', methods=['POST'])
def update_settings():
    """POST /api/settings"""
    try:
        data = request.get_json(silent=True)
        if data is None:
            return error_response(
                'INVALID_REQUEST',
                'JSON ボディが必要です',
                400
            )

        success, result = settings_service.update_settings(data)
        if not success:
            return error_response(
                'VALIDATION_ERROR',
                result,
                400
            )

        return success_response(result, 200)

    except Exception as e:
        return error_response(
            'INTERNAL_ERROR',
            '設定更新に失敗しました',
            500,
            str(e)
        )


# ============================================================
# Sessions API
# ============================================================

@api_bp.route('/sessions', methods=['POST'])
def record_session():
    """POST /api/sessions"""
    try:
        data = request.get_json(silent=True)
        if data is None:
            return error_response(
                'INVALID_REQUEST',
                'JSON ボディが必要です',
                400
            )

        success, result = session_service.record_session(data)
        if not success:
            return error_response(
                'VALIDATION_ERROR',
                result,
                400
            )

        return success_response(result, 201)

    except Exception as e:
        return error_response(
            'INTERNAL_ERROR',
            'セッション記録に失敗しました',
            500,
            str(e)
        )


# ============================================================
# Stats API
# ============================================================

@api_bp.route('/stats/today', methods=['GET'])
def get_today_stats():
    """GET /api/stats/today"""
    try:
        stats = session_service.get_today_stats()
        return success_response(stats)
    except Exception as e:
        return error_response(
            'INTERNAL_ERROR',
            '統計取得に失敗しました',
            500,
            str(e)
        )
