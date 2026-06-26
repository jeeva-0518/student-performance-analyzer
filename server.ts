import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import fs from "fs";

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini AI SDK (lazy initialization guard)
  let ai: GoogleGenAI | null = null;
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && apiKey !== "MY_GEMINI_API_KEY") {
    try {
      ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
      console.log("Gemini AI SDK initialized successfully.");
    } catch (err) {
      console.error("Error initializing Gemini SDK:", err);
    }
  } else {
    console.log("GEMINI_API_KEY environment variable is not configured. Running in local fallback mode.");
  }

  // API Route: Generate AI executive summary report
  app.post("/api/generate-summary", async (req, res) => {
    const { totalStudents, classAverage, strongestSubject, strongestAvg, weakestSubject, weakestAvg, atRiskCount, subjectAverages } = req.body;

    if (!ai) {
      // Elegant fallback report generator when API Key is missing
      const fallbackReport = `
# Executive Classroom Performance Summary

## 📊 Overview
This is an automatically generated analytical report for the student cohort. The overall cohort consists of **${totalStudents} students** achieving a class average of **${classAverage}%**.

## 🔑 Key Curricular Strengths & Weaknesses
- **Strongest Performing Area:** **${strongestSubject}** with a cohort average of **${strongestAvg}%**. This indicates that pedagogical techniques in this area are highly effective and students are mastering the subject material.
- **Weakest Performing Area:** **${weakestSubject}** with a cohort average of **${weakestAvg}%**. This subject requires curricular adjustments, additional learning support, and an evaluation of current teaching methodologies.

## ⚠️ Academic Support Risks
- **Flagged Students:** **${atRiskCount} students** are currently performing below the support threshold (50%). 
- **Recommendation:** Immediate academic intervention is required. It is recommended to schedule focused tutoring sessions, provide secondary tutorial worksheets, and conduct weekly check-ins to monitor their recovery.

## 📋 Recommended Action Plan
1. **Targeted Tutoring:** Launch daily 30-minute support tutorials specifically focusing on **${weakestSubject}**.
2. **Instructional Alignment:** Review the pedagogical syllabus of **${weakestSubject}** to identify challenging sub-topics and reinforce core concepts.
3. **Intervention Tracking:** Schedule an academic progress review in 4 weeks to assess the progress of the flagged students.
      `;
      return res.json({ text: fallbackReport.trim(), isFallback: true });
    }

    try {
      const prompt = `
  You are an expert Educational Analyst and Academic Director. 
  Analyze the following student cohort stats and generate a detailed, professional, and deeply insightful "Executive Classroom Performance Summary Report" in elegant Markdown.

  Classroom Stats:
  - Total Student Count: ${totalStudents}
  - Overall Class Average: ${classAverage}%
  - Strongest Subject: ${strongestSubject} (Average: ${strongestAvg}%)
  - Weakest Subject: ${weakestSubject} (Average: ${weakestAvg}%)
  - Number of Students At Risk (scoring < 50%): ${atRiskCount}
  - All Subject Averages: ${JSON.stringify(subjectAverages)}

  Structure your response with:
  1. Executive Overview: A clear synthesis of overall student mastery and grade health.
  2. Curricular Insight: Comparative analysis of why certain subjects are performing better/worse, and curriculum recommendations.
  3. Risk Mitigation & Intervention: Targeted action plan to support the ${atRiskCount} at-risk students, with realistic timelines.
  4. Strategic Pedagogical Next-Steps: Core academic strategies for teachers.

  Be extremely professional, encouraging, analytical, and structured. Use Markdown headers, bullet points, and bold text. Do not mention any JSON keys.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
      });

      res.json({ text: response.text, isFallback: false });
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      res.status(500).json({ error: "Failed to generate AI report: " + error.message });
    }
  });

  // API Route: Load python project files for our Source Hub
  app.get("/api/project-files", (req, res) => {
    const filesMap: Record<string, string> = {};
    const paths = [
      { key: "analyzer.py", path: "./analyzer.py" },
      { key: "app.py", path: "./app.py" },
      { key: "requirements.txt", path: "./requirements.txt" },
      { key: "sample data.csv", path: "./sample data.csv" },
      { key: "templates/base.html", path: "./templates/base.html" },
      { key: "templates/landing.html", path: "./templates/landing.html" },
      { key: "templates/dashboard.html", path: "./templates/dashboard.html" },
      { key: "static/css/style.css", path: "./static/css/style.css" },
      { key: "static/js/main.js", path: "./static/js/main.js" },
      { key: "static/js/charts.js", path: "./static/js/charts.js" }
    ];

    for (const item of paths) {
      const fullPath = path.resolve(process.cwd(), item.path);
      if (fs.existsSync(fullPath)) {
        filesMap[item.key] = fs.readFileSync(fullPath, "utf-8");
      } else {
        filesMap[item.key] = `# File ${item.key} could not be loaded.`;
      }
    }

    res.json(filesMap);
  });

  // Vite middleware configuration or static client serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
