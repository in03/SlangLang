# SlangLang in your editor

You get colours, autocomplete, mistakes underlined as you type, explanations on hover, go to definition and an outline.

## VS Code, Cursor and other relatives

Download [slanglang.vsix](https://slanglang.trevatt.co/slanglang.vsix), then either run `code --install-extension slanglang.vsix` or choose **Install from VSIX** in the Extensions menu. The play button runs the file, if you've [installed `aussie`](../README.md#run-it-on-your-computer).

To build it yourself: `npm install && npm run build:vsix`.

## Everything else

Any editor that supports language servers can use `aussie --lsp`. It covers everything except the colours, which come separately.

### Neovim 0.11 or newer

```lua
vim.opt.runtimepath:append("/path/to/SlangLang/editor/vim")

vim.lsp.config("slanglang", {
  cmd = { "aussie", "--lsp" },
  filetypes = { "slang" },
})
vim.lsp.enable("slanglang")
```

### Vim

Copy the `vim` folder's contents into `~/.vim`.

### Helix

In `~/.config/helix/languages.toml`:

```toml
[language-server.slanglang]
command = "aussie"
args = ["--lsp"]

[[language]]
name = "slang"
scope = "source.slang"
file-types = ["slang"]
comment-token = "oi"
indent = { tab-width = 2, unit = "  " }
language-servers = ["slanglang"]
```

### Sublime Text and JetBrains

Both can read `slanglang.tmLanguage.json` for colours. In JetBrains, add the `vscode` folder under **Settings, Editor, TextMate Bundles**.

### Websites

`slanglang.hljs.js` works with Highlight.js, and `slanglang.css` has colours to go with it.

## How it's put together

| File | Job |
| --- | --- |
| `words.js` | What each keyword does, and its snippet |
| `language.js` | Mistakes, autocomplete, hovers and definitions |
| `lsp.js` | Language server |
| `vscode/extension.js` | VS Code extension |

The colour files, `vim` and the agent skill's reference are generated. Run `npm run build:syntax` after changing a keyword in `lexer.js`.
