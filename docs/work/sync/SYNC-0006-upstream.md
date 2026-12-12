# SYNC-0006: 0.79.2以降のリリース評価

- Classification: `SYNC`
- Status: `complete`

## 目的

本家の修正がCodex版にも必要かを調べる。

## Scope

公式リリースとfetch付きscan、実装比較、移植計画。

## Non-goals

実装、受入基準・ledger・version更新、利用者環境の変更。

## Approval boundaries

調査と計画のみ。PORTは計画レビュー後の別案件。commit、push、tag、公開、installは各別承認。

## Verification

plan検証、npm test、npm run verify、git diff --check。

## Rollback

本件の記録と生成planだけを取り下げる。既存差分は保持する。

## Evidence / Decisions

2026-12-12に[公式Releases](https://github.com/cloudnative-co/claude-code-starter-kit/releases)と公開タグ、CHANGELOG、[全差分](https://github.com/cloudnative-co/claude-code-starter-kit/compare/v0.79.2...v0.81.3)を照合。Codex 0.79.2-codex.1の受入点 475212e627d490c57e593693c049a98cabe76b59 から v0.81.3 = source/main b3ac1bc1e1ec2f5c579cfe26c90681a8266b06b4 まで、正式9版、10 commits、34 paths（+1672 / -174）。未リリース差分なし。以下はレビュー案。

| 本家 | 判断 | 根拠 |
| --- | --- | --- |
| #181、0.79.3 | 除外 | setup-node更新は非同梱の抽出SkillのCI用。ShellCheck警告48件にはpipefail下でgrepが早期終了する誤判定もあるが、scriptsとdistributionに同じパイプ処理なし。tmux通知、前提確認、削除処理、MDMと各shellテストも対象外。 |
| 0.79.4 | 除外 | web-content-extractionのundici直接8.14.0・間接7.30.3への更新。Codexはweb-source-review等で代替し、該当lockfile、更新Hook、MDM bundleの固定ハッシュ、抽出用テストを配布しない。将来同梱する際は再評価。Node本体の安全性は評価範囲外。 |
| 0.79.5 | 除外 | ClaudeからCodexを設定する際のResponsesモデル依存解消とキー再入力。該当する認証処理・テストを持たず、新たにキーを扱わない。 |
| 0.80.0 | A・Bを推奨、Cは別判断 | 検証報告、計画、依頼テンプレート、失敗記録。workflow文書テストはCodex向けに再設計。 |
| 0.80.1 | 除外 | claude plugin listの節解析と端末なしでのplugin確認。Node製installerにこの処理なし。provenance、adoption、setupテストも除外。 |
| 0.81.0 | Bに統合 | plannerだけ変更すると入口の出力指示が旧順序を指定する。両方を揃える。 |
| 0.81.1、0.81.3 | 除外 | 端末なしのエラー抑止と改行。deploy、merge、update、prerequisites、setupの/dev/tty質問13箇所とplugin側の調整、対話テストはCodexに対応経路なし。既定回答で進む動作も導入しない。 |
| 0.81.2 | Aに統合 | 検証報告の説明を実際のCodex入口に合わせる。両言語READMEとCHANGELOGの内容は採否に応じて反映。 |

初期分類はADAPT 28、DROP 5、REVIEW 1、KEEP/BLOCKED 0。DROPは抽出用CI、lib/codex-setup.sh、docs/mdm/README.md、mdmのdetect/installの5件で理由を維持。未知の [docs/decisions/2026-12-ambition-bottleneck.md](https://github.com/cloudnative-co/claude-code-starter-kit/blob/v0.81.3/docs/decisions/2026-12-ambition-bottleneck.md) は判断資料として参照し、配布から除外する案。REVIEWのままPORTへ渡さない。記事に由来するrevert率集計、ambition演習、CI規約の追加も行わない。

## Result

### A 優先して検証の判定を統一

distribution/files/common/skills/ 以下の verification-loop/SKILL.md を正本にし、starter-kit-workflows/references/commands/verify.md と利用者文書を整合させる。現状は入口がPASS/FAIL、Skillが全モードでPR可否を出す。git diff と HEAD~1 の例では未追跡やstage済みの内容を十分確認できない。

- quickはbuild・型、pre-commitはさらにlint・tests・security、full（既定）とpre-prはdiffを含む6項目。FAIL優先、対象内の未実施は理由付きNOT RUNで総合INCOMPLETE、機構なしは理由付きN/A、対象外はSKIPPED (mode)。残り全件合格ならPASS。
- SecurityとDiffの対象はgit diff HEADと未追跡（git ls-files --others --exclude-standard）。pre-commitはcached差分も見て、作業ツリーとの相違で検証できない項目はNOT RUN。pre-prのみPASS、baseとの差分レビュー、clean、対象SHA明記が全て揃えばREADY。
- 実行コマンドと主要結果、読んだ行と所見、未確認理由、残リスクを機密を伏せて報告。一覧だけで合格にしない。UI証跡は生成済みなら相対パス、なければ未確認。旧Skillでも最低限の報告を維持し、欠落時はINCOMPLETE。

### B 計画と依頼テンプレートを同時に変更

agents/planner.toml、上記commands/plan.mdの双方に残るProposed steps先行を解消。完了条件（コマンドか[human-check]）→対象外・制約→検証→対象ファイル→順序に意味がある手順→リスク・前提・質問。plannerを利用できない場合も同順、正式判定はevalへ案内。読み取り専用、費用、権限、復旧方針を保持。prompt-patterns/SKILL.mdに目標・制約・完了条件・確認・相談条件を追加し、移行など順序が重要な場合に段階式を使う。委任や外部操作の承認を拡張しない。

### C 失敗記録は任意の別PORTを推奨

再挑戦条件を残す価値はあるが、プロジェクト直下への永続記録が増える。初回は除外を推奨。採用するならstarter-kit-workflowsの明示依頼専用参照とlearnからの案内で実現。IMPOSSIBLE.mdのadd・review・resolve、連番、日付・目標・モデル自己申告・依頼要約・状況・失敗根拠・原因4分類・再試行条件・状態・履歴を保持。原因不明を許し、モデル差や入力改善は候補提示のみ。書込前に匿名化案を提示し確認。秘密・顧客情報・私用絶対パス禁止。既存記録の保全、拒否時無変更、自動再試行・commitなしを検証。採用しない場合はlearnの誘導も除外。

### 実施順と合格条件

1. A/B、Cの採否、除外理由をレビュー。対象やfingerprint変更時は再scanし差分を再確認。生成planはローカルの .upstream-sync/plans/ 配下で対象SHAとfingerprintを照合する。
2. 承認範囲のPORTでfidelity-contractに原要件と対象・除外理由を紐付ける。A、Bの順で文書契約テストと隔離fixtureを追加。未追跡のみ、stageと作業内容の不一致、失敗と未実施の混在、base不明・dirty・SHA欠落、Skill欠落、planner有無を検査。実際の応答確認と静的検査を分ける。利用者環境は変更しない。
3. 全判断と回帰確認後にledger・基準更新を審査。別RELEASEで0.81.3-codex.1を候補とし、既存REL-0007の本人確認、GOV-0005、MNT-0020の状態を引き継ぐ。今回の計画で受入や公開を確定しない。

## 2026-12-12 採否確定

本人がA・Bとリリース別判断を承認。Cとlearn誘導は、通常の作業記録で再開条件を扱え、長期断念案件の専用台帳の必要性が低いためDROP。設計判断書も参考資料としてのみ確認してDROP。PORT-0014とREL-0008へ移行。
