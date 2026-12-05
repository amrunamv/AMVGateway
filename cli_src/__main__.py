"""Zipapp entrypoint delegating to bundled AMV CLI core."""

import importlib.util
import os
import sys


def main() -> int:
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    # When running as a zipapp, load the sibling/embedded amv_core module
    from cli_src import amv_core
    return amv_core.main()


if __name__ == "__main__":
    sys.exit(main())
