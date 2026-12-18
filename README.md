# Handoff Diff

Find the sections you need to reread when a Markdown handoff changes. Compare two files offline, check which tasks remain open, and share a report that omits document bodies.

[中文说明](#中文说明) · [Before](examples/before.md) · [After](examples/after.md) · [Contributing](CONTRIBUTING.md)

## Try it locally

1. Download and extract the repository. Open **index.html** in a modern browser. Keep **app.js** and **diff.js** beside it. No server, signup, or package install is required.
2. Click **Try example**. Two sections changed, a follow-up appeared, and a temporary note disappeared. Look at the task totals too. One task was completed, yet the open count went up.
3. Clear the example. Paste the previous version on the left and the new one on the right, or select two local files. The browser needs two nonempty inputs.
4. Select **Hide headings in report** if the titles contain names or other private information. Review the results before copying or saving.

For example, a release lead can compare yesterday’s checklist with today’s version. In this report the original verification section starts on line 5, and the two new open tasks are under the heading on line 8 of file B.

```text
Handoff Diff | 4 changed sections
Open tasks: 1 -> 2 | Completed: 1 -> 2
[edited] §B3 | A:3 -> B:3 | open 0 -> 0
[edited] §B5 | A:5 -> B:5 | open 1 -> 0
[added] §B8 | A:- -> B:8 | open 0 -> 2
[removed] §A8 | A:8 -> B:- | open 0 -> 0
```

## Command line

Use Node.js 22 or newer. Run from the repository root.

```sh
node cli.js examples/before.md examples/after.md
node cli.js --redact examples/before.md examples/after.md
node cli.js --json --redact examples/before.md examples/after.md
node --test test.js
```

| Option | Behavior |
| --- | --- |
| `--redact` | Omit heading paths. Text reports use B line numbers for present sections and A line numbers for removed ones. |
| `--json` | Emit totals, warnings, and changed sections. Each section has a kind, a move flag and before/after line and task counts where present. |
| `--check` | Exit 1 on changes or parser warnings, useful in a review script. Default success is 0. Invalid input or arguments exit 2. |
| `--` | Treat following arguments as file names even if they start with a dash. |

## Reading the result

- Only ATX headings (`#` to `######`) form sections. Content before the first heading is a separate preamble. A section counts its own body up to the next heading. An edit to a child alone leaves its parent unchanged.
- Heading level, parent path, title and occurrence determine identity. Renaming or reparenting appears as removal plus addition. Repeated sibling titles match in order and trigger a warning. Compare the original files in ambiguous cases.
- The longest sequence of shared sections still in order anchors the move detection. More than one equally short explanation for a reorder can exist.
- Checkbox list items count as open or done. Counts do not prove which individual task changed state. Backtick and tilde fences suppress heading and checkbox recognition inside code. An unclosed fence triggers a warning.
- UTF-8 BOM, line-ending differences and blank lines at the end of each section are ignored. This lightweight parser does not interpret Setext headings, HTML blocks, front matter or nested Markdown containers. Text resembling Markdown in these constructs may affect results.
- Inputs are UTF-8 text up to 2 MiB each. The CLI accepts regular files and rejects symbolic links. Split documents with over 10,000 headings or over 4,194,304 cumulative UTF-16 units in expanded heading paths. The browser previews 400 changes and exports all rows.

## Privacy

The tool makes no network requests to compare documents and does not write inputs to browser storage. Default reports **include headings**, which may themselves contain private text. Even with redaction, line numbers, task counts and change patterns remain. Browser extensions, clipboard sync, screenshots and saved reports are outside the tool's control. Use fictional data when reporting bugs.

## 中文说明

解压后保留同一目录中的三个网页文件，双击 `index.html`。点击右上角的「简体中文」可切换界面。点「试用示例」后，检查两处修改、一处新增、一处删除。验收部分完成了一个任务，后续又加了两个，所以总待办从 1 变为 2。

左侧放旧版，右侧放新版。报告的 A 和 B 分别对应两版的起始行号。勾选「报告也隐藏章节标题」后，§B5 表示新版第 5 行开始的章节。正文不写入报告，标题默认保留。复制或发送前请核对行号和数量是否也需要保密。

工具按 `#` 式标题及其父标题匹配。改名或换父级会显示为删除和新增，同级重名按出现顺序配对。只统计复选框数量，无法判断每个任务的身份。每份 UTF-8 文本上限 2 MiB。遇到重复标题、未闭合代码块或异常数量，请回看原文。页面预览前 400 项，保存可查看完整报告。

命令行示例见上方。反馈问题请附虚构的最小示例，避免上传真实交接文档。
