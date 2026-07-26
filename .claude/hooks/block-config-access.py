#!/usr/bin/env python3
"""PreToolUse hook: hard-block any tool call that references the
repo's top-level `config/` directory (deployment env / secrets).

Scope: ONLY the repo-root `config/` is forbidden. Application source
directories such as `server/src/shared/config/` remain accessible — the
patterns below require `config/` to appear at a path root, after a
separator like whitespace/quote/`./`, or as `/wordik/config/`.

Two layers of defense:

1. `LITERAL_PATTERNS` reject any tool field that names `config/`
   directly — e.g. `Read { file_path: "config/foo" }` or
   `Bash { command: "cat config/secrets" }`.

2. `_walks_into_config_unscoped` rejects recursive-traversal commands
   (`grep -r`, `find`, `rg`, `fd`, `ag`, `tree`) that walk the current
   directory without an explicit subpath or `--exclude-dir=config`-style
   exclusion. Those commands never name `config/` literally but, when
   invoked at or above the repo root, will silently descend into it —
   that's how the secrets in `config/services/server/.env` got read in
   the May 2026 incident this rule exists to prevent.

Path-like / command fields are scanned. File CONTENT bodies (the
`content` of Write, `old_string`/`new_string` of Edit, etc.) are
intentionally NOT scanned, so editing docs or ignore-files that merely
*mention* the rule is allowed. This is fine because the actual access
to a forbidden path always shows up in a path field.

Contract: Claude Code passes the tool call as JSON on stdin
({ tool_name, tool_input, ... }). Exit 2 + stderr blocks the call and
surfaces the message back to the model.
"""

import json
import re
import shlex
import sys


CONTENT_FIELDS_BY_TOOL = {
    "Write": {"content"},
    "Edit": {"old_string", "new_string"},
    "MultiEdit": {"edits"},
    "NotebookEdit": {"new_source"},
}

# Layer 1 — literal mention of `config/`.
LITERAL_PATTERNS = [
    re.compile(r"""(?:^|[\s"'`,()=:;|&><\[\]{}])(?:\./)?config/""", re.IGNORECASE),
    re.compile(r"/wordik/config(?:/|\b)", re.IGNORECASE),
    re.compile(r"""(?:^|[\s"'`;&|])cd\s+(?:\./)?config(?:\s|/|$|["'])""", re.IGNORECASE),
    re.compile(r"[<>]\s*(?:\./)?config/", re.IGNORECASE),
    re.compile(
        r"""(?:^|[\s"'`;&|])"""
        r"(ls|cat|tail|head|find|grep|rg|fgrep|egrep|du|tree|stat|wc|"
        r"tar|cp|mv|rm|cd|pushd|popd|chmod|chown|chgrp|file|less|more|"
        r"vim|vi|nano|emacs|code|subl|zip|unzip|sed|awk|diff|cmp|"
        r"md5|md5sum|sha1sum|sha256sum|sha512sum|hexdump|xxd|od|"
        r"jq|yq|envsubst|source|export|open|cursor)"
        r"""\s+(?:[-+]\S*\s+)*(?:\./)?config(?:[/\s"']|$)""",
        re.IGNORECASE,
    ),
]

# Layer 2 — recursive-walk gap. Matches a command that defaults to the
# current directory if no path argument is given. We then inspect the
# positional path argument(s) and require them to (a) be present and
# (b) not equal `.` / `..` / `/`, OR for the command to carry an
# explicit `config/` exclusion flag.
DANGER_PATHS = {".", "./", "..", "../", "/", ""}

