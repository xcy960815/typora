import type { Locale } from './types';

export const WELCOME_MARKDOWN: Record<Locale, string> = {
  'zh-CN': `# 欢迎使用 Typora

输入 **Markdown** 即可实时渲染。

- [x] 已完成任务
- [ ] 待办任务

\`\`\`js
console.log('你好，Typora');
\`\`\`

| 列 A | 列 B |
| --- | --- |
| 1 | 2 |

这是 ==高亮== 与 <u>下划线</u> 文本。
`,
  en: `# Welcome to Typora

Write **Markdown** and see it rendered.

- [x] Task done
- [ ] Task todo

\`\`\`js
console.log('hello');
\`\`\`

| Col A | Col B |
| --- | --- |
| 1 | 2 |

This is ==highlight== and <u>underline</u>.
`,
};

const zhCN = {
  untitled: '未命名',
  saved: '已保存',
  discardChanges: '放弃未保存的更改？',
  saveAs: '另存为',
  tabFiles: '文件',
  tabOutline: '大纲',
  tabSearch: '搜索',
  openFolder: '打开文件夹',
  openFolderEllipsis: '打开文件夹…',
  noFolderOpened: '未打开文件夹',
  newFile: '新建文件',
  newFolder: '新建文件夹',
  refresh: '刷新',
  treeView: '树形视图',
  listView: '列表视图',
  rename: '重命名',
  delete: '删除',
  promptFileName: '请输入文件名',
  promptFolderName: '请输入文件夹名',
  confirmDelete: (name: string) => `确定删除 ${name} 吗？`,
  sortNameAsc: '按名称升序',
  sortNameDesc: '按名称降序',
  sortModDesc: '按修改时间降序',
  sortModAsc: '按修改时间升序',
  outlineEmpty: '大纲内容为空',
  searchInWorkspace: '在工作区中搜索',
  openFolderToSearch: '打开文件夹后即可搜索',
  caseSensitive: '区分大小写',
  wholeWord: '全字匹配',
  regex: '正则表达式',
  find: '查找',
  replace: '替换',
  replaceAll: '全部',
  previous: '上一个',
  next: '下一个',
  close: '关闭',
  quickOpenPlaceholder: '快速打开文件…',
  toggleSidebar: '显示/隐藏侧边栏',
  sourceCodeMode: '源代码模式',
  focusMode: '专注模式',
  typewriterMode: '打字机模式',
  themeGithub: 'GitHub',
  themeNight: '夜间',
  resetZoom: '重置缩放',
  wordCountBadge: (n: number) => `${n} 字`,
  words: '字数',
  chars: '字符数',
  charsNoSpaces: '字符数（不含空格）',
  lines: '行数',
  readingTime: '预计阅读',
  minutes: (n: number) => `${n} 分钟`,
  selectionWords: '选中字数',
  selectionChars: '选中字符',
  langLabel: '中文',
  switchLanguage: '切换为英文',
  alignLeft: '左对齐',
  alignCenter: '居中对齐',
  alignRight: '右对齐',
  addRow: '下方插入行',
  deleteRow: '删除行',
  addCol: '右侧插入列',
  deleteCol: '删除列',
  deleteTable: '删除表格',
  promptLinkUrl: '请输入链接地址',
  promptImageUrl: '请输入图片地址',
  promptImageAlt: '请输入图片替代文本（可选）',
  codeLanguagePlaceholder: '代码语言',
};

export type Messages = typeof zhCN;

const en: Messages = {
  untitled: 'Untitled',
  saved: 'Saved',
  discardChanges: 'Discard unsaved changes?',
  saveAs: 'Save as',
  tabFiles: 'Files',
  tabOutline: 'Outline',
  tabSearch: 'Search',
  openFolder: 'Open Folder',
  openFolderEllipsis: 'Open Folder...',
  noFolderOpened: 'No folder opened.',
  newFile: 'New File',
  newFolder: 'New Folder',
  refresh: 'Refresh',
  treeView: 'Tree view',
  listView: 'List view',
  rename: 'Rename',
  delete: 'Delete',
  promptFileName: 'File name',
  promptFolderName: 'Folder name',
  confirmDelete: (name: string) => `Delete ${name}?`,
  sortNameAsc: 'Name (A-Z)',
  sortNameDesc: 'Name (Z-A)',
  sortModDesc: 'Modified (Newest)',
  sortModAsc: 'Modified (Oldest)',
  outlineEmpty: 'Outline is empty.',
  searchInWorkspace: 'Search in workspace',
  openFolderToSearch: 'Open a folder to search.',
  caseSensitive: 'Case sensitive',
  wholeWord: 'Whole word',
  regex: 'Regular expression',
  find: 'Find',
  replace: 'Replace',
  replaceAll: 'All',
  previous: 'Previous',
  next: 'Next',
  close: 'Close',
  quickOpenPlaceholder: 'Open file',
  toggleSidebar: 'Toggle Sidebar',
  sourceCodeMode: 'Source Code Mode',
  focusMode: 'Focus',
  typewriterMode: 'Typewriter',
  themeGithub: 'GitHub',
  themeNight: 'Night',
  resetZoom: 'Reset zoom',
  wordCountBadge: (n: number) => `${n} words`,
  words: 'Words',
  chars: 'Characters',
  charsNoSpaces: 'Characters (no spaces)',
  lines: 'Lines',
  readingTime: 'Reading time',
  minutes: (n: number) => `${n} min`,
  selectionWords: 'Selection words',
  selectionChars: 'Selection chars',
  langLabel: 'EN',
  switchLanguage: 'Switch to Chinese',
  alignLeft: 'Align left',
  alignCenter: 'Align center',
  alignRight: 'Align right',
  addRow: 'Add row',
  deleteRow: 'Delete row',
  addCol: 'Add column',
  deleteCol: 'Delete column',
  deleteTable: 'Delete table',
  promptLinkUrl: 'URL',
  promptImageUrl: 'Image URL',
  promptImageAlt: 'Alt text',
  codeLanguagePlaceholder: 'language',
};

export const getMessages = (locale: Locale): Messages => (locale === 'en' ? en : zhCN);
