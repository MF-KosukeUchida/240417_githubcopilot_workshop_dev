# Pomodoro Timer アプリケーション 開発環境セットアップガイド

## ディレクトリ構成

```
1.pomodoro/
├── app.py                          # Flaskアプリケーションエントリーポイント
├── templates/
│   └── index.html                  # UI HTML
├── static/
│   ├── css/
│   │   └── style.css              # UI スタイル
│   └── js/
│       ├── app.js                  # フロント初期化
│       ├── application.js          # ユースケース層
│       ├── presentation.js         # UI更新層
│       ├── domain/
│       │   ├── clock.js           # Clock インターフェース
│       │   ├── timerEngine.js     # タイマー計算
│       │   ├── timerStateMachine.js # 状態遷移
│       │   └── __tests__/         # Frontendテスト
│       └── infrastructure/
│           ├── sessionRepository.js
│           └── settingsRepository.js
├── pomodoro/                        # Backendパッケージ
│   ├── __init__.py
│   ├── routes.py                   # Flaskルート
│   ├── services/
│   │   ├── session_service.py
│   │   └── settings_service.py
│   ├── repositories/
│   │   ├── session_repository.py
│   │   └── settings_repository.py
│   └── models/
│       └── dto.py                 # DTO・バリデーション
├── db/
│   └── schema.sql                 # SQLiteスキーマ
├── instance/                       # ランタイムディレクトリ
│   └── pomodoro.db               # SQLiteデータベース（実行時生成）
├── tests/
│   ├── python/
│   │   ├── test_routes.py
│   │   ├── test_services.py
│   │   └── test_repositories.py
│   └── js/
│       ├── timerEngine.test.js
│       └── timerStateMachine.test.js
├── package.json                   # Node.js依存関係
├── setup.py                       # Python パッケージ設定
└── pytest.ini                     # pytest設定
```

## セットアップ手順

### 前提条件

- Python 3.8 以上
- Node.js 16 以上
- npm 8 以上

### 1. Python 環境構築

```bash
cd 1.pomodoro

# 仮想環境作成
python -m venv venv

# 仮想環境有効化
# Linux/macOS:
source venv/bin/activate
# Windows:
venv\Scripts\activate

# 依存パッケージインストール
pip install -e .
pip install -e ".[dev]"  # 開発依存含む
```

### 2. Node.js 環境構築

```bash
cd 1.pomodoro

# 依存パッケージインストール
npm install
```

### 3. Flask 開発サーバー起動

```bash
cd 1.pomodoro

# Flaskアプリ起動
python app.py

# ブラウザで http://localhost:5000 を開く
```

### 4. テスト実行

#### Pythonテスト
```bash
cd 1.pomodoro

# 全テスト実行
pytest

# 特定テストを実行
pytest tests/python/test_routes.py

# カバレッジ取得
pytest --cov=pomodoro tests/python/
```

#### JavaScriptテスト
```bash
cd 1.pomodoro

# 全テスト実行
npm test

# ウォッチモード
npm run test:watch

# カバレッジ取得
npm run test:coverage
```

## 開発ワークフロー

### Phase ごとの実装

- **Phase 1**: Flask + HTML/CSS（基盤整備）
- **Phase 2**: ドメインロジック（状態機械、タイマー計算）
- **Phase 3**: フロントエンド層統合（UI 動作）
- **Phase 4**: Flask API 実装（ルート・サービス・リポジトリ）
- **Phase 5**: SQLite 統合（永続化）
- **Phase 6**: テスト充実・E2E（品質確認）

詳細は [plan.md](../plan.md) を参照してください。

## 推奨 IDE/エディタ設定

### VSCode 拡張
- Python
- Pylance
- ESLint
- Vitest (任意)

### .vscode/settings.json (例)
```json
{
  "python.linting.enabled": true,
  "python.linting.pylintEnabled": true,
  "editor.formatOnSave": true,
  "[python]": {
    "editor.defaultFormatter": "ms-python.python"
  }
}
```

## トラブルシューティング

### Flask が起動しない
```bash
# ポート 5000 が使用中の場合
export FLASK_ENV=development FLASK_DEBUG=1 FLASK_PORT=5001
python app.py
```

### npm install が失敗する
```bash
rm -rf node_modules package-lock.json
npm install
```

### pytest が見つからない
```bash
# 開発依存をインストールしたか確認
pip install -e ".[dev]"
```

## 参考ドキュメント

- [アーキテクチャ](../architecture.md)
- [実装機能一覧](../features.md)
- [段階的実装計画](../plan.md)