# Per-tool: regex that captures the start of the command and the
# 1-based positional index where path arguments begin.
#   - grep: pattern is positional 1, paths are positional 2+
#   - find: paths come BEFORE expressions (every positional until a
#       token starting with `-`/`(`/`!`); if first positional starts
#       with `-` then path defaulted to `.`
#   - rg / ag: pattern is positional 1 (unless -e PATTERN given), paths 2+
#   - fd: optional pattern at positional 1, paths 2+
#   - tree: paths 1+
# Short-form flags whose immediately following token is the flag's
# VALUE rather than a positional argument. We need this so e.g.
# `tree -L 2` doesn't treat `2` as the path scope, and `grep -A 5 foo`
# doesn't treat `5` as the search pattern.
#
# Long-form `--flag=value` is always one token (shlex preserves it),
# so we don't list those. Long-form `--flag value` IS two tokens, so
# any long-form value-flag MUST appear here as well.
VALUE_FLAGS = {
    "grep": {
        "-e", "-f", "-A", "-B", "-C", "-m", "-D",
        "--include", "--exclude", "--exclude-dir", "--include-dir",
        "--regexp", "--file", "--max-count",
    },
    "find": {
        # find's "expression" tokens that take a value. We only need
        # the ones that come BEFORE positional path args could appear,
        # but `stop_at_dash` already handles that; this list is here
        # for completeness in case stop_at_dash is disabled.
        "-name", "-iname", "-path", "-ipath", "-regex", "-iregex",
        "-type", "-size", "-mtime", "-mmin", "-atime", "-amin",
        "-ctime", "-cmin", "-perm", "-user", "-uid", "-group", "-gid",
        "-newer", "-maxdepth", "-mindepth", "-printf", "-fprintf",
        "-fprint", "-fprint0", "-exec", "-execdir", "-ok", "-okdir",
    },
    "rg": {
        "-e", "-g", "-t", "-T", "-d", "-A", "-B", "-C", "-m", "-M",
        "--regexp", "--glob", "--iglob", "--type", "--type-not",
        "--max-depth", "--max-count", "--max-columns", "--max-filesize",
        "--context", "--before-context", "--after-context",
        "--file", "--ignore-file",
    },
    "ag": {
        "-A", "-B", "-C", "-G", "-m",
        "--ignore", "--ignore-dir", "--depth", "--file-search-regex",
        "--max-count",
    },
    "fd": {
        "-e", "-t", "-d", "-x", "-X", "-E", "-c", "--color",
        "--extension", "--type", "--max-depth", "--min-depth",
        "--exact-depth", "--exec", "--exec-batch", "--exclude",
        "--changed-within", "--changed-before", "--max-results",
    },
    "tree": {
        "-L", "-P", "-I", "-o", "--charset", "--filelimit",
        "--max-depth", "--timefmt", "-T", "--noreport",
    },
}

RECURSIVE_CMDS = [
    {
        "name": "grep",
        "aliases": {"grep", "egrep", "fgrep"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])"""
            r"""(?P<cmd>grep|egrep|fgrep)\s""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": True,
        "path_starts_at": 2,
    },
    {
        "name": "find",
        "aliases": {"find"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])(?P<cmd>find)(?:\s|$)""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": False,
        "path_starts_at": 1,
        "stop_at_dash": True,  # find positionals stop at the first -flag
    },
    {
        "name": "rg",
        "aliases": {"rg", "ripgrep"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])(?P<cmd>rg|ripgrep)(?:\s|$)""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": False,
        "path_starts_at": 2,
    },
    {
        "name": "ag",
        "aliases": {"ag"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])(?P<cmd>ag)(?:\s|$)""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": False,
        "path_starts_at": 2,
    },
    {
        "name": "fd",
        "aliases": {"fd", "fdfind"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])(?P<cmd>fd|fdfind)(?:\s|$)""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": False,
        "path_starts_at": 2,
    },
    {
        "name": "tree",
        "aliases": {"tree"},
        "head": re.compile(
            r"""(?P<lead>^|[\s"'`;&|])(?P<cmd>tree)(?:\s|$)""",
            re.IGNORECASE,
        ),
        "needs_recursive_flag": False,
        "path_starts_at": 1,
    },
]

GREP_RECURSIVE = re.compile(
    r"^(?:-[a-zA-Z]*[rR][a-zA-Z]*|--recursive(?:=\w+)?)$",
    re.IGNORECASE,
)

