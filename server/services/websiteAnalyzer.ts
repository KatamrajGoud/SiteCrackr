import { storage } from "../storage";
import { generateAISuggestions } from "./aiAnalyzer";
import * as https from 'https';
import * as http from 'http';
import { URL } from 'url';

interface AnalysisResult {
  overallScore: number;
  issuesFound: number;
  loadTime: number;
  pagesScanned: number;
  issues: Array<{
    category: string;
    severity: string;
    title: string;
    description: string;
    location: string;
  }>;
}

export async function analyzeWebsite(testId: string, url: string, testType: string): Promise<void> {
  try {
    // Update test status to running
    await storage.updateWebsiteTest(testId, { status: 'running' });

    const results = await performAnalysis(url, testType);
    
    // Update test with results
    await storage.updateWebsiteTest(testId, {
      status: 'completed',
      overallScore: results.overallScore,
      issuesFound: results.issuesFound,
      loadTime: results.loadTime.toString(),
      pagesScanned: results.pagesScanned,
      completedAt: new Date(),
    });

    // Create issues
    for (const issue of results.issues) {
      const createdIssue = await storage.createTestIssue({
        testId,
        category: issue.category,
        severity: issue.severity,
        title: issue.title,
        description: issue.description,
        location: issue.location,
      });

      // Generate AI suggestion for each issue
      try {
        const aiSuggestion = await generateAISuggestions({
          issues: [createdIssue],
          url,
        } as any);
        
        if (aiSuggestion) {
          await storage.updateTestIssue(createdIssue.id, {
            aiSuggestion: aiSuggestion.substring(0, 1000), // Limit length
          });
        }
      } catch (error) {
        console.error(`Failed to generate AI suggestion for issue ${createdIssue.id}:`, error);
      }
    }

  } catch (error) {
    console.error(`Analysis failed for test ${testId}:`, error);
    await storage.updateWebsiteTest(testId, { 
      status: 'failed',
      completedAt: new Date(),
    });
  }
}

async function performAnalysis(url: string, testType: string): Promise<AnalysisResult> {
  const results: AnalysisResult = {
    overallScore: 0,
    issuesFound: 0,
    loadTime: 0,
    pagesScanned: 1,
    issues: [],
  };

  // Validate URL
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch (error) {
    throw new Error('Invalid URL provided');
  }

  // Check if URL is accessible
  const { accessible, loadTime, statusCode, error } = await checkUrlAccessibility(url);
  results.loadTime = loadTime;

  if (!accessible) {
    results.issues.push({
      category: 'broken-link',
      severity: 'critical',
      title: 'Website not accessible',
      description: `Website returns ${statusCode || 'connection error'}: ${error}`,
      location: url,
    });
    results.issuesFound = 1;
    results.overallScore = 0;
    return results;
  }

  // Performance analysis
  if (loadTime > 3) {
    results.issues.push({
      category: 'performance',
      severity: loadTime > 5 ? 'high' : 'medium',
      title: 'Slow page load time',
      description: `Page loads in ${loadTime.toFixed(2)}s, which is above recommended 3s threshold`,
      location: url,
    });
  }

  // Basic accessibility checks (simplified)
  if (testType === 'comprehensive' || testType === 'accessibility') {
    try {
      const content = await fetchPageContent(url);
      const accessibilityIssues = performBasicAccessibilityCheck(content, url);
      results.issues.push(...accessibilityIssues);
    } catch (error) {
      console.error('Failed to fetch page content for accessibility check:', error);
    }
  }

  // Check for broken links (simplified)
  if (testType === 'comprehensive' || testType === 'basic') {
    try {
      const content = await fetchPageContent(url);
      const brokenLinks = await checkBrokenLinks(content, parsedUrl);
      results.issues.push(...brokenLinks);
    } catch (error) {
      console.error('Failed to check broken links:', error);
    }
  }

  results.issuesFound = results.issues.length;
  results.overallScore = calculateOverallScore(results.issues);

  return results;
}

