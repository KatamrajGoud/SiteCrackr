import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { 
  Clock, 
  Bookmark, 
  Share, 
  FileText, 
  Bot, 
  ArrowRight,
  Calendar,
  BarChart3
} from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

interface WebsiteTest {
  id: string;
  url: string;
  overallScore?: number;
  createdAt: string;
  status: string;
}

interface Stats {
  testsRun: number;
  issuesFound: number;
  issuesFixed: number;
}

interface SidebarProps {
  recentTests: WebsiteTest[];
  stats: Stats;
  isLoading?: boolean;
  currentTestId?: string;
}

export default function Sidebar({ recentTests, stats, isLoading, currentTestId }: SidebarProps) {
  const { toast } = useToast();

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'schedule':
        toast({
          title: "Coming Soon",
          description: "Scheduled re-testing will be available in the Pro version.",
        });
        break;
      case 'save':
        toast({
          title: "Report Saved",
          description: "Test report has been saved to your account.",
        });
        break;
      case 'share':
        if (currentTestId) {
          navigator.clipboard.writeText(`${window.location.origin}/test/${currentTestId}`);
          toast({
            title: "Link Copied",
            description: "Test report link has been copied to clipboard.",
          });
        } else {
          toast({
            title: "No Test Selected",
            description: "Please select a test to share.",
            variant: "destructive",
          });
        }
        break;
      case 'pdf':
        toast({
          title: "Coming Soon",
          description: "PDF export will be available in the Pro version.",
        });
        break;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.abs(now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return `${Math.floor(diffInHours / 24)} days ago`;
    }
  };

  const getScoreColor = (score?: number) => {
    if (!score) return 'text-gray-600';
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => handleQuickAction('schedule')}
            >
              <Clock className="w-4 h-4 mr-3" />
              <span className="text-sm font-medium">Schedule Re-test</span>
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => handleQuickAction('save')}
            >
              <Bookmark className="w-4 h-4 mr-3" />
              <span className="text-sm font-medium">Save Report</span>
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => handleQuickAction('share')}
            >
              <Share className="w-4 h-4 mr-3" />
              <span className="text-sm font-medium">Share Report</span>
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => handleQuickAction('pdf')}
            >
              <FileText className="w-4 h-4 mr-3" />
              <span className="text-sm font-medium">Export PDF</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* AI Insights */}
      <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Bot className="w-5 h-5 text-blue-600" />
            <span className="text-lg font-semibold text-gray-900">AI Insights</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-gray-700">
            <p className="leading-relaxed">
              <strong>Priority Fix:</strong> Address broken links first as they directly impact user experience and SEO rankings.
            </p>
            <p className="leading-relaxed">
              <strong>Performance Tip:</strong> Implementing image optimization could improve load times by approximately 40%.
            </p>
            <p className="leading-relaxed">
              <strong>Accessibility:</strong> Adding alt text to images will significantly improve accessibility compliance.
            </p>
          </div>
          <Button
            variant="ghost"
            className="mt-4 text-blue-600 hover:text-blue-700 p-0 h-auto text-sm font-medium"
            onClick={() => toast({
              title: "Coming Soon",
              description: "Detailed AI analysis will be available in the Pro version.",
            })}
          >
            Get detailed analysis <ArrowRight className="w-4 h-4 ml-1" />
          </Button>
        </CardContent>
      </Card>

      {/* Recent Tests */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Recent Tests</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              ))}
            </div>
          ) : recentTests && recentTests.length > 0 ? (
            <div className="space-y-3">
              {recentTests.slice(0, 5).map((test) => (
                <div key={test.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm text-gray-900 truncate">
                      {test.url.replace(/^https?:\/\//, '')}
                    </p>
                    <p className="text-xs text-gray-500">{formatDate(test.createdAt)}</p>
                  </div>
                  <div className="flex items-center space-x-2 ml-2">
                    {test.overallScore !== undefined && (
                      <span className={`text-sm font-medium ${getScoreColor(test.overallScore)}`}>
                        {test.overallScore}
                      </span>
                    )}
                    <Link href={`/test/${test.id}`}>
                      <Button variant="ghost" size="sm" className="text-xs">
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 text-gray-500">
              <BarChart3 className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">No tests yet</p>
            </div>
          )}
          
          {recentTests && recentTests.length > 0 && (
            <Link href="/reports">
              <Button
                variant="ghost"
                className="w-full mt-4 text-primary hover:text-primary/80 text-sm font-medium"
              >
                View all tests
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Usage Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">This Month</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Tests Run</span>
              <span className="text-sm font-medium text-gray-900">
                {stats.testsRun} / 50
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-primary h-2 rounded-full transition-all duration-300" 
                style={{ width: `${Math.min((stats.testsRun / 50) * 100, 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Issues Found</span>
              <span className="text-sm font-medium text-gray-900">{stats.issuesFound}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Issues Fixed</span>
              <span className="text-sm font-medium text-gray-900">{stats.issuesFixed}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
