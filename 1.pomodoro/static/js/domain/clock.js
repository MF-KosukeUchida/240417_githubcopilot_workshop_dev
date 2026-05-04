/**
 * Clock インターフェース
 *
 * テスト容易性のため、時刻取得を抽象化する。
 * 本番コードは SystemClock を使い、テストコードは FakeClock を使う。
 */

/**
 * 本番用 Clock
 * Date.now() を返す。
 */
export class SystemClock {
    /**
     * 現在時刻をミリ秒で返す。
     * @returns {number}
     */
    now() {
        return Date.now();
    }
}

/**
 * テスト用 Clock
 * 固定時刻や任意に進めた時刻を返す。
 */
export class FakeClock {
    /**
     * @param {number} initialTime - 初期時刻（ミリ秒）。省略時は 0。
     */
    constructor(initialTime = 0) {
        this._time = initialTime;
    }

    /**
     * 現在時刻をミリ秒で返す。
     * @returns {number}
     */
    now() {
        return this._time;
    }

    /**
     * 時刻を指定ミリ秒だけ進める。
     * @param {number} ms - 進めるミリ秒数
     */
    advance(ms) {
        this._time += ms;
    }

    /**
     * 時刻を指定値に固定する。
     * @param {number} time - 設定する時刻（ミリ秒）
     */
    set(time) {
        this._time = time;
    }
}
