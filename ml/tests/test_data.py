import unittest
from pathlib import Path

import pandas as pd

from finpath_ml.audit import audit_transactions
from finpath_ml.data import load_user_transactions
from finpath_ml.features import add_event_features, expanding_amount_percentile


class DataPipelineTests(unittest.TestCase):
    def setUp(self):
        self.path = Path(__file__).parent / "fixtures" / "transactions.csv"

    def test_transfer_direction_stays_unknown(self):
        frame = load_user_transactions(self.path, {1})
        self.assertEqual(frame.loc[frame["type"] == "Transfer", "direction"].item(), "unknown")

    def test_audit_counts_rows_and_direction_coverage(self):
        summary, users = audit_transactions(self.path, chunksize=2)
        self.assertEqual(summary.rows, 4)
        self.assertEqual(summary.users, 2)
        self.assertEqual(summary.direction_coverage, 0.75)
        self.assertEqual(users["transaction_count"].sum(), 4)

    def test_expanding_percentile_uses_only_prior_events(self):
        frame = add_event_features(load_user_transactions(self.path, {1}))
        percentiles = expanding_amount_percentile(frame, min_history=2)
        self.assertTrue(pd.isna(percentiles.iloc[0]))
        self.assertTrue(pd.isna(percentiles.iloc[1]))
        self.assertEqual(percentiles.iloc[2], 100.0)


if __name__ == "__main__":
    unittest.main()

