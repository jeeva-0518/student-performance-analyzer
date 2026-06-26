import os
from typing import Any, Dict, List

import pandas as pd


class StudentAnalyzer:
    def __init__(self, filepath: str):
        self.filepath = filepath
        self.df = self._load_data()
        self.name_col = self._detect_name_column()
        self.subject_cols: List[str] = []
        self._prepare_data()

    def _load_data(self) -> pd.DataFrame:
        ext = os.path.splitext(self.filepath)[1].lower()
        if ext == '.csv':
            return pd.read_csv(self.filepath)
        if ext in {'.xlsx', '.xls'}:
            return pd.read_excel(self.filepath)
        raise ValueError('Unsupported file format. Please upload a CSV, XLS, or XLSX file.')

    def _detect_name_column(self) -> str:
        columns = [str(col).strip() for col in self.df.columns]
        for col in columns:
            normalized = col.lower().replace('_', ' ').replace('-', ' ')
            if normalized in {'student name', 'name', 'student'}:
                return col
        if columns:
            return columns[0]
        raise ValueError('The uploaded file does not contain a recognizable student name column.')

    def _prepare_data(self) -> None:
        if self.name_col not in self.df.columns:
            raise ValueError('The uploaded file is missing the student name column.')

        self.df = self.df.copy()
        self.df.rename(columns={self.name_col: 'Name'}, inplace=True)
        self.name_col = 'Name'

        subject_cols: List[str] = []
        for col in self.df.columns:
            if col == self.name_col:
                continue
            try:
                numeric_series = pd.to_numeric(self.df[col], errors='coerce')
            except Exception:
                numeric_series = pd.Series([pd.NA] * len(self.df), index=self.df.index)

            if numeric_series.notna().sum() > 0:
                subject_cols.append(col)

        if not subject_cols:
            raise ValueError('No numeric subject score columns were found in the uploaded file.')

        self.subject_cols = subject_cols
        for col in self.subject_cols:
            self.df[col] = pd.to_numeric(self.df[col], errors='coerce')

        self.df['Average'] = self.df[self.subject_cols].mean(axis=1, skipna=True).round(2)
        self.df['Grade'] = self.df['Average'].apply(self._grade_for_average)

    @staticmethod
    def _grade_for_average(avg: float) -> str:
        if avg >= 85:
            return 'A'
        if avg >= 70:
            return 'B'
        if avg >= 55:
            return 'C'
        if avg >= 40:
            return 'D'
        if avg >= 25:
            return 'E'
        return 'F'

    def calculate_metrics(self) -> Dict[str, Any]:
        subject_averages = {col: round(float(self.df[col].mean()), 2) for col in self.subject_cols}
        grade_distribution = {
            grade: int((self.df['Grade'] == grade).sum())
            for grade in ['A', 'B', 'C', 'D', 'E', 'F']
        }

        at_risk_students = []
        for _, row in self.df.iterrows():
            if float(row['Average']) < 50:
                at_risk_students.append({
                    'name': row['Name'],
                    'average': round(float(row['Average']), 2),
                    'grade': row['Grade'],
                })

        strongest_subject = max(subject_averages, key=subject_averages.get)
        weakest_subject = min(subject_averages, key=subject_averages.get)

        return {
            'total_students': int(len(self.df)),
            'class_average': round(float(self.df['Average'].mean()), 2),
            'performance_insights': {
                'strongest': strongest_subject,
                'strongest_avg': subject_averages[strongest_subject],
                'weakest': weakest_subject,
            },
            'at_risk_students': at_risk_students,
            'grade_distribution': grade_distribution,
            'subject_averages': subject_averages,
        }

    def get_full_results(self) -> List[Dict[str, Any]]:
        results = []
        for _, row in self.df.iterrows():
            student_row: Dict[str, Any] = {'Name': row['Name']}
            for col in self.subject_cols:
                value = row[col]
                if pd.isna(value):
                    student_row[col] = ''
                else:
                    student_row[col] = int(value) if float(value).is_integer() else round(float(value), 2)
            student_row['Average'] = f"{float(row['Average']):.2f}"
            student_row['Grade'] = row['Grade']
            results.append(student_row)
        return results
