# PORT-0014 計画・検証手順の整合

- Classification: PORT
- Status: complete
- Scope: SYNC-0006で承認されたA・B。v0.81.3 b3ac1bc。C、認証、端末、依存更新、利用者環境は対象外。

実装前にscanのfingerprint 533fe7e1d890b9356f423f7ccc52b50941479eab47778970df519222c768c78e とplanを照合。本人の条件付き承認に従い自己レビューし、配布指示の契約検査と隔離Git試験で確認する。復旧は前版配布物に戻す。公開操作はREL-0008で管理。

## 結果

配布指示5件を更新。委任に権限がない場合も同順で計画し、eval参照はCodexのワークフローへ接続。公式の[Skill形式](https://developers.openai.com/codex/skills/)と[サブエージェント](https://developers.openai.com/codex/subagents/)を参照。動作検査の対象はGit差分、更新・再実行・復元、指示の契約。旧版の配布物と証拠を分離し、新しい実モデル試験は行っていない。全34ファイルの採否は[台帳](../../../upstream/ledger/0.81.3.md)に記録。
