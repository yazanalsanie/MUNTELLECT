import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { 
  CloudUpload, 
  FileText, 
  Trash2, 
  Send, 
  Save, 
  ExternalLink 
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Submissions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    committeeId: user?.committeeId || "",
    isUrgent: false,
    notify: false,
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const { data: committees = [] } = useQuery<any[]>({
    queryKey: ["/api/committees"],
  });

  const { data: mySubmissions = [], isLoading: submissionsLoading } = useQuery<any[]>({
    queryKey: ["/api/resolutions"],
  });

  const submitMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return await apiRequest("POST", "/api/resolutions", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resolutions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      
      // Reset form
      setFormData({
        title: "",
        description: "",
        committeeId: user?.committeeId || "",
        isUrgent: false,
        notify: false,
      });
      setSelectedFile(null);
      
      toast({
        title: "Resolution submitted",
        description: "Your resolution has been submitted for review.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Submission failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    const file = files[0];
    if (!file.name.endsWith('.docx')) {
      toast({
        title: "Invalid file type",
        description: "Please upload a .docx file.",
        variant: "destructive",
      });
      return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload a file smaller than 10MB.",
        variant: "destructive",
      });
      return;
    }
    
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeFile = () => {
    setSelectedFile(null);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a resolution title.",
        variant: "destructive",
      });
      return;
    }
    
    if (!selectedFile && !formData.description.trim()) {
      toast({
        title: "Content required",
        description: "Please upload a document or provide description content.",
        variant: "destructive",
      });
      return;
    }

    const data = new FormData();
    data.append('title', formData.title);
    data.append('content', formData.description);
    data.append('committeeId', formData.committeeId);
    data.append('isUrgent', formData.isUrgent.toString());
    data.append('notify', formData.notify.toString());
    
    if (selectedFile) {
      data.append('document', selectedFile);
    }

    submitMutation.mutate(data);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "declined":
        return "bg-red-100 text-red-800";
      case "under_review":
        return "bg-blue-100 text-blue-800";
      case "modified":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  if (!user || user.role !== "delegate") {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Only delegates can submit resolutions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Submit Resolution</h2>
          <p className="text-muted-foreground">Upload your resolution document for committee review</p>
        </div>

        {/* Submission Form */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>New Resolution Submission</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="title">Resolution Title</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Enter resolution title"
                    required
                    data-testid="input-title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="committee">Committee</Label>
                  <Select 
                    value={formData.committeeId} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, committeeId: value }))}
                  >
                    <SelectTrigger data-testid="select-committee">
                      <SelectValue placeholder="Select Committee" />
                    </SelectTrigger>
                    <SelectContent>
                      {committees.map((committee: any) => (
                        <SelectItem key={committee.id} value={committee.id}>
                          {committee.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Brief Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Provide a brief description of your resolution..."
                  rows={3}
                  data-testid="textarea-description"
                />
              </div>

              {/* File Upload Zone */}
              <div className="space-y-2">
                <Label>Resolution Document</Label>
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                    dragOver 
                      ? "border-primary bg-accent" 
                      : "border-border hover:border-primary hover:bg-accent"
                  }`}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => document.getElementById('fileInput')?.click()}
                  data-testid="upload-zone"
                >
                  <div className="space-y-4">
                    <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                      <CloudUpload className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                      <p className="text-lg font-medium text-foreground">Drop your .docx file here</p>
                      <p className="text-sm text-muted-foreground">or click to browse files</p>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      <p>Supported format: Microsoft Word (.docx)</p>
                      <p>Maximum file size: 10MB</p>
                    </div>
                  </div>
                  <input
                    type="file"
                    id="fileInput"
                    className="hidden"
                    accept=".docx"
                    onChange={(e) => handleFileSelect(e.target.files)}
                    data-testid="file-input"
                  />
                </div>
                
                {/* File Preview */}
                {selectedFile && (
                  <div className="mt-4 p-4 bg-muted rounded-lg" data-testid="file-preview">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-6 h-6 text-blue-600" />
                        <div>
                          <p className="text-sm font-medium text-foreground" data-testid="file-name">
                            {selectedFile.name}
                          </p>
                          <p className="text-xs text-muted-foreground" data-testid="file-size">
                            {formatFileSize(selectedFile.size)}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={removeFile}
                        className="text-destructive hover:bg-destructive/10"
                        data-testid="button-remove-file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Additional Options */}
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="urgent"
                    checked={formData.isUrgent}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isUrgent: checked as boolean }))}
                    data-testid="checkbox-urgent"
                  />
                  <Label htmlFor="urgent" className="text-sm">
                    Mark as urgent for priority review
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="notify"
                    checked={formData.notify}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, notify: checked as boolean }))}
                    data-testid="checkbox-notify"
                  />
                  <Label htmlFor="notify" className="text-sm">
                    Send notification to all committee chairs
                  </Label>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
                <Button 
                  type="submit" 
                  disabled={submitMutation.isPending}
                  data-testid="button-submit"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Submit Resolution
                </Button>
                <Button 
                  type="button" 
                  variant="outline"
                  data-testid="button-save-draft"
                >
                  <Save className="w-4 h-4 mr-2" />
                  Save as Draft
                </Button>
                <Button 
                  type="button" 
                  variant="ghost"
                  onClick={() => {
                    setFormData({
                      title: "",
                      description: "",
                      committeeId: user?.committeeId || "",
                      isUrgent: false,
                      notify: false,
                    });
                    setSelectedFile(null);
                  }}
                  data-testid="button-clear"
                >
                  Clear Form
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* My Submissions */}
        <Card>
          <CardHeader>
            <CardTitle>My Recent Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            {submissionsLoading ? (
              <div className="text-center text-muted-foreground">Loading submissions...</div>
            ) : mySubmissions.length === 0 ? (
              <div className="text-center text-muted-foreground">No submissions yet.</div>
            ) : (
              <div className="space-y-4">
                {mySubmissions.slice(0, 5).map((submission: any) => (
                  <div 
                    key={submission.id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg"
                    data-testid={`submission-${submission.id}`}
                  >
                    <div className="flex items-center space-x-4">
                      <FileText className="w-6 h-6 text-blue-600" />
                      <div>
                        <p className="text-sm font-medium text-foreground">{submission.title}</p>
                        <p className="text-xs text-muted-foreground">
                          Submitted {new Date(submission.submittedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Badge className={getStatusColor(submission.status)}>
                        {submission.status.replace("_", " ")}
                      </Badge>
                      <Button variant="ghost" size="sm" data-testid={`button-view-submission-${submission.id}`}>
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
