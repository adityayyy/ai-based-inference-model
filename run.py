"""Start the whole project: JSON API + Next.js frontend. Run: python run.py

Ctrl+C stops both. The frontend dev server needs Node.js 18+ and
`npm install` once inside web/.
"""

import argparse
import os
import shutil
import socket
import subprocess
import sys
import time
import webbrowser
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB_PORT = 3000


def port_in_use(port):
    """True when something is already listening on localhost:port."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        return sock.connect_ex(("127.0.0.1", port)) == 0


def npm_command():
    """Return the argv that launches npm on this platform."""
    npm = shutil.which("npm")
    if not npm:
        raise SystemExit("npm was not found - install Node.js 18+ to run the frontend.")
    if os.name == "nt":
        # .cmd shims cannot be started directly; go through the shell.
        return ["cmd", "/c", "npm"]
    return [npm]


def main():
    parser = argparse.ArgumentParser(description="Run the inference-rules project")
    parser.add_argument("--port", type=int, default=8765, help="API server port")
    parser.add_argument(
        "--no-browser", action="store_true", help="do not open the site"
    )
    args = parser.parse_args()

    npm = npm_command()
    if not (ROOT / "web" / "node_modules").is_dir():
        raise SystemExit(
            "web/node_modules is missing - run: cd web && npm install"
        )
    for port, what in ((args.port, "API"), (WEB_PORT, "frontend")):
        if port_in_use(port):
            raise SystemExit(
                f"Port {port} ({what}) is already in use - stop the other "
                "instance first (or pass --port for the API)."
            )

    procs = []
    try:
        procs.append(
            subprocess.Popen(
                [sys.executable, str(ROOT / "webui.py"), "--port", str(args.port)],
                cwd=ROOT,
            )
        )
        time.sleep(1)
        procs.append(
            subprocess.Popen([*npm, "run", "dev"], cwd=ROOT / "web")
        )

        url = f"http://localhost:{WEB_PORT}"
        print(f"\n  Site: {url}")
        print(f"  API:  http://127.0.0.1:{args.port}")
        print("  Press Ctrl+C to stop.\n")
        if not args.no_browser:
            time.sleep(4)
            webbrowser.open(url)

        while all(p.poll() is None for p in procs):
            time.sleep(0.3)
    except KeyboardInterrupt:
        pass
    finally:
        for p in procs:
            if p.poll() is None:
                p.terminate()
        for p in procs:
            try:
                p.wait(timeout=5)
            except subprocess.TimeoutExpired:
                p.kill()
        print("\nStopped.")


if __name__ == "__main__":
    main()
