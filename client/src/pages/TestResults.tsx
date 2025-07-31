import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import Header from "@/components/Header";
import IssuesList from "@/components/IssuesList";
import Sidebar from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, Clock, BarChart3 } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function TestResults() {
  const [, params] = useRoute("/test/:id");
  const testId = params?.id;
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

  const { data: test, isLoading: testLoading, error } = useQuery({
    queryKey: ["/api/tests", testId],
    enabled: isAuthenticated && !!testId,
    retry: false,
    refetchInterval: (data) => {
      // Refetch every 5 seconds if test is still running
      return (data as any)?.status === 'running' || (data as any)?.status === 'pending' ? 5000 : false;
    },
  });

  const { data: recentTests } = useQuery({
    queryKey: ["/api/tests"],
    enabled: isAuthenticated,
    retry: false,
  });

  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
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

  if (testLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading test results...</p>
          </div>
        </main>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Test Not Found</h2>
                <p className="text-gray-600">The requested test could not be found.</p>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'running':
        return <Badge className="bg-blue-100 text-blue-800"><Clock className="w-3 h-3 mr-1" />Running</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'failed':
        return <Badge className="bg-red-100 text-red-800"><AlertCircle className="w-3 h-3 mr-1" />Failed</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800">{status}</Badge>;
    }
  };

  const testData = test as any;

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          <div className="xl:col-span-2 space-y-6">
            {/* Test Overview */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Test Results</CardTitle>
                  <div className="flex items-center space-x-2">
                    {getStatusBadge(testData.status)}
                    {testData.completedAt && (
                      <span className="text-sm text-gray-500">
                        {new Date(testData.completedAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
                <div className="text-sm text-gray-600 font-mono">{testData.url}</div>
              </CardHeader>
              <CardContent>
                {testData.status === 'completed' && (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">{testData.overallScore || 0}</div>
                      <div className="text-sm text-gray-600">Overall Score</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">{testData.issuesFound || 0}</div>
                      <div className="text-sm text-gray-600">Issues Found</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-amber-600">{testData.loadTime || 0}s</div>
                      <div className="text-sm text-gray-600">Load Time</div>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">{testData.pagesScanned || 0}</div>
                      <div className="text-sm text-gray-600">Pages Scanned</div>
                    </div>
                  </div>
                )}
                
                {testData.status === 'running' && (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-gray-600">Analysis in progress...</p>
                  </div>
                )}
                
                {testData.status === 'failed' && (
                  <div className="text-center py-8">
                    <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
                    <p className="text-gray-600">Analysis failed. Please try again.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Issues List */}
            {testData.status === 'completed' && testData.issues && (
              <IssuesList issues={testData.issues} testId={testData.id} />
            )}
          </div>

          <Sidebar 
            recentTests={recentTests as any[] || []} 
            stats={stats as any || { testsRun: 0, issuesFound: 0, issuesFixed: 0 }}
            currentTestId={testData.id}
          />
        </div>
      </main>
    </div>
  );
}
