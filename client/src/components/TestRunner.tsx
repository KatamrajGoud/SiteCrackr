import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Play, Globe, CheckCircle } from "lucide-react";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function TestRunner() {
  const [url, setUrl] = useState("");
  const [testType, setTestType] = useState("basic");
  const [testOptions, setTestOptions] = useState({
    brokenLinks: true,
    performance: true,
    accessibility: true,
    aiAnalysis: true,
  });
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createTestMutation = useMutation({
    mutationFn: async (data: { url: string; testType: string }) => {
      const response = await apiRequest("POST", "/api/tests", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Test Started",
        description: "Your website analysis has begun. Redirecting to results...",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/tests"] });
      setLocation(`/test/${data.id}`);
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
        description: "Failed to start test. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!url) {
      toast({
        title: "URL Required",
        description: "Please enter a website URL to test.",
        variant: "destructive",
      });
      return;
    }

    // Basic URL validation
    try {
      new URL(url.startsWith('http') ? url : `https://${url}`);
    } catch {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid website URL.",
        variant: "destructive",
      });
      return;
    }

    const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
    createTestMutation.mutate({
      url: normalizedUrl,
      testType,
    });
  };

  const handleOptionChange = (option: string, checked: boolean) => {
    setTestOptions(prev => ({ ...prev, [option]: checked }));
  };

  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl font-bold text-gray-900">Website Quality Test</CardTitle>
            <p className="text-gray-600 mt-1">Enter a URL to analyze and get comprehensive quality insights</p>
          </div>
          <div className="flex items-center space-x-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              <CheckCircle className="w-3 h-3 mr-1" />
              Online
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:space-x-4 space-y-4 lg:space-y-0">
            <div className="flex-1">
              <Label htmlFor="website-url" className="block text-sm font-medium text-gray-700 mb-2">
                Website URL
              </Label>
              <div className="relative">
                <Input
                  id="website-url"
                  type="url"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="font-mono text-sm pr-10"
                  disabled={createTestMutation.isPending}
                />
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                  <Globe className="h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
            
            <div className="lg:w-48">
              <Label htmlFor="test-type" className="block text-sm font-medium text-gray-700 mb-2">
                Test Scope
              </Label>
              <Select value={testType} onValueChange={setTestType} disabled={createTestMutation.isPending}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Basic Scan</SelectItem>
                  <SelectItem value="comprehensive">Comprehensive</SelectItem>
                  <SelectItem value="accessibility">Accessibility Focus</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="lg:w-auto flex items-end">
              <Button 
                type="submit" 
                disabled={createTestMutation.isPending || !url}
                className="w-full lg:w-auto"
              >
                {createTestMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Starting...
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Start Test
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Test Options */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-100">
            <div className="flex items-center space-x-3">
              <Checkbox
                id="broken-links"
                checked={testOptions.brokenLinks}
                onCheckedChange={(checked) => handleOptionChange('brokenLinks', checked as boolean)}
                disabled={createTestMutation.isPending}
              />
              <Label htmlFor="broken-links" className="text-sm text-gray-700 cursor-pointer">
                Broken Links
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox
                id="performance"
                checked={testOptions.performance}
                onCheckedChange={(checked) => handleOptionChange('performance', checked as boolean)}
                disabled={createTestMutation.isPending}
              />
              <Label htmlFor="performance" className="text-sm text-gray-700 cursor-pointer">
                Performance
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox
                id="accessibility"
                checked={testOptions.accessibility}
                onCheckedChange={(checked) => handleOptionChange('accessibility', checked as boolean)}
                disabled={createTestMutation.isPending}
              />
              <Label htmlFor="accessibility" className="text-sm text-gray-700 cursor-pointer">
                Accessibility
              </Label>
            </div>
            <div className="flex items-center space-x-3">
              <Checkbox
                id="ai-analysis"
                checked={testOptions.aiAnalysis}
                onCheckedChange={(checked) => handleOptionChange('aiAnalysis', checked as boolean)}
                disabled={createTestMutation.isPending}
              />
              <Label htmlFor="ai-analysis" className="text-sm text-gray-700 cursor-pointer">
                AI Analysis
              </Label>
            </div>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
