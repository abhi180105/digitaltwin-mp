"""ML service for predictions and model metrics."""

import json
from pathlib import Path
from typing import List, Dict, Any, Optional

from ml.predict import FlowPredictor
from ml.evaluate import evaluate_model
from ml.preprocess import load_processed

from backend.app.core.config import get_settings


class MLService:
    """Service for ML predictions and model metrics."""

    def __init__(self):
        self._predictor: Optional[FlowPredictor] = None
        self._settings = get_settings()

    @property
    def predictor(self) -> FlowPredictor:
        if self._predictor is None:
            self._predictor = FlowPredictor()
        return self._predictor

    def get_metrics(self) -> Dict[str, Any]:
        """Get ML model evaluation metrics."""
        results_dir = Path(self._settings.project_root) / self._settings.results_dir
        eval_file = results_dir / "evaluation_results.json"
        multi_day_file = results_dir / "multi_day_validation.json"

        models = []
        dataset_info = None
        validation_methodology = "Hold-out test set (20%) from CICIDS2017 Wednesday dataset. Random Forest: supervised, Isolation Forest: unsupervised."

        # Load evaluation results
        if eval_file.exists():
            with open(eval_file) as f:
                models = json.load(f)

        # Load dataset info
        try:
            _, X_test, _, y_test = load_processed()
            dataset_info = {
                "test_samples": int(X_test.shape[0]),
                "features": int(X_test.shape[1]),
                "attack_ratio": float(y_test.mean()),
                "dataset": "CICIDS2017 Wednesday"
            }
        except FileNotFoundError:
            dataset_info = {"note": "Test data not available. Run preprocessing pipeline first."}

        return {
            "models": models,
            "dataset_info": dataset_info,
            "validation_methodology": validation_methodology,
            "available": len(models) > 0
        }

    def predict(self, flows: List[Dict[str, Any]], dst_ip_col: str = "destination_ip", pre_scaled: bool = False) -> Dict[str, Any]:
        """Run batch prediction on flow data."""
        import pandas as pd

        df = pd.DataFrame(flows)

        # Add demo IPs if not present
        if dst_ip_col not in df.columns:
            from ml.predict import add_demo_ips
            df = add_demo_ips(df)

        result = self.predictor.predict_batch(
            df,
            state_manager=None,
            dst_ip_col=dst_ip_col,
            pre_scaled=pre_scaled
        )

        predictions = []
        attack_count = 0
        normal_count = 0

        for idx, row in result.iterrows():
            pred = row["prediction"]
            if pred == "ATTACK":
                attack_count += 1
            else:
                normal_count += 1

            predictions.append({
                "flow_index": int(idx),
                "destination_ip": row.get("destination_ip", ""),
                "prediction": pred,
                "risk_score": float(row["risk_score"]),
                "confidence": float(row["confidence"]),
                "device_id": row.get("device_id")
            })

        return {
            "predictions": predictions,
            "total": len(predictions),
            "attack_count": attack_count,
            "normal_count": normal_count
        }

    def evaluate(self) -> Dict[str, Any]:
        """Re-evaluate models on test data."""
        try:
            _, X_test, _, y_test = load_processed()
        except FileNotFoundError:
            return {
                "models": [],
                "dataset_info": None,
                "validation_methodology": None,
                "available": False,
                "error": "Test data not found. Run preprocessing pipeline first."
            }

        models = []

        # Random Forest
        try:
            import joblib
            from pathlib import Path
            models_dir = Path(self._settings.project_root) / self._settings.models_dir
            rf = joblib.load(models_dir / "random_forest.joblib")
            from ml.evaluate import evaluate_model
            m = evaluate_model("Random Forest", rf, X_test, y_test, model_type="supervised")
            models.append(m)
        except FileNotFoundError:
            pass

        # Isolation Forest
        try:
            iso = joblib.load(models_dir / "isolation_forest.joblib")
            m = evaluate_model("Isolation Forest (unsupervised)", iso, X_test, y_test, model_type="unsupervised")
            models.append(m)
        except FileNotFoundError:
            pass

        return {
            "models": models,
            "dataset_info": {
                "test_samples": int(X_test.shape[0]),
                "features": int(X_test.shape[1]),
                "attack_ratio": float(y_test.mean())
            },
            "validation_methodology": "Hold-out test set (20%) from CICIDS2017 Wednesday dataset.",
            "available": len(models) > 0
        }