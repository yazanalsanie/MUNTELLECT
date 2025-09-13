import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { 
  Filter, 
  Eye, 
  Gavel, 
  Download, 
  MessageSquare,
  Calendar
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ResolutionWithDetails } from "@shared/schema";

export default function Resolutions() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedResolution, setSelectedResolution] = useState<ResolutionWithDetails | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewDecision, setReviewDecision] = useState("");
  const [reviewComments, setReviewComments] = useState("");

  const { data: resolutions = [], isLoading } = useQuery<ResolutionWithDetails[]>({
    queryKey: ["/api/resolutions", { status: statusFilter === "all" ? undefined : statusFilter }],
  });

  const reviewMutation = useMutation({
    mutationFn: async ({ id, status, comments }: { id: string; status: string; comments: string }) => {
      return await apiRequest("PATCH", `/api/resolutions/${id}/review`, { status, comments });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resolutions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      setShowReviewModal(false);
      setSelectedResolution(null);
      setReviewDecision("");
      setReviewComments("");
      toast({
        title: "Review submitted",
        description: "Resolution has been reviewed successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Review failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const filteredResolutions = statusFilter === "all" 
    ? resolutions 
    : resolutions.filter((r: any) => r.status === statusFilter);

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

  const getCountryFlag = (country: string) => {
    // Simple flag representation using country initials
    return country?.slice(0, 2).toUpperCase() || "UN";
  };

  const canReview = user?.role === "chair" || user?.role === "admin";
  const canViewAll = user?.role === "admin" || user?.role === "chair";

  const handleReview = (resolution: any) => {
    setSelectedResolution(resolution);
    setShowReviewModal(true);
  };

  const submitReview = () => {
    if (!reviewDecision || !selectedResolution) return;

    reviewMutation.mutate({
      id: selectedResolution.id,
      status: reviewDecision,
      comments: reviewComments,
    });
  };

  if (!user) return null;

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Resolutions</h2>
            <p className="text-muted-foreground">
              {canViewAll ? "Manage and review all committee resolutions" : "View your submitted resolutions"}
            </p>
          </div>
          <div className="mt-4 sm:mt-0 flex space-x-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32" data-testid="filter-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="declined">Declined</SelectItem>
                <SelectItem value="modified">Modified</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" data-testid="button-filter">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>

        {/* Resolutions Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading resolutions...</div>
            ) : filteredResolutions.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No resolutions found{statusFilter !== "all" ? ` with status "${statusFilter}"` : ""}.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Title
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Submitter
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Submitted
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-card divide-y divide-border">
                    {filteredResolutions.map((resolution: any) => (
                      <tr key={resolution.id} className="hover:bg-accent" data-testid={`resolution-row-${resolution.id}`}>
                        <td className="px-6 py-4">
                          <div className="text-sm font-medium text-foreground">{resolution.title}</div>
                          <div className="text-sm text-muted-foreground line-clamp-2">
                            {resolution.content.slice(0, 100)}...
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <Avatar className="h-8 w-8 mr-3">
                              <AvatarFallback className="bg-blue-100 text-blue-800 text-xs">
                                {getCountryFlag(resolution.submitter.country)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="text-sm text-foreground">{resolution.submitter.username}</div>
                              {resolution.submitter.country && (
                                <div className="text-xs text-muted-foreground">{resolution.submitter.country}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge className={getStatusColor(resolution.status)} data-testid={`status-${resolution.id}`}>
                            {resolution.status.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-sm text-muted-foreground">
                          <div className="flex items-center">
                            <Calendar className="w-3 h-3 mr-1" />
                            {new Date(resolution.submittedAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedResolution(resolution)}
                              data-testid={`button-view-${resolution.id}`}
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            
                            {canReview && resolution.status === "pending" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleReview(resolution)}
                                data-testid={`button-review-${resolution.id}`}
                              >
                                <Gavel className="w-4 h-4 text-primary" />
                              </Button>
                            )}
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              data-testid={`button-download-${resolution.id}`}
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                            
                            {resolution.chairComments && (
                              <Button
                                variant="ghost"
                                size="sm"
                                data-testid={`button-comments-${resolution.id}`}
                              >
                                <MessageSquare className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Review Modal */}
        <Dialog open={showReviewModal} onOpenChange={setShowReviewModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Review Resolution</DialogTitle>
            </DialogHeader>
            
            {selectedResolution && (
              <div className="space-y-6">
                {/* Resolution Details */}
                <div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {selectedResolution.title}
                  </h3>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground mb-4">
                    <span>Submitted by {selectedResolution.submitter.username}</span>
                    <span>{new Date(selectedResolution.submittedAt).toLocaleString()}</span>
                    <Badge variant="outline">{selectedResolution.committee.name}</Badge>
                  </div>
                </div>

                {/* Resolution Content */}
                <div>
                  <h4 className="font-semibold text-foreground mb-3">Resolution Content</h4>
                  <div className="bg-muted p-4 rounded-lg text-sm text-foreground whitespace-pre-wrap max-h-64 overflow-y-auto">
                    {selectedResolution.content}
                  </div>
                </div>

                {/* Review Form */}
                {canReview && selectedResolution.status === "pending" && (
                  <div className="border-t border-border pt-6">
                    <h4 className="font-semibold text-foreground mb-3">Chair Review</h4>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium text-foreground mb-2">Review Decision</Label>
                        <RadioGroup value={reviewDecision} onValueChange={setReviewDecision}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="approved" id="approve" />
                            <Label htmlFor="approve">Approve Resolution</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="modified" id="modify" />
                            <Label htmlFor="modify">Request Modifications</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="declined" id="decline" />
                            <Label htmlFor="decline">Decline Resolution</Label>
                          </div>
                        </RadioGroup>
                      </div>

                      <div>
                        <Label htmlFor="comments" className="text-sm font-medium text-foreground mb-2">
                          Comments
                        </Label>
                        <Textarea
                          id="comments"
                          value={reviewComments}
                          onChange={(e) => setReviewComments(e.target.value)}
                          placeholder="Provide feedback or suggestions for the submitter..."
                          rows={4}
                          data-testid="textarea-review-comments"
                        />
                      </div>

                      <div className="flex space-x-3 pt-4">
                        <Button
                          onClick={submitReview}
                          disabled={!reviewDecision || reviewMutation.isPending}
                          data-testid="button-submit-review"
                        >
                          Submit Review
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setShowReviewModal(false)}
                          data-testid="button-cancel-review"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Existing Comments */}
                {selectedResolution.chairComments && (
                  <div className="border-t border-border pt-6">
                    <h4 className="font-semibold text-foreground mb-3">Chair Comments</h4>
                    <div className="bg-muted p-4 rounded-lg text-sm text-foreground">
                      {selectedResolution.chairComments}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
