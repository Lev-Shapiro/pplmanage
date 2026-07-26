#!/usr/bin/env python3
"""Build client and server .env files from layered sources."""

import re
import sys
from pathlib import Path

# Matches KEY=VALUE where VALUE is either quoted (single or double, possibly
# spanning multiple lines) or unquoted (single line). The character class
# [^"]* naturally matches across newlines, so multi-line quoted values are
# captured in a single match.
ENV_LINE = re.compile(
    r'^([A-Za-z_][A-Za-z0-9_]*)=("[^"]*"|\'[^\']*\'|[^\n]*)',
    re.MULTILINE,
)


def parse_env(path: Path) -> dict[str, str]:
    """Parse a .env file into a dict, or return {} if the file is missing."""
    if not path.exists():
        print(f"WARNING: {path} not found, skipping.", file=sys.stderr)
        return {}

    result: dict[str, str] = {}
    for key, raw in ENV_LINE.findall(path.read_text()):
        # Strip matching surrounding quotes if present
        if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in ('"', "'"):
            result[key] = raw[1:-1]
        else:
            result[key] = raw
    return result


def template_keys(path: Path) -> list[str]:
    """Return the keys declared in a template file, in file order."""
    keys: list[str] = []
    for line in path.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            keys.append(line)
    return keys


def build_env(out_file: Path, template: Path, sources: list[Path]) -> None:
    """Merge sources (later wins), filter to template keys, write out_file."""
    merged: dict[str, str] = {}
    for source in sources:
        merged.update(parse_env(source))

    out_file.parent.mkdir(parents=True, exist_ok=True)
    with out_file.open("w") as f:
        for key in template_keys(template):
            value = merged.get(key, "")
            if "\n" in value:
                f.write(f'{key}="{value}"\n')
            else:
                f.write(f"{key}={value}\n")

    print(f"  Written: {out_file}")


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("ERROR: profile name is required")

    base = Path("config/examples")
    out_dir = Path("config/profiles") / sys.argv[1]
    override = out_dir / ".env.override"

    print("Building client environment...")
    build_env(
        out_file=out_dir / "client" / ".env",
        template=out_dir / "client" / "template",
        sources=[
            base / ".env.shared",
            base / ".env.client",
            override,
        ],
    )

    print("Building server environment...")
    build_env(
        out_file=out_dir / "server" / ".env",
        template=out_dir / "server" / "template",
        sources=[
            base / ".env.shared",
            base / ".env.infra",
            base / ".env.server",
            override,
        ],
    )
    
    if sys.argv[1] == "dev":
        print("Building E2E environment...")
        build_env(
            out_file=out_dir / "e2e" / ".env",
            template=out_dir / "e2e" / "template",
            sources=[
                base / ".env.shared",
                base / ".env.e2e",
                override,
            ],
        )
    
    print("Building infra environment...")
    build_env(
        out_file=out_dir / "infra" / ".env",
        template=out_dir / "infra" / "template",
        sources=[
            base / ".env.infra",
        ],
    )


if __name__ == "__main__":
    main()