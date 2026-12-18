---
title: "How to Use MCP UI Components in Claude Code and Cursor (Step-by-Step)"
seoTitle: "MCP UI Components for Claude Code and Cursor | AnUIme"
kind: guides
description: "Connect a UI component MCP server to Claude Code or Cursor, let your agent install real React components, and review its output against design rules."
keyword: mcp ui components
published: 2026-12-18
image: /articles/og/mcp-ui-components-claude-code-cursor.jpg
imageAlt: "Atlas from AnUIme beside the title MCP UI components for Claude Code and Cursor"
character: atlas
faq:
  - question: What is an MCP server for UI components?
    answer: "It is a Model Context Protocol server that gives an AI coding agent structured access to a component library: it can list components, read their source and dependencies, get exact install commands and, in some cases, load design rules. The agent uses real components instead of inventing its own."
  - question: How do I add the AnUIme MCP server to Claude Code?
    answer: "Run claude mcp add --transport http anuime https://anuime.com/mcp in your terminal. Add --scope project to share it with your team through a .mcp.json file in the repository."
  - question: How do I add the AnUIme MCP server to Cursor?
    answer: "Add a server named anuime with the URL https://anuime.com/mcp to Cursor's MCP configuration, either in the settings screen or in an mcp.json file. Check Cursor's current documentation for the exact file location."
  - question: Does the AnUIme MCP server change my code?
    answer: "No. The server is read-only and deterministic. It returns component source, install commands, design rules and review results. Your agent decides what to write, and you approve the changes as usual."
  - question: Is the AnUIme MCP server free?
    answer: "Yes. The remote MCP server at https://anuime.com/mcp is free to use with the MIT-licensed component library."
related:
  - /guides/character-driven-design-system
  - /compare/anuime-vs-shadcn-ui
  - /alternatives/magic-ui-alternatives
---

AI coding agents are good at writing React. Left alone, they are less good at writing _your_ React. Ask an agent for a settings page and you usually get a reasonable layout built from made-up components, random spacing and whatever colors the model likes best. It works, but it does not match the rest of your product.

