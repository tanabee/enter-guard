# Enter Guard

登録したサイトで Enter キーを無効化する Chrome 拡張。誤送信を防ぐためのシンプルなツールです。

## 挙動

- 登録サイトの **input / textarea / contenteditable** で素の Enter による送信を止める
- textarea / contenteditable では **改行は挿入される**（input は元々改行不可なので何も起きない）
- Cmd/Ctrl+Enter は通すので、ネイティブの「送信ショートカット」がある UI なら手で送信できる
- IME 変換中の Enter には介入しない

## 開発版の読み込み手順

1. Chrome で `chrome://extensions/` を開く
2. 右上の「デベロッパーモード」を ON にする
3. 「パッケージ化されていない拡張機能を読み込む」をクリック
4. このリポジトリのルートディレクトリを選択

## 使い方

- 拡張アイコンをクリック → 現在のサイトを登録 / 有効無効トグル / 削除
- アイコンの「設定画面を開く」から登録一覧の編集

## ファイル構成

```
enter-guard/
├── manifest.json
├── src/
│   ├── content.js
│   ├── background.js
│   ├── popup/
│   └── options/
├── icons/
├── SPEC.md
└── README.md
```

詳細仕様は [SPEC.md](./SPEC.md) を参照してください。
