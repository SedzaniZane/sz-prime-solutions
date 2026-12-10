# Claude second opinion for SZ Prime Solutions

Use this MCP server from local Codex CLI or its IDE extension to ask Claude to review a sanitised code excerpt or draft. It sends only the text supplied to the Claude Messages API. It has no repository, database, email or desktop-app access.

## Connect to local Codex

1. Run `npm ci --prefix tools/claude-review-mcp` from the repository root with Node.js 22 or later.
2. Set `ANTHROPIC_API_KEY` privately in the environment that launches Codex. Set `ANTHROPIC_MODEL` to a Claude API model ID available to that key. Anthropic API usage may incur charges.
3. Add this entry to your Codex configuration and replace the path with the absolute path to your checkout. Forward the variable names and keep their values in your local environment.

```toml
[mcp_servers.sz-prime-claude-review]
command = "node"
args = ["C:/path/to/sz-prime-solutions/tools/claude-review-mcp/server.mjs"]
env_vars = ["ANTHROPIC_API_KEY", "ANTHROPIC_MODEL"]
tool_timeout_sec = 55
```

4. Restart Codex, check `codex mcp list` and ask it to run `ask_claude` on a short sample. Review and approve the excerpt before sending it. Keep keys, private billing records, customer and staff information, and production data out of prompts.

The server uses local stdio. For use in the ChatGPT web app, an authenticated HTTPS MCP endpoint or a supported Secure MCP Tunnel and the account's custom-server permission are required.

## SZ Prime workflow

Use GitHub for PR review and CI, Netlify for deploy previews and Supabase staging for schema and RLS checks. Use a browser run for mobile and desktop behaviour before release. Use Resend to verify transactional delivery when a test recipient is approved. Figma is useful when a design file exists, and current framework documentation can be checked through Context7 or the vendor's official docs. Keep Cloudflare changes scoped to DNS or hosting work that needs them.

- [Codex MCP configuration](https://developers.openai.com/codex/mcp)
- [Claude Messages API](https://platform.claude.com/docs/en/api/messages)
- [Claude API model IDs](https://platform.claude.com/docs/en/models/overview)
- [ChatGPT custom MCP connections](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)
