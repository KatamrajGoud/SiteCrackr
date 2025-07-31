import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { FileText, Calendar, BarChart3 } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Reports() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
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
  }, [isAuthenticated, isLoading, toast]);

  const { data: tests, isLoading: testsLoading, error } = useQuery({
    queryKey: ["/api/tests"],
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: bugReports, isLoading: reportsLoading } = useQuery({
    queryKey: ["/api/bug-reports"],
    enabled: isAuthenticated,
    retry: false,
  });

  useEffect(() => {
    if (error && isUnauthorizedError(error as Error)) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [error, toast]);

  if (isLoading || !isAuthenticated) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>;
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: { color: 'bg-green-100 text-green-800', label: 'Completed' },
      running: { color: 'bg-blue-100 text-blue-800', label: 'Running' },
      pending: { color: 'bg-yellow-100 text-yellow-800', label: 'Pending' },
      failed: { color: 'bg-red-100 text-red-800', label: 'Failed' },
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || 
                   { color: 'bg-gray-100 text-gray-800', label: status };
    
    return <Badge className={config.color}>{config.label}</Badge>;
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

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Reports & History</h1>
          <p className="text-gray-600 mt-1">View your test results and bug reports</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Test Reports */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5" />
                <span>Test Reports</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {testsLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : tests && (tests as any[]).length > 0 ? (
                <div className="space-y-4">
                  {(tests as any[]).slice(0, 10).map((test: any) => (
                    <div key={test.id} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                      <div className="flex-1">
                        <p className="font-mono text-sm text-gray-900 truncate">{test.url}</p>
                        <div className="flex items-center space-x-2 mt-1">
                          {getStatusBadge(test.status)}
                          <span className="text-xs text-gray-500">
                            {new Date(test.createdAt).toLocaleDateString()}
                          </span>
                          {test.overallScore && (
                            <span className="text-xs font-medium text-gray-700">
                              Score: {test.overallScore}
                            </span>
                          )}
                        </div>
                      </div>
                      <Link href={`/test/${test.id}`}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No test reports yet</p>
                  <p className="text-sm">Run your first test to see results here</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Bug Reports */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Bug Reports</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reportsLoading ? (
                <div className="text-center py-4">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </div>
              ) : bugReports && (bugReports as any[]).length > 0 ? (
                <div className="space-y-4">
                  {(bugReports as any[]).slice(0, 10).map((report: any) => (
                    <div key={report.id} className="p-3 border border-gray-200 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-900 text-sm">{report.summary}</h4>
                          <div className="flex items-center space-x-2 mt-1">
                            {getSeverityBadge(report.priority)}
                            <Badge variant="outline" className="text-xs">
                              {report.category}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {new Date(report.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      {report.description && (
                        <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                          {report.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No bug reports yet</p>
                  <p className="text-sm">Create reports from test results</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
