from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path


def main() -> None:
    root = Path(__file__).resolve().parent
    handler = lambda *args, **kwargs: SimpleHTTPRequestHandler(*args, directory=str(root), **kwargs)
    server = ThreadingHTTPServer(("127.0.0.1", 4173), handler)
    print("Serving Signal Free Radio at http://127.0.0.1:4173")
    server.serve_forever()


if __name__ == "__main__":
    main()
