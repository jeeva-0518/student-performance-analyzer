import { Student, CohortMetrics, AtRiskStudent, PerformanceInsights } from "./types";

/**
 * Parses raw CSV text into a list of generic student objects.
 */
export function parseCSV(text: string): { students: any[]; headers: string[] } {
  const lines = text.split(/\r?\n/);
  if (lines.length === 0 || !lines[0]) {
    return { students: [], headers: [] };
  }

  // Parse headers
  const headers = lines[0].split(',').map(h => h.trim());
  const students: any[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const values = line.split(',').map(v => v.trim());
    const studentObj: Record<string, any> = {};

    headers.forEach((header, index) => {
      const val = values[index];
      // Convert to number if numeric, otherwise keep as string
      if (val !== undefined && val !== '') {
        const num = Number(val);
        studentObj[header] = isNaN(num) ? val : num;
      } else {
        studentObj[header] = '';
      }
    });

    students.push(studentObj);
  }

  return { students, headers };
}

/**
 * Infers which columns are numeric subjects and which represents student names.
 */
export function processRawData(studentsRaw: any[], headers: string[]): {
  students: Student[];
  subjects: string[];
  nameColumn: string;
} {
  // Find Name column
  const possibleNames = ['student name', 'name', 'student', 'full name', 'candidate name'];
  let nameColumn = headers.find(h => possibleNames.includes(h.toLowerCase())) || '';
  if (!nameColumn) {
    // Fallback to first column that has string values
    for (const header of headers) {
      if (studentsRaw.some(s => typeof s[header] === 'string')) {
        nameColumn = header;
        break;
      }
    }
  }
  if (!nameColumn) nameColumn = headers[0] || 'Student Name';

  // Find subject columns (numeric, excluding ID columns)
  const excluded = ['id', 'roll no', 'roll_no', 'index', 'name', 'student name', 'grade', 'remarks', 'total', 'average', 'percentage'];
  const subjects = headers.filter(h => {
    if (excluded.includes(h.toLowerCase())) return false;
    // Must be numeric
    return studentsRaw.some(s => typeof s[h] === 'number');
  });

  // Calculate student averages and letter grades
  const students: Student[] = studentsRaw.map(raw => {
    // Subject scores
    let total = 0;
    let count = 0;

    subjects.forEach(sub => {
      const val = Number(raw[sub]);
      if (!isNaN(val)) {
        total += val;
        count++;
      }
    });

    const average = count > 0 ? Math.round((total / count) * 100) / 100 : 0;
    const grade = assignLetterGrade(average);

    return {
      ...raw,
      Name: String(raw[nameColumn] || "Unknown"),
      Average: average,
      Grade: grade
    } as Student;
  });

  return { students, subjects, nameColumn };
}

/**
 * Assigns letter grades based on standard scale.
 */
export function assignLetterGrade(score: number): string {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  if (score >= 50) return 'E';
  return 'F';
}

/**
 * Calculates cohort statistical metrics matching Python analyzer.py exactly.
 */
export function calculateCohortMetrics(
  students: Student[],
  subjects: string[],
  riskThreshold: number = 50
): CohortMetrics {
  const total_students = students.length;
  if (total_students === 0) {
    return {
      total_students: 0,
      class_average: 0,
      subject_averages: {},
      grade_distribution: { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 },
      performance_insights: { weakest: 'N/A', weakest_avg: 0, strongest: 'N/A', strongest_avg: 0 },
      at_risk_students: []
    };
  }

  // Class Average
  const classAvgSum = students.reduce((sum, s) => sum + s.Average, 0);
  const class_average = Math.round((classAvgSum / total_students) * 100) / 100;

  // Subject Averages
  const subject_averages: Record<string, number> = {};
  subjects.forEach(sub => {
    const subSum = students.reduce((sum, s) => sum + Number(s[sub] || 0), 0);
    subject_averages[sub] = Math.round((subSum / total_students) * 100) / 100;
  });

  // Grade Distribution
  const grade_distribution: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, E: 0, F: 0 };
  students.forEach(s => {
    grade_distribution[s.Grade] = (grade_distribution[s.Grade] || 0) + 1;
  });

  // Performance Insights (Strongest/Weakest Subject)
  let strongest = 'N/A';
  let strongest_avg = -1;
  let weakest = 'N/A';
  let weakest_avg = 101;

  Object.entries(subject_averages).forEach(([sub, avg]) => {
    if (avg > strongest_avg) {
      strongest = sub;
      strongest_avg = avg;
    }
    if (avg < weakest_avg) {
      weakest = sub;
      weakest_avg = avg;
    }
  });

  const performance_insights: PerformanceInsights = {
    weakest,
    weakest_avg: weakest_avg === 101 ? 0 : weakest_avg,
    strongest,
    strongest_avg: strongest_avg === -1 ? 0 : strongest_avg
  };

  // At Risk Students
  const at_risk_students: AtRiskStudent[] = students
    .filter(s => s.Average < riskThreshold)
    .map(s => ({
      name: s.Name,
      average: s.Average,
      grade: s.Grade
    }));

  return {
    total_students,
    class_average,
    subject_averages,
    grade_distribution,
    performance_insights,
    at_risk_students
  };
}

/**
 * Returns raw fallback text format for demo
 */
export const SAMPLE_CSV_CONTENT = `Student Name,Mathematics,Science,English,History,Art
Jeeva,88,92,85,78,95
Dasarathan,45,52,48,55,60
Jeevadharshni,95,98,92,88,90
Yahiya,72,68,75,70,82
Abishek,32,40,45,35,50
Bhumika,90,85,88,92,80
Chandra,65,70,68,72,65
Divya,55,50,48,60,55
Eshwar,78,82,80,75,85
Farhan,42,38,40,45,42
Ganesh,82,88,85,90,88
Hari,58,62,60,65,58
Ishwarya,96,94,95,92,98
Janani,70,72,75,70,72
Karthik,38,42,35,40,45
Latha,85,80,82,85,80
Manoj,50,48,52,50,48
Nandhini,92,90,95,88,92
Preethi,75,78,72,80,78
Rajesh,48,50,45,42,48`;
