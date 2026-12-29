"""Serve the SIMUUU website locally and open its existing homepage."""

import io
import json
import re
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote


PROJECT = Path(__file__).resolve().parent.parent
WEB = PROJECT / "web"
DATA = PROJECT / "data"
SCENARIOS = DATA / "scenarios"
DATA_FILES = {f"/data/{name}": DATA / name for name in (
    "items.json", "dialogues.json", "characters.json",
)}
CLIP = re.compile(
    r"/audio/(?:original|scenarios/[0-9a-f]{32})/"
    r"(?:player|[0-9a-f]{64})/[0-9a-f]{64}\.wav"
)


def scenario_files():
    for path in sorted(SCENARIOS.glob("*.json")):
        if path.is_symlink() or not path.is_file():
            continue
        try:
            content = json.loads(path.read_text(encoding="utf-8-sig"))
        except (OSError, ValueError):
            continue
        if isinstance(content, dict):
            if not any(isinstance(content.get(key), list) for key in ("people", "questions")):
                continue
        elif not isinstance(content, list):
            continue
        yield path, content


class WebHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB), **kwargs)

    def send_head(self):
        if self.path.split("?", 1)[0] != "/local-scenarios":
            return super().send_head()
        if not SCENARIOS.is_dir():
            self.send_error(404)
            return None
        entries = [
            {"id": f"project:{path.stem}",
             "name": (content.get("name") if isinstance(content, dict) else None) or path.stem}
            for path, content in scenario_files()
        ]
        body = json.dumps(entries, ensure_ascii=False).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        return io.BytesIO(body)

    def translate_path(self, path):
        route = unquote(path.split("?", 1)[0])
        if route == "/":
            return str(WEB / "home.html")
        if route in DATA_FILES:
            return str(DATA_FILES[route])
        if re.fullmatch(r"/data/scenarios/(?:CH/)?[^/]+\.json", route):
            target = DATA / route.removeprefix("/data/")
            if target.resolve() == target and target.is_file():
                return str(target)
        if CLIP.fullmatch(route):
            target = DATA / route.lstrip("/")
            if target.resolve() == target and target.is_file():
                return str(target)
        return super().translate_path(path)


def main():
    with ThreadingHTTPServer(("127.0.0.1", 0), WebHandler) as server:
        url = f"http://127.0.0.1:{server.server_port}/home.html"
        print(f"SIMUUU：{url}\n使用期間請保留此終端機視窗。", flush=True)
        try:
            webbrowser.open(url)
        except webbrowser.Error:
            pass
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
