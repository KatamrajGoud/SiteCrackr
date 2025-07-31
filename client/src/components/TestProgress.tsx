import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Clock, Loader2 } from "lucide-react";

interface TestProgressProps {
  isVisible?: boolean;
  progress?: number;
  timeElapsed?: string;
  currentStep?: string;
}

export default function TestProgress({ 
  isVisible = false, 
  progress = 0, 
  timeElapsed = "0:00",
  currentStep = "Initializing..."
}: TestProgressProps) {
  if (!isVisible) return null;

  const steps = [
    { name: "Broken Links", status: progress > 25 ? "completed" : progress > 0 ? "running" : "pending" },
    { name: "Performance", status: progress > 50 ? "completed" : progress > 25 ? "running" : "pending" },
    { name: "Accessibility", status: progress > 75 ? "completed" : progress > 50 ? "running" : "pending" },
    { name: "AI Analysis", status: progress > 90 ? "completed" : progress > 75 ? "running" : "pending" },
  ];

  const getStepIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "running":
        return <Loader2 className="w-4 h-4 text-primary animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <Card className="mb-8">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold text-gray-900">Running Quality Analysis</CardTitle>
          <span className="text-sm text-gray-500">{timeElapsed}</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Overall Progress</span>
            <span className="text-sm text-gray-500">{Math.round(progress)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300" 
              style={{ width: `${progress}%` }}
            />
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {steps.map((step) => (
              <div key={step.name} className="flex items-center space-x-3">
                {getStepIcon(step.status)}
                <span className={`text-sm ${
                  step.status === "completed" ? "text-gray-700" :
                  step.status === "running" ? "text-gray-700" : 
                  "text-gray-400"
                }`}>
                  {step.name}
                </span>
              </div>
            ))}
          </div>

          {currentStep && (
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                Current step: <span className="font-medium">{currentStep}</span>
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
