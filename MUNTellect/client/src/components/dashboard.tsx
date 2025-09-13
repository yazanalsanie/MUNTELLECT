import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  Users, 
  ArrowUp, 
  UserPlus,
  TriangleAlert,
  Eye,
  Upload,
  BarChart3
} from "lucide-react";
import type { ResolutionWithDetails } from "@shared/schema";

export default function Dashboard() {
  const { user } = useAuth();

  const { data: stats, isLoading: statsLoading } = useQuery<{total: number, pending: number, approved: number}>({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: resolutions = [], isLoading: resolutionsLoading } = useQuery<ResolutionWithDetails[]>({
    queryKey: ["/api/resolutions"],
  });

  if (!user) return null;

  const recentResolutions = resolutions.slice(0, 4);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "declined":
        return <TriangleAlert className="w-4 h-4 text-red-600" />;
      case "under_review":
        return <Eye className="w-4 h-4 text-blue-600" />;
      default:
        return <Clock className="w-4 h-4 text-amber-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-green-100 text-green-800";
      case "declined":
        return "bg-red-100 text-red-800";
      case "under_review":
        return "bg-blue-100 text-blue-800";
      default:
        return "bg-amber-100 text-amber-800";
    }
  };

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Dashboard Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-2">Dashboard</h2>
          <p className="text-muted-foreground">
            Welcome back, {user.username}. Here's what's happening in your committees.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Resolutions</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-total">
                    {statsLoading ? "..." : (stats as any)?.total || 0}
                  </p>
                </div>
                <div className="h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-green-600 flex items-center">
                  <ArrowUp className="w-3 h-3 mr-1" />
                  +12%
                </span>
                <span className="text-muted-foreground ml-2">from last week</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {user.role === "chair" ? "Pending Review" : "Pending"}
                  </p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-pending">
                    {statsLoading ? "..." : (stats as any)?.pending || 0}
                  </p>
                </div>
                <div className="h-12 w-12 bg-amber-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-6 h-6 text-amber-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-amber-600 flex items-center">
                  <TriangleAlert className="w-3 h-3 mr-1" />
                  Action needed
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Approved</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-approved">
                    {statsLoading ? "..." : (stats as any)?.approved || 0}
                  </p>
                </div>
                <div className="h-12 w-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-green-600 flex items-center">
                  <ArrowUp className="w-3 h-3 mr-1" />
                  85%
                </span>
                <span className="text-muted-foreground ml-2">approval rate</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">
                    {user.role === "admin" ? "Total Users" : "Committee Members"}
                  </p>
                  <p className="text-3xl font-bold text-foreground">32</p>
                </div>
                <div className="h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <div className="mt-4 flex items-center text-sm">
                <span className="text-green-600 flex items-center">
                  <UserPlus className="w-3 h-3 mr-1" />
                  2 new
                </span>
                <span className="text-muted-foreground ml-2">this week</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity and Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {resolutionsLoading ? (
                  <div className="text-center text-muted-foreground">Loading...</div>
                ) : recentResolutions.length === 0 ? (
                  <div className="text-center text-muted-foreground">No recent activity</div>
                ) : (
                  recentResolutions.map((resolution: any) => (
                    <div key={resolution.id} className="flex items-start space-x-4">
                      <div className="h-8 w-8 bg-accent rounded-full flex items-center justify-center flex-shrink-0">
                        {getStatusIcon(resolution.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground">
                          Resolution "{resolution.title}" {resolution.status}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {user.role === "delegate" ? "Your submission" : `Submitted by ${resolution.submitter.username}`} • {" "}
                          {new Date(resolution.submittedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
              {recentResolutions.length > 0 && (
                <div className="mt-6">
                  <Button variant="ghost" className="w-full text-primary">
                    View all activity
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {user.role === "delegate" && (
                  <Button
                    variant="ghost"
                    className="w-full flex items-center justify-between p-4 h-auto hover:bg-accent"
                    data-testid="quick-action-submit"
                  >
                    <div className="flex items-center space-x-3">
                      <Upload className="w-5 h-5 text-primary" />
                      <span className="text-sm font-medium text-foreground">Submit New Resolution</span>
                    </div>
                    <span className="text-muted-foreground">→</span>
                  </Button>
                )}

                {(user.role === "chair" || user.role === "admin") && (
                  <Button
                    variant="ghost"
                    className="w-full flex items-center justify-between p-4 h-auto hover:bg-accent"
                    data-testid="quick-action-review"
                  >
                    <div className="flex items-center space-x-3">
                      <Eye className="w-5 h-5 text-primary" />
                      <span className="text-sm font-medium text-foreground">Review Pending Resolutions</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {(stats as any)?.pending > 0 && (
                        <Badge className={getStatusColor("pending")}>
                          {(stats as any).pending} pending
                        </Badge>
                      )}
                      <span className="text-muted-foreground">→</span>
                    </div>
                  </Button>
                )}

                {(user.role === "admin" || user.role === "chair") && (
                  <Button
                    variant="ghost"
                    className="w-full flex items-center justify-between p-4 h-auto hover:bg-accent"
                    data-testid="quick-action-committee"
                  >
                    <div className="flex items-center space-x-3">
                      <Users className="w-5 h-5 text-primary" />
                      <span className="text-sm font-medium text-foreground">Manage Committee</span>
                    </div>
                    <span className="text-muted-foreground">→</span>
                  </Button>
                )}

                <Button
                  variant="ghost"
                  className="w-full flex items-center justify-between p-4 h-auto hover:bg-accent"
                  data-testid="quick-action-analytics"
                >
                  <div className="flex items-center space-x-3">
                    <BarChart3 className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium text-foreground">View Analytics</span>
                  </div>
                  <span className="text-muted-foreground">→</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