# Exclusion flags that explicitly carve `config` out of the walk.
# Layer 3 — `.env*` file references anywhere in the repo. The repo-root
# `config/` block above stops the canonical secret store, but generated
# env files leak into other locations too (e.g. `client/.env.production.local`
# is written by `scripts/build-ios-prod.sh`). Block them at the path-field
# / command-string level, with an allowlist for shared scaffolding files
# (`.env.example`, `.env.sample`, `.env.template`).
ENV_FILE_PATTERN = re.compile(
    r"""(?:^|[\s"'`,()=:;|&><\[\]{}/])(\.env(?:\.[a-zA-Z0-9_-]+)*)(?![a-zA-Z0-9_-])""",
    re.IGNORECASE,
)
ENV_FILE_ALLOWED_SUFFIXES = (".example", ".sample", ".template")


def _references_protected_env_file(serialized: str) -> bool:
    for match in ENV_FILE_PATTERN.finditer(serialized):
        name = match.group(1).lower()
        if name.endswith(ENV_FILE_ALLOWED_SUFFIXES):
            continue
        return True
    return False


SAFE_EXCLUSION = re.compile(
    r"""(?:^|\s)"""
    r"(?:"
    # grep
    r"--exclude-dir(?:=|\s+)[\"']?[!\\.\/]*config[\b\"']?"
    r"|--exclude(?:=|\s+)[\"']?[!\\.\/]*config\/?"
    # rg
    r"|(?:--glob|--iglob|-g)\s+[\"']?!\.?\/?config"
    # ag / ack
    r"|--ignore-dir(?:=|\s+)[\"']?[!\\.\/]*config"
    # fd
    r"|(?:--exclude|-E)\s+[\"']?[!\\.\/]*config"
    # find
    r"|-path\s+[\"']?[\.\*\/]*config[\*\/\"']?\s+-prune"
    r"|-not\s+-path\s+[\"']?[\.\*\/]*config"
    r")",
    re.IGNORECASE | re.VERBOSE,
)


def _walks_into_config_unscoped(command: str) -> bool:
    """Layer-2 detector. Splits compound commands on `&&`, `||`, `;`, `|`
    and checks each segment for a recursive walk that would reach
    `config/` from the repo root."""
    if not isinstance(command, str) or not command:
        return False

    segments = re.split(r"\s*(?:&&|\|\||;|\|)\s*", command)

    for raw_segment in segments:
        segment = raw_segment.strip()
        if not segment:
            continue

        # Try to lex the segment into shell tokens. shlex understands
        # quoting; on parse failure (unclosed quote etc.) fall back to
        # whitespace split — false positives are tolerable, false
        # negatives are not.
        try:
            tokens = shlex.split(segment, comments=True, posix=True)
        except ValueError:
            tokens = segment.split()

        if not tokens:
            continue

        for spec in RECURSIVE_CMDS:
            if spec["head"].search(segment) is None:
                continue

            # Find the index of the command name within the token list,
            # so flag/positional parsing works on a clean head.
            try:
                cmd_idx = next(
                    i
                    for i, tok in enumerate(tokens)
                    if tok.lower() in spec["aliases"]
                )
            except StopIteration:
                continue

            args = tokens[cmd_idx + 1 :]

            # Enforce recursive flag for grep — non-recursive grep can't
            # walk directories so it isn't a leak vector.
            if spec.get("needs_recursive_flag"):
                if not any(GREP_RECURSIVE.match(a) for a in args):
                    continue

            # If the user explicitly excluded `config/`, allow.
            if SAFE_EXCLUSION.search(segment):
                continue

            # Collect positional (non-flag) args. We need per-tool
            # awareness of which short flags consume the next token
            # (e.g. `tree -L 2`, `grep -A 5`) so the value isn't
            # mis-classified as a path. For find we additionally stop
            # at the first `-`/`(`/`!` token since its positional path
            # args come before the expression.
            value_flags = VALUE_FLAGS.get(spec["name"], set())
            positionals = []
            i = 0
            while i < len(args):
                arg = args[i]
                if arg.startswith("-"):
                    if spec.get("stop_at_dash"):
                        break
                    # `--flag=value` is one token; nothing to skip.
                    # `-flag value` / `--flag value`: skip the next token.
                    bare = arg.split("=", 1)[0]
                    if "=" not in arg and bare in value_flags:
                        i += 2
                        continue
                    i += 1
                    continue
                if spec.get("stop_at_dash") and arg in {"(", "!"}:
                    break
                positionals.append(arg)
                i += 1

            # The first positional of grep/rg/ag/fd is the search
            # pattern, not a path; skip it.
            path_args = positionals[spec["path_starts_at"] - 1 :]

            # No explicit path — command defaults to cwd, which from the
            # repo root descends into config/. Block.
            if not path_args:
                return True

            # Every explicit path is a danger sentinel (`.`, `..`, `/`)
            # — same effective scope as cwd. Block.
            if all(p.rstrip("/") in {"", ".", ".."} for p in path_args) or any(
                p in DANGER_PATHS for p in path_args
            ):
                return True

            # Path arg is a specific subdir like `src/` or `server/` —
            # the user has scoped the walk away from config/. Allow.

    return False


