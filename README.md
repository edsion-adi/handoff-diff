# Handoff Diff

**[Try the live demo](https://edsion-adi.github.io/handoff-diff/) · [AI handoff example](https://edsion-adi.github.io/handoff-diff/?example=agent&lang=en) · [Download offline](https://github.com/edsion-adi/handoff-diff/releases/latest) · [中文说明](#中文说明)**

[![Handoff Diff compares Markdown sections. In this example verification is complete, but two follow-up tasks appeared.](preview.png)](https://edsion-adi.github.io/handoff-diff/)

Which sections do you need to reread after a teammate or coding agent updates your notes? Open two versions of a Markdown file in Handoff Diff to see what changed, moved or disappeared. Select a report row to jump to its heading.

| Try a short example | Look for |
| --- | --- |
| [Release checklist](https://edsion-adi.github.io/handoff-diff/?example=release&lang=en) | One task was completed. Why did the open count **increase**? Select **Follow-up** to find both new tasks. |
| [AI handoff](https://edsion-adi.github.io/handoff-diff/?example=agent&lang=en) | The open count stayed at one. Compare **Progress** and **Next session** to see what replaced the old task. |
| [Your own files](https://edsion-adi.github.io/handoff-diff/?example=blank) | Compare two versions of a project log or handoff from Codex, Claude or Antigravity. No agent integration or account required. |

**Your documents stay in your browser.** To work without a connection, use the offline edition. Reports omit body text. Turn on **Hide headings in report** before sharing sensitive titles.

## Try it locally

1. Download **handoff-diff-v0.1.0.html** from the [release](https://github.com/edsion-adi/handoff-diff/releases/tag/v0.1.0) and open it in your browser. Alternatively, download and extract the source archive. Open **index.html** in a modern browser. Keep **app.js** and **diff.js** beside it. No server, signup, or package install is required.
2. Click **Release checklist**. Two sections changed, a follow-up appeared, and a temporary note disappeared. Look at the task totals too. One task was completed, yet the open count went up.
3. Clear the example. Paste the previous version on the left and the new one on the right, or select two local files. The browser needs two nonempty inputs.
4. Select **Hide headings in report** if the titles contain names or other private information. Review the results before copying or saving.

Using [before.md](examples/before.md) and [after.md](examples/after.md), a release lead can compare yesterday’s checklist with today’s version. In this report the original verification section starts on line 5, and the two new open tasks are under the heading on line 8 of file B.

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

## Share feedback

Did a section get paired incorrectly? [Report a small fictional example](https://github.com/edsion-adi/handoff-diff/issues/new) with the two snippets and the expected result. English and Chinese are both welcome. See [Contributing](CONTRIBUTING.md) for tests and [LICENSE](LICENSE) for the MIT terms.

If this saves you a reread, a GitHub star helps others find it.

## 中文说明

**[试用发布清单](https://edsion-adi.github.io/handoff-diff/?lang=zh) · [试用 AI 交接](https://edsion-adi.github.io/handoff-diff/?example=agent&lang=zh) · [比较自己的文档](https://edsion-adi.github.io/handoff-diff/?example=blank&lang=zh)**

AI 交接示例中，前后都剩一个待办，但任务已经换了。点击报告里的「进度」和「下次交接」可以跳回原文。在线页面在浏览器里处理文档，也可以从[正式版](https://github.com/edsion-adi/handoff-diff/releases/latest)下载单个 HTML 文件，断网后双击打开。

如果下载的是源代码，解压后保留同一目录中的三个网页文件，双击 `index.html`。点击右上角的「简体中文」可切换界面。点「发布清单」后，检查两处修改、一处新增、一处删除。验收部分完成了一个任务，后续又加了两个，所以总待办从 1 变为 2。

左侧放旧版，右侧放新版。报告的 A 和 B 分别对应两版的起始行号。勾选「报告也隐藏章节标题」后，§B5 表示新版第 5 行开始的章节。正文不写入报告，标题默认保留。复制或发送前请核对行号和数量是否也需要保密。

工具按 `#` 式标题及其父标题匹配。改名或换父级会显示为删除和新增，同级重名按出现顺序配对。只统计复选框数量，无法判断每个任务的身份。每份 UTF-8 文本上限 2 MiB。遇到重复标题、未闭合代码块或异常数量，请回看原文。页面预览前 400 项，保存可查看完整报告。

命令行示例见上方。反馈问题请附虚构的最小示例，避免上传真实交接文档。
