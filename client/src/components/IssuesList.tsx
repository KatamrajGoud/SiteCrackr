import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import BugReportModal from "./BugReportModal";
import { ChevronDown, ChevronRight, Download, Bot, Bug } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Issue {
  id: string;
  category: string;
  severity: string;
  title: string;
  description: string;
  location: string;
  aiSuggestion?: string;
}

interface IssuesListProps {
  issues: Issue[];
  testId: string;
}

export default function IssuesList({ issues, testId }: IssuesListProps) {
  const [expandedIssues, setExpandedIssues] = useState<Set<string>>(new Set());
  const [bugReportModal, setBugReportModal] = useState<{
    isOpen: boolean;
    issue?: Issue;
  }>({ isOpen: false });
  const [aiAnalysis, setAiAnalysis] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const aiAnalysisMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/tests/${testId}/ai-analysis`);
      return response.json();
    },
    onSuccess: (data) => {
      setAiAnalysis(data.analysis);
      toast({
        title: "AI Analysis Complete",
        description: "Detailed analysis has been generated.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to generate AI analysis.",
        variant: "destructive",
      });
    },
  });

  const toggleIssueExpansion = (issueId: string) => {
    const newExpanded = new Set(expandedIssues);
    if (newExpanded.has(issueId)) {
      newExpanded.delete(issueId);
    } else {
      newExpanded.add(issueId);
    }
    setExpandedIssues(newExpanded);
  };

  const getSeverityBadge = (severity: string) => {
    const severityConfig = {
      critical: { color: 'bg-red-100 text-red-800', label: 'Critical' },
      high: { color: 'bg-orange-100 text-orange-800', label: 'High' },
      medium: { color: 'bg-yellow-100 text-yellow-800', label: 'Medium' },
      low: { color: 'bg-green-100 text-green-800', label: 'Low' },
    };
    
    const config = severityConfig[severity as keyof typeof severityConfig] || 
                   { color: 'bg-gray-100 text-gray-800', label: severity };
    
    return <Badge className={config.color}>{config.label}</Badge>;
  };

  const getCategoryStats = () => {
    const stats = issues.reduce((acc, issue) => {
      acc[issue.category] = (acc[issue.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(stats).map(([category, count]) => ({
      category: category.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
      count,
      color: getCategoryColor(category),
    }));
  };

  const getCategoryColor = (category: string) => {
    const colors = {
      'broken-link': 'bg-red-100 text-red-800',
      'performance': 'bg-amber-100 text-amber-800',
      'accessibility': 'bg-yellow-100 text-yellow-800',
      'seo': 'bg-blue-100 text-blue-800',
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const handleExportReport = () => {
    const reportData = {
      testId,
      issues,
      generatedAt: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json',
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sitecrackr-report-${testId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast({
      title: "Report Exported",
      description: "Test report has been downloaded.",
    });
  };

  if (!issues || issues.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <div className="text-green-500 text-6xl mb-4">🎉</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No Issues Found!</h3>
            <p className="text-gray-600">Your website passed all quality checks.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Test Results Overview</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportReport}
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {getCategoryStats().map(({ category, count, color }) => (
              <div key={category} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-lg font-bold text-gray-900">{count}</div>
                <div className="text-sm text-gray-600">{category}</div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            {getCategoryStats().map(({ category, count, color }) => (
              <div key={category} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-3 h-3 rounded-full bg-gray-400"></div>
                  <div>
                    <h4 className="font-medium text-gray-900">{category}</h4>
                    <p className="text-sm text-gray-600">{count} issues detected</p>
                  </div>
                </div>
                <Badge className={color}>
                  {count} {count === 1 ? 'Issue' : 'Issues'}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Detailed Issues</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => aiAnalysisMutation.mutate()}
              disabled={aiAnalysisMutation.isPending}
            >
              {aiAnalysisMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <Bot className="w-4 h-4 mr-2" />
                  Get AI Analysis
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {aiAnalysis && (
            <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
              <div className="flex items-start space-x-2">
                <Bot className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h5 className="font-medium text-blue-900 mb-2">AI Analysis</h5>
                  <div className="text-sm text-blue-800 whitespace-pre-line">
                    {aiAnalysis}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {issues.map((issue) => (
              <div key={issue.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-2">
                      {getSeverityBadge(issue.severity)}
                      <h4 className="font-medium text-gray-900">{issue.title}</h4>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{issue.description}</p>
                    <div className="text-xs text-gray-500 font-mono bg-gray-50 p-2 rounded">
                      Found on: {issue.location}
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setBugReportModal({ isOpen: true, issue })}
                    >
                      <Bug className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleIssueExpansion(issue.id)}
                    >
                      {expandedIssues.has(issue.id) ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>
                
                {/* AI Suggestion (expandable) */}
                {expandedIssues.has(issue.id) && issue.aiSuggestion && (
                  <div className="mt-4 p-4 bg-blue-50 border-l-4 border-blue-400 rounded-r-lg">
                    <div className="flex items-start space-x-2">
                      <Bot className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <h5 className="font-medium text-blue-900 mb-2">AI Suggestion</h5>
                        <p className="text-sm text-blue-800 whitespace-pre-line">
                          {issue.aiSuggestion}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <BugReportModal
        isOpen={bugReportModal.isOpen}
        issue={bugReportModal.issue}
        testId={testId}
        onClose={() => setBugReportModal({ isOpen: false })}
      />
    </>
  );
}
