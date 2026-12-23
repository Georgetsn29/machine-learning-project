"""ცხრილი და ამოცანის ტიპი: კლასიფიკაცია თუ რეგრესია."""

from collections import Counter
from dataclasses import dataclass, field

import pandas as pd


class UserError(Exception):
    """შეცდომა, რომელიც მომხმარებელს უნდა ვაჩვენოთ."""


@dataclass
class Table:
    data: pd.DataFrame
    types: dict[str, str]  # number, category ან text

    @classmethod
    def from_json(cls, columns, rows):
        names = [column["name"] for column in columns]
        types = {column["name"]: column["type"] for column in columns}
        data = pd.DataFrame(rows, columns=names, dtype=object)
        for name, kind in types.items():
            if kind == "number":
                data[name] = data[name].astype(float)
        return cls(data, types)

    def check(self, name):
        if name not in self.types:
            raise UserError("ასეთი სვეტი ცხრილში არ არის.")


@dataclass
class Task:
    target: str
    kind: str  # classification ან regression
    classes: list = field(default_factory=list)  # [(მნიშვნელობა, რაოდენობა)], ხშირიდან იშვიათისკენ

    @property
    def labels(self):
        return [value for value, _ in self.classes]


def task_for(table, target):
    """რამდენიმე პასუხიდან ერთის გამოცნობა კლასიფიკაციაა, რიცხვის გამოცნობა კი რეგრესია."""
    table.check(target)
    if table.types[target] == "text":
        raise UserError("ამ სვეტში ძალიან ბევრი განსხვავებული ტექსტია, მოდელი ვერ გამოიცნობს.")

    counts = Counter(table.data[target].dropna())
    if len(counts) < 2:
        raise UserError("ამ სვეტში ყველა მნიშვნელობა ერთნაირია, გამოსაცნობი არაფერია.")
    if table.types[target] == "number" and len(counts) > 5:
        return Task(target, "regression")
    return Task(target, "classification", counts.most_common())


def possible_targets(table):
    names = []
    for name in table.types:
        try:
            task_for(table, name)
            names.append(name)
        except UserError:
            pass
    return names
