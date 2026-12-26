"""Exercise the deployed file in a local Chromium browser, no external service."""
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import os
import shutil
import subprocess

ROOT = Path(__file__).parent.resolve()


@contextmanager
def site():
    handler = partial(SimpleHTTPRequestHandler, directory=ROOT)
    with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/tests/check.html'
        finally:
            server.shutdown()
            thread.join()


def main():
    browser = os.getenv('CHROME') or next((exe for name in
        ('google-chrome', 'chromium', 'chromium-browser', 'chrome', 'msedge')
        if (exe := shutil.which(name))), None)
    if not browser:
        raise SystemExit('Set CHROME to a Chromium-based browser executable.')
    with TemporaryDirectory() as tmp, site() as url:
        result = subprocess.run([
            browser, '--headless', '--disable-gpu', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader', '--disable-background-networking',
            '--no-first-run', '--user-data-dir='+tmp, '--dump-dom', url
        ], timeout=240, capture_output=True, encoding='utf-8')
        status = result.stdout.partition('<output>')[2].partition('</output>')[0]
        if result.returncode or not status.startswith('PASS'):
            raise SystemExit(status or result.stderr[-500:] or 'No test output.')
        print(status)


if __name__ == '__main__':
    main()
