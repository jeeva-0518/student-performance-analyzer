export interface Student {
  [key: string]: string | number;
  Name: string;
  Average: number;
  Grade: string;
}

export interface AtRiskStudent {
  name: string;
  average: number;
  grade: string;
}

export interface PerformanceInsights {
  weakest: string;
  weakest_avg: number;
  strongest: string;
  strongest_avg: number;
}

export interface CohortMetrics {
  total_students: number;
  class_average: number;
  subject_averages: Record<string, number>;
  grade_distribution: Record<string, number>;
  performance_insights: PerformanceInsights;
  at_risk_students: AtRiskStudent[];
}

export interface ProjectFile {
  name: string;
  path: string;
  type: 'python' | 'html' | 'css' | 'js' | 'text' | 'csv';
  icon: string;
  content?: string;
}