async function checkUrlAccessibility(url: string): Promise<{
  accessible: boolean;
  loadTime: number;
  statusCode?: number;
  error?: string;
}> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    const parsedUrl = new URL(url);
    const isHttps = parsedUrl.protocol === 'https:';
    const client = isHttps ? https : http;

    const req = client.get(url, (res) => {
      const loadTime = (Date.now() - startTime) / 1000;
      resolve({
        accessible: res.statusCode !== undefined && res.statusCode < 400,
        loadTime,
        statusCode: res.statusCode,
      });
      res.destroy();
    });

    req.on('error', (error) => {
      const loadTime = (Date.now() - startTime) / 1000;
      resolve({
        accessible: false,
        loadTime,
        error: error.message,
      });
    });

    req.setTimeout(10000, () => {
      req.destroy();
      resolve({
        accessible: false,
        loadTime: 10,
        error: 'Request timeout',
      });
    });
  });
}

async function fetchPageContent(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const parsedUrl = new URL(url);
    const isHttps = parsedUrl.protocol === 'https:';
    const client = isHttps ? https : http;

    const req = client.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        resolve(data);
      });
    });

    req.on('error', reject);
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
  });
}

function performBasicAccessibilityCheck(content: string, url: string): Array<{
  category: string;
  severity: string;
  title: string;
  description: string;
  location: string;
}> {
  const issues = [];

  // Check for missing alt text
  const imgTagsWithoutAlt = content.match(/<img(?![^>]*alt=)[^>]*>/gi);
  if (imgTagsWithoutAlt && imgTagsWithoutAlt.length > 0) {
    issues.push({
      category: 'accessibility',
      severity: 'medium',
      title: 'Missing alt text on images',
      description: `${imgTagsWithoutAlt.length} images lack descriptive alt text for screen readers`,
      location: url,
    });
  }

  // Check for missing page title
  if (!content.match(/<title[^>]*>[\s\S]*?<\/title>/i)) {
    issues.push({
      category: 'accessibility',
      severity: 'high',
      title: 'Missing page title',
      description: 'Page lacks a title tag, which is important for screen readers and SEO',
      location: url,
    });
  }

  // Check for missing meta description
  if (!content.match(/<meta[^>]*name=["']description["'][^>]*>/i)) {
    issues.push({
      category: 'seo',
      severity: 'medium',
      title: 'Missing meta description',
      description: 'Page lacks a meta description, which affects SEO and social sharing',
      location: url,
    });
  }

  return issues;
}

async function checkBrokenLinks(content: string, baseUrl: URL): Promise<Array<{
  category: string;
  severity: string;
  title: string;
  description: string;
  location: string;
}>> {
  const issues: Array<{
    category: string;
    severity: string;
    title: string;
    description: string;
    location: string;
  }> = [];
  const linkMatches = content.match(/href=["']([^"']+)["']/gi);
  
  if (!linkMatches) return issues;

  // Limit to first 10 links to avoid overwhelming the analysis
  const linksToCheck = linkMatches.slice(0, 10);
  
  for (const linkMatch of linksToCheck) {
    const href = linkMatch.replace(/href=["']([^"']+)["']/i, '$1');
    
    // Skip relative links, mailto, tel, and javascript links
    if (href.startsWith('#') || href.startsWith('mailto:') || 
        href.startsWith('tel:') || href.startsWith('javascript:') ||
        href.startsWith('/')) {
      continue;
    }

    try {
      const fullUrl = href.startsWith('http') ? href : new URL(href, baseUrl).toString();
      const { accessible } = await checkUrlAccessibility(fullUrl);
      
      if (!accessible) {
        issues.push({
          category: 'broken-link',
          severity: 'high',
          title: 'Broken external link detected',
          description: `Link to ${fullUrl} is not accessible`,
          location: baseUrl.toString(),
        });
      }
    } catch (error) {
      // Skip invalid URLs
      continue;
    }
  }

  return issues;
}

function calculateOverallScore(issues: Array<{ severity: string }>): number {
  let score = 100;
  
  for (const issue of issues) {
    switch (issue.severity) {
      case 'critical':
        score -= 25;
        break;
      case 'high':
        score -= 15;
        break;
      case 'medium':
        score -= 8;
        break;
      case 'low':
        score -= 3;
        break;
    }
  }

  return Math.max(0, score);
}
