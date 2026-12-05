#!/usr/bin/env bash
# What: a Claude Code hook that checks a commit message before `git commit` runs: it must come from a file (-F), start
# with a title, hold the parts "What:", "How:" and "Why:", and name no assistant and no co-author.
# Why: every commit in this project answers what, how and why in plain words, and the owner never wants an assistant
# named in the history. A hook holds every time; a written rule can be forgotten.
# Use: .claude/settings.json runs it before every Bash call that starts with `git commit`. It reads the call as JSON on
# stdin; exit 2 stops the commit and its message on stderr tells Claude what to fix.

input=$(cat)

# Without jq the call cannot be read; a commit is then refused rather than let through unchecked.
if ! command -v jq >/dev/null; then
	grep -q 'git commit' <<<"$input" || exit 0
	echo "Commit refused: the commit check needs jq (brew install jq)." >&2
	exit 2
fi

command=$(jq -r '.tool_input.command // empty' <<<"$input")
# A relative message file is read from the folder Claude Code runs the command in, not the hook's own folder.
cd "$(jq -r '.cwd // "."' <<<"$input")" 2>/dev/null || true

# The settings only send `git commit` calls, but that filter is best-effort, so check it here too.
if ! grep -q -E '(^|[;&|[:space:]])git[[:space:]]+commit([[:space:]]|$)' <<<"$command"; then
	exit 0
fi

# The file after -F or --file= holds the message; a message typed inline with -m cannot be checked.
message_file=$(sed -n -E 's/.*(-F|--file)[ =]+("([^"]+)"|'"'"'([^'"'"']+)'"'"'|([^ ;&|]+)).*/\3\4\5/p' <<<"$command")

if [ -z "$message_file" ]; then
	echo "Commit refused: write the message to a file and commit with 'git commit -F <file>', so it can be checked." >&2
	exit 2
fi

if [ ! -f "$message_file" ]; then
	echo "Commit refused: the message file '$message_file' does not exist." >&2
	exit 2
fi

# The whole file: git keeps lines that start with # in a message read from a file, so they are checked too.
message=$(cat "$message_file")
title=$(head -n 1 <<<"$message")

if [ -z "$title" ]; then
	echo "Commit refused: the message starts with an empty line; its first line is the title." >&2
	exit 2
fi

missing=""

for part in What How Why; do
	if ! grep -q "^$part:" <<<"$message"; then
		missing="$missing $part:"
	fi
done

if [ -n "$missing" ]; then
	echo "Commit refused: the message lacks$missing. Write a title, then What:, How: and Why:, each on a line of its own with plain sentences under it." >&2
	exit 2
fi

# The folder .claude/ and the file CLAUDE.md are names of files, not a mention of who wrote the commit.
# "AI" counts only as a word of its own, so "mail" or "maintain" pass.
mentions=$(sed -E 's#\.claude/##g; s#CLAUDE\.md##g' <<<"$message" | grep -i -E 'claude|anthropic|assistant|co-authored-by|generated with|(^|[^[:alnum:]])ai([^[:alnum:]]|$)')

if [ -n "$mentions" ]; then
	echo "Commit refused: the message names an assistant or a co-author: $mentions" >&2
	exit 2
fi

exit 0
