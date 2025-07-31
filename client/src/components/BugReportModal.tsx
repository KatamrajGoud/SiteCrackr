import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

interface Issue {
  id: string;
  category: string;
  severity: string;
  title: string;
  description: string;
  location: string;
}

interface BugReportModalProps {
  isOpen: boolean;
  issue?: Issue;
  testId: string;
  onClose: () => void;
}

export default function BugReportModal({ isOpen, issue, testId, onClose }: BugReportModalProps) {
  const [formData, setFormData] = useState({
    summary: issue?.title || "",
    description: issue?.description || "",
    priority: issue?.severity || "medium",
    category: issue?.category || "other",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createBugReportMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/bug-reports", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Bug Report Created",
        description: "Your bug report has been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/bug-reports"] });
      onClose();
      setFormData({
        summary: "",
        description: "",
        priority: "medium",
        category: "other",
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
        description: "Failed to create bug report. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.summary.trim()) {
      toast({
        title: "Summary Required",
        description: "Please provide a brief summary of the issue.",
        variant: "destructive",
      });
      return;
    }

    createBugReportMutation.mutate({
      testId,
      issueId: issue?.id,
      summary: formData.summary,
      description: formData.description,
      priority: formData.priority,
      category: formData.category,
    });
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Reset form when issue changes
  useState(() => {
    if (issue) {
      setFormData({
        summary: issue.title,
        description: issue.description,
        priority: issue.severity,
        category: issue.category,
      });
    }
  });

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create Bug Report</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="summary" className="block text-sm font-medium text-gray-700 mb-2">
              Issue Summary
            </Label>
            <Input
              id="summary"
              value={formData.summary}
              onChange={(e) => handleInputChange('summary', e.target.value)}
              placeholder="Brief description of the issue"
              disabled={createBugReportMutation.isPending}
            />
          </div>
          
          <div>
            <Label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
              Detailed Description
            </Label>
            <Textarea
              id="description"
              rows={4}
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Provide detailed information about the issue, steps to reproduce, and expected behavior"
              disabled={createBugReportMutation.isPending}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                Priority
              </Label>
              <Select 
                value={formData.priority} 
                onValueChange={(value) => handleInputChange('priority', value)}
                disabled={createBugReportMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-2">
                Category
              </Label>
              <Select 
                value={formData.category} 
                onValueChange={(value) => handleInputChange('category', value)}
                disabled={createBugReportMutation.isPending}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="broken-link">Broken Link</SelectItem>
                  <SelectItem value="performance">Performance</SelectItem>
                  <SelectItem value="accessibility">Accessibility</SelectItem>
                  <SelectItem value="seo">SEO</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <div className="flex justify-end space-x-3 mt-6">
            <Button 
              type="button" 
              variant="outline"
              onClick={onClose}
              disabled={createBugReportMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              type="submit"
              disabled={createBugReportMutation.isPending}
            >
              {createBugReportMutation.isPending ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Saving...
                </>
              ) : (
                'Save Bug Report'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
