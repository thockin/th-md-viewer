// Suppress soft line breaks between East Asian (CJK) characters.
const cjkRe = /[\u2E80-\u2EFF\u3000-\u30FF\u31C0-\u31EF\u3200-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/

export default function cjkBreaks (md) {
  md.core.ruler.push('cjk_breaks', (state) => {
    for (const block of state.tokens) {
      if (block.type !== 'inline' || !block.children) continue
      const tokens = block.children
      for (let i = 1; i < tokens.length - 1; i++) {
        if (tokens[i].type !== 'softbreak') continue
        const prev = tokens[i - 1]
        const next = tokens[i + 1]
        if (prev.type !== 'text' || next.type !== 'text') continue
        const lastChar = prev.content.slice(-1)
        const firstChar = next.content.slice(0, 1)
        if (cjkRe.test(lastChar) && cjkRe.test(firstChar)) {
          tokens[i].type = 'text'
          tokens[i].tag = ''
          tokens[i].content = ''
        }
      }
    }
  })
}
