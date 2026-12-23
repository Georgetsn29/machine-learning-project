"""შიდა სერვისი: Node.js აგზავნის ცხრილსა და დავალებას, პასუხად კი შედეგს იღებს."""

import gzip
import json
import os

import numpy as np
from flask import Flask, Response, request

from analysis import analyse
from table import Table, UserError, possible_targets
from training import train

app = Flask(__name__)


def plain(value):
    if isinstance(value, np.generic):
        return value.item()
    raise TypeError(type(value))


def answer(value, status=200):
    text = json.dumps(value, ensure_ascii=False, allow_nan=False, default=plain)
    return Response(text, status, mimetype="application/json")


def run(task):
    message = json.loads(gzip.decompress(request.get_data()))
    table = Table.from_json(message["columns"], message["rows"])
    return answer(task(table, **message["options"]))


@app.errorhandler(UserError)
def refuse(error):
    return answer({"error": str(error)}, 400)


@app.get("/")
def health():
    return answer("ok")


@app.post("/targets")
def targets_route():
    return run(possible_targets)


@app.post("/analyse")
def analyse_route():
    return run(analyse)


@app.post("/train")
def train_route():
    return run(train)


if __name__ == "__main__":
    app.run("127.0.0.1", int(os.environ.get("ML_PORT", 5000)))
