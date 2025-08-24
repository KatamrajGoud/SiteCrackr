import OpenAI from "openai";
import type { WebsiteTestWithIssues } from "@shared/schema";

// Ensure the newest OpenAI model is "gpt-4o", released May 13, 2024.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "",
});

export async function generateAISuggestions(test: WebsiteTestWithIssues): Promise<string> {
  try {
    if (!openai.apiKey) {
      console.warn("OpenAI API key not configured, skipping AI analysis");
      return "AI analysis unavailable: API key not configured";
    }

    const prompt = createAnalysisPrompt(test);

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a website quality assurance expert. Analyze the provided website test results and provide actionable, prioritized recommendations in a professional manner. Focus on the most impactful improvements first."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000,
    });

    const content = response?.choices?.[0]?.message?.content;
    if (!content) {
      return "AI analysis unavailable: Unexpected response format";
    }

    let result: any = {};
    try {
      result = JSON.parse(content);
    } catch (error) {
      return "AI analysis unavailable: Failed to parse AI response";
    }

    return formatAIResponse(result);

  } catch (error) {
    console.error("Error generating AI suggestions:", error);
    return "Failed to generate AI analysis. Please try again later.";
  }
}

function createAnalysisPrompt(test: WebsiteTestWithIssues): string {
  const issuesSummary = test.issues.map(issue =>
    `- ${issue.severity.toUpperCase()}: ${issue.title} (${issue.category})`
  ).join('\n');

  return `
Analyze the following website quality test results and provide actionable recommendations:

Website: ${test.url}
Overall Score: ${test.overallScore}/100
Load Time: ${test.loadTime}s
Issues Found: ${test.issuesFound}

Issues Detected:
${issuesSummary}

Please provide your response in JSON format with the following structure:
{
  "priority_fix": "The most critical issue to address first",
  "performance_tip": "Main performance improvement recommendation",
  "accessibility_note": "Key accessibility improvement",
  "seo_suggestion": "Important SEO enhancement",
  "overall_assessment": "Brief overall assessment and next steps"
}

Keep recommendations specific, actionable, and professional. Focus on impact and feasibility.
  `.trim();
}

function formatAIResponse(result: any): string {
  try {
    const sections = [];

    if (result.priority_fix) {
      sections.push(`**Priority Fix:** ${result.priority_fix}`);
    }

    if (result.performance_tip) {
      sections.push(`**Performance Tip:** ${result.performance_tip}`);
    }

    if (result.accessibility_note) {
      sections.push(`**Accessibility:** ${result.accessibility_note}`);
    }

    if (result.seo_suggestion) {
      sections.push(`**SEO Suggestion:** ${result.seo_suggestion}`);
    }

    if (result.overall_assessment) {
      sections.push(`**Overall Assessment:** ${result.overall_assessment}`);
    }

    return sections.join('\n\n');
  } catch (error) {
    return "AI analysis completed but formatting failed. Please review the issues manually.";
  }
}

export async function generateIssueSpecificSuggestion(
  issue: { title: string; description: string; category: string; severity: string },
  url: string
): Promise<string> {
  try {
    if (!openai.apiKey) {
      return "AI suggestion unavailable: API key not configured";
    }

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a web development expert. Provide a specific, actionable solution for the given website issue. Be concise but thorough."
        },
        {
          role: "user",
          content: `
Website: ${url}
Issue Category: ${issue.category}
Severity: ${issue.severity}
Title: ${issue.title}
Description: ${issue.description}

Provide a specific, actionable solution to fix this issue. Include code examples if relevant.
          `.trim()
        }
      ],
      max_tokens: 300,
    });

    const content = response?.choices?.[0]?.message?.content;
    if (!content) {
      return "Unable to generate suggestion";
    }
    return content;

  } catch (error) {
    console.error("Error generating issue-specific suggestion:", error);
    return "Failed to generate AI suggestion. Please try again later.";
  }
}