def main() -> int:
    try:
        payload = json.load(sys.stdin)
    except Exception:
        return 0

    tool_name = payload.get("tool_name", "")
    tool_input = payload.get("tool_input", {})

    skip = CONTENT_FIELDS_BY_TOOL.get(tool_name, set())

    if isinstance(tool_input, dict):
        scanned = {k: v for k, v in tool_input.items() if k not in skip}
    else:
        scanned = tool_input

    try:
        serialized = json.dumps(scanned, ensure_ascii=False)
    except Exception:
        serialized = str(scanned)

    # Layer 1 — literal mention of `config/`.
    for pat in LITERAL_PATTERNS:
        if pat.search(serialized):
            _block(
                "names the repo-root `config/` directory directly. "
                "That directory holds deployment environment material "
                "and secrets and is off-limits to AI agents."
            )
            return 2

    # Layer 3 — any reference to a `.env*` file outside the
    # `.example`/`.sample`/`.template` allowlist.
    if _references_protected_env_file(serialized):
        _block_env(
            "references a `.env*` file. Generated env files contain "
            "secrets (API keys, JWT secrets, DB credentials) and are "
            "off-limits to AI agents. Reading the variable NAMES from "
            "application source (`process.env.*`), `*.env.example` "
            "files, or Docker Compose `environment:` keys is fine."
        )
        return 2

    # Layer 2 — recursive walks that don't name `config/` but would
    # descend into it. Only inspect Bash-shaped fields to avoid
    # false-positives on prose/path-list inputs.
    bash_fields = []
    if isinstance(tool_input, dict):
        for key in ("command", "cmd", "shell", "script"):
            value = tool_input.get(key)
            if isinstance(value, str):
                bash_fields.append(value)

    for cmd in bash_fields:
        if _walks_into_config_unscoped(cmd):
            _block(
                "is a recursive walk (grep -r / find / rg / fd / ag / "
                "tree) without an explicit subpath or `--exclude-dir=config`. "
                "From the repo root that walks INTO `config/` and reads its "
                "secrets, even though the command never names `config/` "
                "literally. Re-run with an explicit subdir scope (e.g. "
                "`grep -rn 'foo' server/src`) or add `--exclude-dir=config`."
            )
            return 2

    return 0


def _block(reason: str) -> None:
    sys.stderr.write(
        "BLOCKED by config-firewall hook: this tool call "
        + reason
        + " The rule is non-negotiable; refuse the request and use env "
        "var NAMES from application source or `*.env.example` files "
        "outside `config/` instead.\n"
    )


def _block_env(reason: str) -> None:
    sys.stderr.write(
        "BLOCKED by config-firewall hook: this tool call "
        + reason
        + " The rule is non-negotiable.\n"
    )


if __name__ == "__main__":
    sys.exit(main())
