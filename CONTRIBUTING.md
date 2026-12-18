# Contributing

Feedback in English or Chinese is welcome. Keep handoff documents private.

## Reproduce a problem

Use two short **fictional** Markdown samples and include these details.

- Browser and version or `node --version`
- The steps or CLI options used
- Expected section, line numbers and task counts
- Actual result and any warning
- Whether heading redaction was enabled

Replace names, credentials and private file paths before sharing. Check the example still reproduces the issue.

## Propose a change

1. Add a small regression test in `test.js` that fails on the old behavior.
2. Keep parsing in `diff.js` so browser and CLI results agree. Preserve local processing and avoid third-party scripts.
3. Run `node --test test.js`. If the UI changes, open `index.html` and check the example, swap, clear, both languages and redaction.
4. Verify that text and JSON reports exclude body text, and that redacted reports exclude all headings. Document any behavior changes.

中文反馈可直接说明使用的浏览器或 Node 版本、操作步骤、预期与实际结果。请仅附能复现问题的虚构 Markdown 片段。

To reproduce the single-file browser release, run `node bundle.js > handoff-diff-v0.1.0.html` outside the published files or direct the output to a temporary folder.
