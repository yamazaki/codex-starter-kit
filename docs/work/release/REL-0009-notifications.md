# REL-0009 0.81.3-codex.2

- Classification: RELEASE
- Status: in_progress
- Upstream: 0.81.3 b3ac1bc1e1ec2f5c579cfe26c90681a8266b06b4

MNT-0023の自動更新通知だけを配布する。2026-12-12に本人が自己レビューで問題がない場合のprivate commit・push、public独立履歴へのcommit・push、タグ・正式Releaseを承認。実環境への手動適用は対象外。既存の取得・適用条件は維持する。旧版の検証証拠を保持し、隔離更新・通知・復元、3 OS CI、公開前監査と読戻しを実施。公開後の修正は次revisionとする。

## 受入範囲

0.81.3の台帳とupstream基準は据え置く。変更する実行ファイルはscripts/auto-update.mjsの1件。旧ランナーと旧試験を0.81.3-codex.1のbaselineに固定し、残りのruntime、配布物、過去証拠は一致を要求する。新しい証拠は[通知の検証記録](../../testing/notification-release-evidence.json)で管理。確認範囲は隔離環境での実コマンドと出力。新しいDesktop表示やURLのクリック可否は未確認。前版が自身を更新する際は従来の通知を出す。

公開後の結果は管理側に追記する。公開タグは作成前のpublication情報を保持する。
