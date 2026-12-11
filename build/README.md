
# Build

Build the `themes` and `vendor` folders, and create the `markdown-viewer.zip` package:

```bash
sh build/package.sh chrome
# or
sh build/package.sh firefox
```

## Build Dependencies

- node >= 22.12
- npm >= 10
- git
- zip

## Markdown Viewer Dependencies

| module | version
| :-     | -:
| bootstrap           | 5.3.9
| cleanrmd            | 0.1.0 (`5e6f085`)
| csso                | 5.0.5
| dompurify           | 3.5.0
| github-markdown-css | 5.9.0
| mathjax             | 4.1.3
| mermaid             | 12.3.0
| mithril             | 2.3.8
| @panzoom/panzoom    | 4.6.2
| prismjs             | 1.30.0
| **markdown-it**
| markdown-it          | 15.0.3
| markdown-it-abbr     | 2.0.0
| markdown-it-anchor   | 10.1.0
| markdown-it-attrs    | 5.0.1
| markdown-it-deflist  | 4.0.0
| markdown-it-footnote | 4.0.0
| markdown-it-ins      | 4.0.0
| markdown-it-mark     | 4.0.0
| markdown-it-sub      | 2.0.0
| markdown-it-sup      | 2.0.0
| markdown-it-task-lists | 2.1.1
| github-slugger       | 2.0.0
| **marked**
| marked                | 18.2.1
| marked-gfm-heading-id | 4.1.4
| marked-linkify-it     | 4.0.1
| marked-smartypants    | 1.1.12
| **remark**
| remark        | 15.0.1
| remark-breaks | 4.0.0
| remark-gfm    | 4.0.1
| remark-html   | 16.0.1
| remark-slug   | 7.0.1
