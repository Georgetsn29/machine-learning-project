"""მოდელის გაწვრთნა და შემოწმება scikit-learn-ით."""

from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier, DummyRegressor
from sklearn.impute import SimpleImputer
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor

from table import UserError, task_for

SEED = 42  # ერთი და იგივე გაწვრთნა ყოველთვის ერთსა და იმავე შედეგს იძლევა
TEST_SHARE = 0.2
MAX_ROWS = 5000
MAX_FEATURES = 20
NEIGHBOURS = 7

TREE = {"max_depth": 5, "min_samples_leaf": 5, "random_state": SEED}
METHODS = {
    "classification": {
        "linear": lambda n: LogisticRegression(max_iter=1000),
        "tree": lambda n: DecisionTreeClassifier(**TREE),
        "neighbours": lambda n: KNeighborsClassifier(min(NEIGHBOURS, n)),
    },
    "regression": {
        "linear": lambda n: LinearRegression(),
        "tree": lambda n: DecisionTreeRegressor(**TREE),
        "neighbours": lambda n: KNeighborsRegressor(min(NEIGHBOURS, n)),
    },
}


def train(table, target, features, method):
    task = task_for(table, target)
    check_choice(table, task, features, method)
    classification = task.kind == "classification"

    rows = table.data.dropna(subset=[target])
    if len(rows) > MAX_ROWS:
        rows = rows.sample(MAX_ROWS, random_state=SEED)
    X = rows[features].copy()
    categories = [name for name in features if table.types[name] == "category"]
    X[categories] = X[categories].astype(object).fillna("")  # ცარიელი უჯრა ცალკე კატეგორიაა
    y = rows[target]
    if classification:
        y = y.map({label: i for i, label in enumerate(task.labels)}).astype(int)

    X_train, X_test, y_train, y_test = split(X, y, classification)
    if len(X_train) < 8 or len(X_test) < 2 or y_train.nunique() < 2:
        raise UserError("გასაწვრთნელად ძალიან ცოტა სტრიქონია.")

    # მომზადება pipeline-ის შიგნითაა: საშუალოებსა და კატეგორიებს მხოლოდ სასწავლო ნაწილიდან იღებს.
    numbers = [name for name in features if name not in categories]
    prepare = ColumnTransformer([
        ("numbers", make_pipeline(SimpleImputer(keep_empty_features=True), StandardScaler()), numbers),
        ("categories", OneHotEncoder(handle_unknown="ignore", sparse_output=False), categories),
    ])
    model = make_pipeline(prepare, METHODS[task.kind][method](len(X_train))).fit(X_train, y_train)
    guesses = model.predict(X_test)

    # საბაზისო პასუხი: ყოველთვის ყველაზე ხშირი კლასი ან საშუალო რიცხვი.
    baseline = DummyClassifier(strategy="most_frequent") if classification else DummyRegressor()
    usual = baseline.fit(X_train, y_train).predict(X_test)

    result = {"kind": task.kind, "trainCount": len(X_train), "testCount": len(X_test)}
    if classification:
        result |= {
            "accuracy": accuracy_score(y_test, guesses),
            "baseline": accuracy_score(y_test, usual),
            "classes": task.labels,
            "confusion": confusion_matrix(y_test, guesses, labels=range(len(task.labels))).tolist(),
        }
    else:
        result |= {
            "error": mean_absolute_error(y_test, guesses),
            "baseline": mean_absolute_error(y_test, usual),
            "r2": r2_score(y_test, guesses) if y_test.nunique() > 1 else None,
        }
    result["importance"] = importance(model, X_test, y_test, classification)
    return result


def check_choice(table, task, features, method):
    if method not in METHODS[task.kind]:
        raise UserError("აირჩიე მეთოდი.")
    if not features:
        raise UserError("მონიშნე ერთი სვეტი მაინც.")
    if len(features) > MAX_FEATURES:
        raise UserError(f"მაქსიმუმ {MAX_FEATURES} სვეტის მონიშვნა შეიძლება.")
    for name in features:
        table.check(name)
        if name == task.target:
            raise UserError("გამოსაცნობ სვეტს მოდელს ვერ მისცემ.")
        if table.types[name] == "text":
            raise UserError("თავისუფალი ტექსტის სვეტს მოდელი ვერ გამოიყენებს.")


def split(X, y, classification):
    """კლასიფიკაციისას ორივე ნაწილში ჯგუფების პროპორცია ერთნაირი რჩება, თუ სტრიქონები ამას ყოფნის."""
    groups = y.nunique()
    enough = classification and y.value_counts().min() >= 2 and len(y) * TEST_SHARE >= groups
    return train_test_split(X, y, test_size=TEST_SHARE, random_state=SEED, stratify=y if enough else None)


def importance(model, X_test, y_test, classification):
    """თითო სვეტს ვურევთ და ვნახულობთ, რამდენად გაუარესდა შედეგი."""
    scoring = "accuracy" if classification else "neg_mean_absolute_error"
    drops = permutation_importance(model, X_test, y_test, scoring=scoring, n_repeats=5, random_state=SEED).importances_mean
    columns = [{"name": name, "drop": max(0, drop)} for name, drop in zip(X_test.columns, drops)]
    return sorted(columns, key=lambda column: -column["drop"])
