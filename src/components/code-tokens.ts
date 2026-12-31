type TokenKind = "keyword" | "string" | "number" | "comment" | "name" | "plain"

const keyword =
  /^(?:as|async|await|class|const|def|else|export|extends|False|finally|for|from|function|if|implements|import|in|interface|let|new|None|not|null|of|return|True|true|false|try|catch|type|undefined|var|while|with|yield)$/

const run =
  /\/\/.*|\/\*.*?\*\/|<!--.*?-->|<\/?[a-z][\w-]*|#(?=[\s!]|$).*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b\d[\d_.]*\b|[\w$]+\(?/g

function kindOf(text: string): TokenKind {
  if (/^(?:\/\/|\/\*|<!--|#)/.test(text)) {
    return "comment"
  }

  if (text.startsWith("<")) {
    return "name"
  }

  if (/^["'`]/.test(text)) {
    return "string"
  }

  if (/^\d/.test(text)) {
    return "number"
  }

  return text.endsWith("(") ? "name" : "plain"
}

/**
 * One line of code as coloured runs, for JavaScript-like and Python-like code.
 * It reads each line alone, so a comment or string over several lines stays plain.
 */
function tokenize(line: string): Array<[text: string, kind: TokenKind]> {
  const out: Array<[string, TokenKind]> = []
  let end = 0
  // Markup's text is prose, so "for" in it isn't a keyword.
  const markup = /^\s*</.test(line)

  for (const match of line.matchAll(run)) {
    const kind = kindOf(match[0])
    // A call's `(` is found with its name, but isn't coloured with it.
    const text = match[0].endsWith("(") && kind === "name" ? match[0].slice(0, -1) : match[0]
    // `from: string` names a property.
    const word = markup || line[match.index + match[0].length] === ":" ? "plain" : "keyword"
    out.push([line.slice(end, match.index), "plain"], [text, keyword.test(text) ? word : kind])
    end = match.index + text.length
  }

  out.push([line.slice(end), "plain"])

  return out.filter(([text]) => text !== "")
}

/** One line of code as text and colored spans, each with its kind in `data-kind`. */
const drawTokens = (line: string): Array<string | HTMLElement> =>
  tokenize(line).map(([text, kind]) => {
    if (kind === "plain") {
      return text
    }

    const token = document.createElement("span")
    token.dataset.slot = "code-token"
    token.dataset.kind = kind
    token.textContent = text

    return token
  })

export { drawTokens, tokenize, type TokenKind }
