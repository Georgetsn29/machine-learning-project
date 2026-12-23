"""მონაცემების ანალიზი: განაწილება, ჯგუფების საშუალოები, კავშირი პასუხთან."""

import numpy as np

from table import task_for

BINS = 16
MAX_POINTS = 600


def analyse(table, target, x=None, y=None):
    task = task_for(table, target)
    known = table.data.dropna(subset=[target])
    columns = [describe_column(table, known, name, task) for name in table.types if name != target]

    numbers = [column for column in columns if "histogram" in column]
    best = [column["name"] for column in sorted(numbers, key=lambda c: (c["leak"], -c["strength"]))]
    if table.types.get(x) != "number":
        x = best[0] if best else None
    if table.types.get(y) != "number":
        y = target if task.kind == "regression" else next((name for name in best if name != x), None)

    return {
        "target": target,
        "kind": task.kind,
        "classes": [{"value": value, "count": count} for value, count in task.classes],
        "columns": columns,
        "chart": {"x": x, "y": y, "points": chart_points(known, task, x, y)} if x and y else None,
    }


def describe_column(table, known, name, task):
    is_number = table.types[name] == "number"
    column = {"name": name, "type": table.types[name], "missing": int(table.data[name].isna().sum()), "leak": False}
    rows = known.dropna(subset=[name])
    if rows.empty:
        return column

    values = rows[name]
    if task.kind == "classification":
        groups = [values[rows[task.target] == label] for label in task.labels]
        if table.types[name] != "text":
            column["leak"] = gives_away_class(groups, is_number)
        if is_number:
            column["groupMeans"] = [group.mean() if len(group) else None for group in groups]
            column["strength"] = group_strength(values, groups)
    elif is_number:
        column["strength"] = squared_correlation(values, rows[task.target])
        column["leak"] = column["strength"] > 0.999

    if is_number:
        counts, _ = np.histogram(values, bins=BINS)
        column |= {"mean": values.mean(), "min": values.min(), "max": values.max(), "histogram": counts.tolist()}
    else:
        column["distinct"] = values.nunique()
    return column


def group_strength(values, groups):
    """გაფანტულობის რა ნაწილს ხსნის ჯგუფები: 0 = არაფერს, 1 = სრულად."""
    total = ((values - values.mean()) ** 2).sum()
    between = sum(len(group) * (group.mean() - values.mean()) ** 2 for group in groups if len(group))
    return between / total if total else 0


def squared_correlation(a, b):
    return a.corr(b) ** 2 if a.nunique() > 1 and b.nunique() > 1 else 0


def gives_away_class(groups, is_number):
    """მონაცემთა გაჟონვა (data leakage): სვეტი პასუხს მარტოც ამხელს.

    რიცხვებში თითოეულ ჯგუფს საკუთარი, ცალკე შუალედი აქვს; კატეგორიებში ყოველი
    მნიშვნელობა მხოლოდ ერთ ჯგუფში გვხვდება.
    """
    filled = [group for group in groups if len(group)]
    if len(filled) < 2:
        return False
    if is_number:
        ranges = sorted((group.min(), group.max()) for group in filled)
        return all(low > previous for (low, _), (_, previous) in zip(ranges[1:], ranges))
    seen = [value for group in filled for value in group.unique()]
    return len(seen) == len(set(seen))


def chart_points(known, task, x, y):
    rows = known.dropna(subset=list({x, y}))
    if len(rows) > MAX_POINTS:
        rows = rows.iloc[np.linspace(0, len(rows) - 1, MAX_POINTS).astype(int)]
    group = rows[task.target].map({label: i for i, label in enumerate(task.labels)}) if task.classes else [0] * len(rows)
    return [[a, b, int(g)] for a, b, g in zip(rows[x], rows[y], group)]
