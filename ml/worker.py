"""Node.js ამ პროგრამას ერთხელ რთავს და დავალებებს stdin-ით უგზავნის.

თითო ხაზი ერთი JSON-ია: {"id", "command", "columns", "rows", "options"}.
პასუხიც ერთი ხაზია: {"id", "result"} ან {"id", "error"}, თუ არჩევანია შესაცვლელი.
"""

import json
import sys
import traceback

import numpy as np

from analysis import analyse
from table import Table, UserError, possible_targets
from training import train

COMMANDS = {"targets": possible_targets, "analyse": analyse, "train": train}


def plain(value):
    if isinstance(value, np.generic):
        return value.item()
    raise TypeError(type(value))


def answer(message):
    try:
        table = Table.from_json(message["columns"], message["rows"])
        return {"result": COMMANDS[message["command"]](table, **message["options"])}
    except UserError as error:
        return {"error": str(error)}
    except Exception:
        traceback.print_exc()
        return {"crash": True}


def main():
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    for line in sys.stdin:
        message = json.loads(line)
        text = json.dumps({"id": message["id"], **answer(message)}, ensure_ascii=False, allow_nan=False, default=plain)
        print(text, flush=True)


if __name__ == "__main__":
    main()
