'use strict';
const $ = id => document.getElementById(id);
const fields = [$('a'), $('b')];
let en = !navigator.language.startsWith('zh'), report = '', timer;
const t = (zh, english) => en ? english : zh;
const examples = [
  '# Atlas\n## 发布计划\n先开放中文界面。\n## 验收\n- [x] 键盘导航\n- [ ] 离线模式\n## 临时备注\n发布后移除。',
  '# Atlas\n## 发布计划\n中英文同时上线。\n## 验收\n- [x] 键盘导航\n- [x] 离线模式\n## 后续\n- [ ] 核对翻译\n- [ ] 测试空状态',
  '# Atlas\n## Plan\nShip English first.\n## QA\n- [x] Keyboard\n- [ ] Offline\n## Notes\nRemove after launch.',
  '# Atlas\n## Plan\nShip English and Chinese.\n## QA\n- [x] Keyboard\n- [x] Offline\n## Follow-up\n- [ ] Check labels\n- [ ] Test empty states'
];
function translate() {
  document.documentElement.lang = en ? 'en' : 'zh-Hans';
  const labels = {
    lang:t('English','简体中文'), local:t('只在本机处理','Processed locally'),
    heading:t('交接文档，哪些章节变了？','What changed since handoff?'),
    sub:t('粘贴两版 Markdown 或选择本地文件，自动对比章节和任务。','Paste Markdown or open two local files to compare sections and tasks.'),
    before:t('上次交接','Previous handoff'), after:t('最新版本','Current version'),
    chooseA:t('打开文件','Open file'), chooseB:t('打开文件','Open file'),
    demo:t('试用示例','Try example'), clear:t('清空','Clear'), swap:t('交换版本','Swap'),
    privacy:t('报告也隐藏章节标题','Hide headings in report'),copy:t('复制报告','Copy report'),
    save:t('保存报告','Save report'),
    footer:t('报告默认包含标题和行号，省略正文。仅支持 # 式标题。每份文件上限 2 MiB。','Reports include headings and line numbers by default and omit body text. ATX headings only. Limit 2 MiB per input.')
  };
  for (const [id, value] of Object.entries(labels)) $(id).textContent = value;
  for (const field of fields) field.placeholder = t('在这里粘贴 Markdown…','Paste Markdown here…');
  render();
}
const node = (type, cls, text) => {
  const element = document.createElement(type);
  element.className = cls;
  element.textContent = text;
  return element;
};
const generations = [0,0];
const invalidate = () => { generations[0]++; generations[1]++; };
function render() {
  clearTimeout(timer);
  $('rows').replaceChildren();
  $('warn').textContent = $('stats').textContent = report = '';
  $('copy').textContent = t('复制报告','Copy report');
  $('fallback').style.display = 'none';
  $('fallback').value = '';
  $('copy').disabled = $('save').disabled = true;
  const [a,b] = fields.map((f,i) => {
    $('meta' + (i ? 'B' : 'A')).textContent = (f.value ? f.value.split('\n').length : 0) + t(' 行',' lines');
    return f.value;
  });
  $('summary').textContent = t('章节变化','Section changes');
  if ([a,b].some(v => new Blob([v]).size > 2097152 || v.includes('\0'))) {
    $('warn').textContent = t('请使用不超过 2 MiB 的文本。','Use plain text up to 2 MiB.'); return;
  }
  if (!a || !b) {
    $('rows').append(node('div','empty',t('两侧都有内容后，这里会显示变化。','Enter both versions to see changes.'))); return;
  }
  let r;
  try { r = HandoffDiff.compare(a,b,$('redact').checked); }
  catch (e) {
    if (e.message !== 'outline-limit') throw e;
    $('warn').textContent = t('标题过多或层级路径过长，请拆分文档。','Too many headings or very long heading paths. Split the documents.');
    return;
  }
  report = HandoffDiff.report(r);
  $('copy').disabled = $('save').disabled = false;
  $('warn').textContent = r.warnings.map(w => w === 'unclosed-fence'
    ? t('代码围栏未闭合，请检查。','Check for an unclosed code fence.')
    : t('存在重复标题，已按出现顺序配对。','Repeated headings matched by occurrence.')).join(' ');
  $('summary').textContent = r.changes.length + t(' 个章节有变化',' changed sections');
  $('stats').textContent = t('待办 ','Open ') + r.before.open + ' → ' + r.after.open +
     t('　已完成 ','   Done ') + r.before.done + ' → ' + r.after.done;
  if (!r.changes.length) $('rows').append(node('div','empty',t('未检测到章节变化。','No section changes detected.')));
  const tags = {added:t('新增','Added'), removed:t('删除','Removed'), edited:t('修改','Edited'), moved:t('移动','Moved')};
  for (const c of r.changes.slice(0,400)) {
    const row = node('div','entry','');
    row.append(node('span','tag ' + c.kind,tags[c.kind] + (c.moved && c.kind === 'edited' ? t('并移动',' + moved') : '')),
      node('strong','',HandoffDiff.title(c)),
      node('span','small','A:' + (c.before?.line ?? '–') + ' → B:' + (c.after?.line ?? '–')),
      node('span','small', t('待办 ','Open ') + (c.before?.open ?? 0) + ' → ' + (c.after?.open ?? 0)));
    $('rows').append(row);
  }
  if (r.changes.length > 400) $('rows').append(node('div','empty',t('预览前 400 项，保存可查看全部。','Previewing 400 items. Save for all.')));
}
$('lang').onclick = () => { en = !en; translate(); };
$('redact').onchange = render;
function replace(a,b) {
  invalidate();
  fields[0].value = a;
  fields[1].value = b;
  render();
}
$('swap').onclick = () => replace(fields[1].value,fields[0].value);
$('clear').onclick = () => replace('','');
$('demo').onclick = () => {
  if (fields.some(f => f.value) && !confirm(t('用示例替换当前内容？','Replace both inputs with examples?'))) return;
  replace(...examples.slice(en ? 2 : 0));
};
fields.forEach((field,i) => {
  field.oninput = () => { generations[i]++; render(); };
  $(i ? 'fileB':'fileA').onchange = async e => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    const token = ++generations[i];
    field.value = ''; render();
    try {
      if (f.size > 2097152) throw Error();
      const text = new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
      if (generations[i] !== token) return;
      field.value = text; render();
    } catch {
      if (generations[i] === token) $('warn').textContent = t('无法读取，请选择不超过 2 MiB 的 UTF-8 文件。','Choose a UTF-8 file up to 2 MiB.');
    }
  };
});
$('copy').onclick = async () => {
  const current = report;
  try {
    await navigator.clipboard.writeText(current);
    if (current !== report) return;
    $('copy').textContent = t('已复制','Copied');
    timer = setTimeout(() => { $('copy').textContent = t('复制报告','Copy report'); }, 1500);
  } catch {
    if (current !== report) return;
    $('fallback').hidden = false;
    $('fallback').style.display = 'block';
    $('fallback').value = report;
    $('fallback').select();
    $('warn').textContent = t('请按 ⌘C 或 Ctrl+C 复制。','Press Cmd+C or Ctrl+C to copy.');
  }
};
$('save').onclick = () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([report + '\n'],{type:'text/plain;charset=utf-8'}));
  link.download = 'handoff-diff.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
translate();
