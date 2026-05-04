"""
Pomodoro Timer Web Application
Flask アプリケーションのエントリーポイント
"""
import os
from flask import Flask, render_template
from pomodoro.routes import api_bp
from pomodoro.db import init_db

# Flask アプリケーション初期化
app = Flask(
    __name__,
    template_folder=os.path.join(os.path.dirname(__file__), 'templates'),
    static_folder=os.path.join(os.path.dirname(__file__), 'static'),
    static_url_path='/static'
)

# 開発環境設定
app.config['ENV'] = 'development'
app.config['DEBUG'] = True
app.config['TEMPLATES_AUTO_RELOAD'] = True

# API Blueprint を登録
app.register_blueprint(api_bp)

# DB 初期化
init_db()


@app.route('/')
def index():
    """メインページ"""
    return render_template('index.html')


@app.route('/health')
def health():
    """ヘルスチェック"""
    return {'status': 'ok'}, 200


if __name__ == '__main__':
    # ポート 5000 で起動（ホットリロード有効）
    app.run(
        host='0.0.0.0',
        port=5000,
        debug=True,
        use_reloader=True
    )