The fix is to give the agent the right context. The [Model Context Protocol](https://modelcontextprotocol.io) (MCP) is an open standard that lets AI tools connect to external servers for data and actions. A **UI component MCP server** connects your agent to a real component library, so it can look up what exists, fetch the actual source and install it, instead of guessing.

This guide shows how to connect one to [Claude Code](https://code.claude.com/docs/en/mcp) and [Cursor](https://cursor.com), using AnUIme's free server as the example. The same steps work for other component MCP servers, such as the official [shadcn/ui MCP server](https://ui.shadcn.com/docs/mcp).

## What an agent gets from a UI component MCP server

Without MCP, an agent knows only what was in its training data and what it can see in your repo. With a component server connected, it can:

- **Discover** which components and blocks actually exist, so it stops inventing them.
- **Read** each component's source, props and dependencies before using it.
- **Install** components with the exact, correct command.
- **Follow design rules**, if the server provides them.
- **Check its own work** against those rules, if the server offers a review tool.

AnUIme's server covers all five. Here are its tools, from the [MCP docs](/docs/mcp):

| Tool                                      | What it does                                                                      |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| `list_components`                         | Lists installable components, blocks and utilities                                |
| `get_component`                           | Returns metadata, dependencies, source and the install command                    |
| `get_install_command`                     | Builds one install command for several items                                      |
| `list_characters`                         | Lists the three design systems: Kira, Mochi and Atlas                             |
| `get_character`, `kira`, `mochi`, `atlas` | Loads a character's persona pack: tokens, geometry, motion and rules              |
| `cast`                                    | Assigns routes, files or sections to different characters                         |
| `anuime_review`                           | Reviews JSX and CSS against a character's rules and reports violations with fixes |

![The AnUIme MCP server documentation page showing the production endpoint and configuration](/articles/mcp-ui-components-claude-code-cursor/mcp.webp "The MCP server docs. One endpoint, https://anuime.com/mcp, works in any client that accepts a remote MCP URL.")

Under the hood, AnUIme uses the protocol's [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), which is the standard way to run a remote MCP server over plain HTTPS. That is why you only need a URL to connect, with no local process to install or keep running.

The server is stateless and read-only. It never edits your repository, deploys code or publishes anything. Your agent still makes the changes, and you still approve them.

## Step 1: set up your project

The components install into a React project with Tailwind CSS 4. If you are starting fresh, set up the theme first so the agent has tokens to work with:

```sh
npx anuime init --theme kira
```

This writes an `anuime.json` file and the Kira theme tokens into your global CSS. Pick `mochi` or `atlas` instead if their style suits your product better. See the [installation guide](/docs/installation) for requirements, and the [CLI reference](/docs/cli) for every command.

![The AnUIme CLI documentation page listing init, add, list and view commands](/articles/mcp-ui-components-claude-code-cursor/cli.webp "The anuime CLI. Agents use the same commands you do, so installs are easy to review.")

## Step 2: connect the server in Claude Code

Claude Code adds remote MCP servers with one command. From your project folder, run:

```sh
claude mcp add --transport http anuime https://anuime.com/mcp
```

By default the server is available only to you, in this project. To share it with your team, add `--scope project`. Claude Code then writes a `.mcp.json` file at the root of your repo that you can commit:

```json
{
  "mcpServers": {
    "anuime": {
      "type": "http",
      "url": "https://anuime.com/mcp"
    }
  }
}
```

Use `--scope user` instead if you want AnUIme available in every project on your machine. Inside Claude Code, the `/mcp` command shows connected servers and their status. The full options are in Anthropic's [Claude Code MCP documentation](https://code.claude.com/docs/en/mcp).

## Step 3: connect the server in Cursor

[Cursor](https://cursor.com) also supports remote MCP servers. Add a server named `anuime` with the URL `https://anuime.com/mcp`, either from Cursor's MCP settings screen or by editing its `mcp.json` configuration file:

```json
{
  "mcpServers": {
    "anuime": {
      "url": "https://anuime.com/mcp"
    }
  }
}
```

Cursor's settings and file locations have changed a few times, so check its current documentation if the option is not where you expect. Once connected, the AnUIme tools appear in the agent's tool list.

**Other clients.** Any MCP client that accepts a remote Streamable HTTP server works the same way. The endpoint never changes; only the configuration format does. Opening `/mcp` in a normal browser is not a useful test, so connect with an MCP client instead.

## Step 4: give the agent a good first prompt

Agents follow instructions better when the workflow is spelled out. A prompt like this works well:

> Use the AnUIme MCP server. Build a team settings page in the Kira character. First call `list_components` and use existing components wherever possible. Load the Kira persona before writing code. When you're done, run `anuime_review` on the page and fix every error.

That matches AnUIme's recommended agent flow:

1. Call `list_components` before inventing a primitive.
2. Load the structural owner with `kira`, `mochi`, `atlas` or `get_character`.
3. Use `cast` only when several characters have explicit jobs.
4. Install existing registry items before hand-writing gaps.
5. Run `anuime_review` on the final result.

![The AnUIme agents documentation page explaining how to connect the MCP server and install the registry skill](/articles/mcp-ui-components-claude-code-cursor/agents.webp "The agents guide covers the MCP server, the registry skill and Markdown routes for AI tools.")

## Step 5: let the agent review its own work

This is where a design-aware server earns its keep. Most component servers stop at "here is the source". AnUIme's `anuime_review` tool checks the agent's JSX and CSS against the character's token, geometry, tier and motion rules, and returns each problem with a line number, the evidence and a suggested fix.

A review request looks like this:

```json
{
  "character": "kira",
  "scopeCharacter": "kira",
  "context": "workhorse",
  "code": "<button className=\"mochi-pearl-thumb\">Deploy</button>"
}
```

Because `mochi-pearl-thumb` is one of Mochi's signature motifs, and this scope belongs to Kira, the review reports a `cross-contamination` issue. Other checks catch things like hard-coded colors instead of tokens, or expressive motion used on a workhorse control. The reasoning behind these rules is explained in [what a character-driven design system is](/guides/character-driven-design-system).

## Working with more than one character

Bigger apps sometimes use different characters for different areas. For example, a developer console in Kira and a community area in Mochi. The `cast` tool handles this by assigning each route, file or section a single owner:

```json
{
  "assignments": {
    "/dashboard": "kira",
    "/dashboard/settings": "kira",
    "/community": "mochi"
  },
  "intent": "A developer product with a warm community space."
}
```

The agent receives the assignment table, the composition rules and a persona pack for each character. It then knows which rules apply to which file, and the review can catch any mixing.

## Give agents Markdown, too

MCP is the most structured option, but AnUIme also publishes plain-text context for tools that read the web:

- [`/llms.txt`](/llms.txt): a compact map of docs, components and pages, following the [llms.txt proposal](https://llmstxt.org).
- [`/llms-full.txt`](/llms-full.txt): the same content with full Markdown inlined.
- A Markdown version of every page by adding `.md` to the URL, for example [`/components/anuime-button.md`](/components/anuime-button.md). This guide has one too.

## Troubleshooting

**The tools do not appear.** Restart the client after adding the server, and check that the URL is exactly `https://anuime.com/mcp`. In Claude Code, run `/mcp` to see the connection status.

**The agent still invents components.** Make the workflow explicit in your prompt or in a project instructions file such as `CLAUDE.md` (see Anthropic's guide to [how Claude remembers your project](https://code.claude.com/docs/en/memory)): "Always call `list_components` before creating a UI component."

**Installs fail.** Make sure the project has React 19, Tailwind CSS 4 and an `anuime.json` file from `npx anuime init`. Run the install command yourself to see the full error.

**Old server details show up.** If your client cached an earlier connection, remove and re-add the server to refresh its name and icon.

## A real session, start to finish

Here is what a typical run looks like once the server is connected. The prompt was: "Add an empty state and a loading state to the projects page, in Kira."

1. **Discovery.** The agent calls `list_components` and finds the [Kira Empty State](/components/anuime-kira-empty-state) and [Kira Energy Loader](/components/anuime-kira-energy-loader). It does not write its own.
2. **Rules.** It calls `kira` to load the persona pack. It learns that loaders and empty states are expressive moments where Kira's full motion is allowed, while the surrounding [Button](/components/anuime-button) and [Card](/components/anuime-card) must stay workhorse-calm.
3. **Install.** It calls `get_install_command` and runs `npx anuime add kira-empty-state kira-energy-loader` in your terminal, which you approve.
4. **Build.** It wires the two components into the page, reading the props from `get_component` rather than guessing them.
5. **Review.** It runs `anuime_review` on the changed file. The first pass flags a hard-coded hex color in the page wrapper. The agent swaps it for a token, runs the review again and gets a clean result.

The whole loop takes a couple of minutes, and the result looks like the rest of your Kira screens because it is built from the same parts under the same rules.

## How to choose a UI component MCP server

More component libraries now publish MCP servers. When you compare them, look at what the agent actually gets:

| Question                       | Why it matters                                                                                        |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| Is it remote or local?         | Remote servers need only a URL. Local ones run a process on your machine and may need Node installed. |
| Does it return real source?    | An agent that can read the source uses props correctly. Names alone lead to guessing.                 |
| Does it give install commands? | Exact commands mean fewer broken installs and easier review.                                          |
| Does it include design rules?  | Rules let the agent match your look, not only your component names.                                   |
| Can it review output?          | A review tool closes the loop, so mistakes are caught before you look.                                |
| Is it read-only?               | A read-only server cannot change your repo or publish anything on its own.                            |

The [shadcn/ui MCP server](https://ui.shadcn.com/docs/mcp) is a strong choice for browsing and installing from many registries. Some animated libraries publish their own servers too. AnUIme's focus is the last three rows: design rules, review and a read-only, deterministic server.

## Security basics

MCP servers give an agent new abilities, so treat them like any other dependency:

- **Only connect servers you trust.** Prefer official endpoints from the library's own docs and domain.
- **Prefer read-only servers** for component work. A component server has no reason to write files or call other services.
- **Keep approvals on.** Review install commands before the agent runs them, just as you would review a pull request.
- **Check the spec's guidance.** The MCP specification includes [security best practices](https://modelcontextprotocol.io/specification/2025-11-25/basic/security_best_practices) for clients and servers.

## Beyond the terminal: the Studio

Not every UI task needs an agent. The AnUIme [Studio](/studio) lets you compose screens visually from the same components, pick a character and export the result. It is a fast way to sketch a layout before asking an agent to wire it up.

![The AnUIme Studio start screen asking What will you build with Kira, Mochi and Atlas starters](/articles/mcp-ui-components-claude-code-cursor/studio.webp "The Studio. Compose a screen visually, then hand it to your agent to connect real data.")

## Summary

A UI component MCP server turns your agent from a guesser into a librarian: it finds real components, installs them correctly and, with a design-aware server, checks that the result follows your rules. Connect AnUIme in Claude Code with one command, or in Cursor with a few lines of JSON, then prompt the agent to list, load, build and review. Browse the [component library](/components) to see what your agent will have to work with, or read [AnUIme vs shadcn/ui](/compare/anuime-vs-shadcn-ui) to see how the two MCP approaches differ.
