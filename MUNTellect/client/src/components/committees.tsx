import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Shield, 
  Users, 
  TrendingUp, 
  Scale, 
  Plus, 
  Settings, 
  BarChart3,
  UserCheck
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function Committees() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newCommittee, setNewCommittee] = useState({
    name: "",
    description: "",
  });

  const { data: committees = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/committees"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { name: string; description: string }) => {
      return await apiRequest("POST", "/api/committees", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/committees"] });
      setShowCreateModal(false);
      setNewCommittee({ name: "", description: "" });
      toast({
        title: "Committee created",
        description: "New committee has been created successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Creation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const getCommitteeIcon = (name: string) => {
    if (name.toLowerCase().includes("security")) return Shield;
    if (name.toLowerCase().includes("economic")) return TrendingUp;
    if (name.toLowerCase().includes("human rights")) return Scale;
    return Users;
  };

  const getCommitteeColor = (name: string) => {
    if (name.toLowerCase().includes("security")) return "bg-blue-100 text-blue-600";
    if (name.toLowerCase().includes("economic")) return "bg-green-100 text-green-600";
    if (name.toLowerCase().includes("human rights")) return "bg-red-100 text-red-600";
    if (name.toLowerCase().includes("general")) return "bg-purple-100 text-purple-600";
    return "bg-gray-100 text-gray-600";
  };

  const handleCreateCommittee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommittee.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a committee name.",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate(newCommittee);
  };

  if (!user) {
    return (
      <div className="p-6">
        <div className="max-w-6xl mx-auto text-center">
          <h2 className="text-2xl font-bold text-foreground mb-2">Access Denied</h2>
          <p className="text-muted-foreground">Please log in to view committees.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-2">Committees</h2>
            <p className="text-muted-foreground">
              {user.role === "admin" ? "Manage committee settings and member assignments" :
               user.role === "chair" ? "View and manage your committee" :
               "View committee information"}
            </p>
          </div>
          {user.role === "admin" && (
            <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
              <DialogTrigger asChild>
                <Button data-testid="button-add-committee">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Committee
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Committee</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateCommittee} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Committee Name</Label>
                    <Input
                      id="name"
                      value={newCommittee.name}
                      onChange={(e) => setNewCommittee(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Enter committee name"
                      required
                      data-testid="input-committee-name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={newCommittee.description}
                      onChange={(e) => setNewCommittee(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Enter committee description"
                      rows={3}
                      data-testid="textarea-committee-description"
                    />
                  </div>
                  <div className="flex space-x-3 pt-4">
                    <Button type="submit" disabled={createMutation.isPending} data-testid="button-create-committee">
                      Create Committee
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setShowCreateModal(false)}
                      data-testid="button-cancel-committee"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* Committees Grid */}
        {isLoading ? (
          <div className="text-center text-muted-foreground">Loading committees...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {committees.map((committee: any) => {
              const Icon = getCommitteeIcon(committee.name);
              const colorClass = getCommitteeColor(committee.name);
              const isUserCommittee = user.committeeId === committee.id;

              return (
                <Card 
                  key={committee.id} 
                  className={`${isUserCommittee ? "ring-2 ring-primary" : ""}`}
                  data-testid={`committee-card-${committee.id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className={`h-12 w-12 rounded-lg flex items-center justify-center ${colorClass}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge variant={committee.isActive ? "default" : "secondary"}>
                          {committee.isActive ? "Active" : "Inactive"}
                        </Badge>
                        {isUserCommittee && (
                          <Badge variant="outline" className="border-primary text-primary">
                            Your Committee
                          </Badge>
                        )}
                      </div>
                    </div>
                    
                    <h3 className="text-lg font-semibold text-foreground mb-2" data-testid={`committee-name-${committee.id}`}>
                      {committee.name}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {committee.description || "No description available"}
                    </p>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Members:</span>
                        <span className="font-medium text-foreground">15 delegates</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Resolutions:</span>
                        <span className="font-medium text-foreground">8 active</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Chair:</span>
                        <span className="font-medium text-foreground">
                          {isUserCommittee && user.role === "chair" ? "You" : "Assigned"}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex space-x-2">
                      {(user.role === "admin" || user.role === "chair") && (
                        <Button 
                          size="sm" 
                          className="flex-1"
                          data-testid={`button-manage-${committee.id}`}
                        >
                          <UserCheck className="w-4 h-4 mr-1" />
                          Manage
                        </Button>
                      )}
                      {user.role === "admin" && (
                        <Button 
                          variant="ghost" 
                          size="sm"
                          data-testid={`button-settings-${committee.id}`}
                        >
                          <Settings className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Add New Committee Card (Admin only) */}
            {user.role === "admin" && (
              <Card className="border-dashed border-2 hover:bg-accent transition-colors cursor-pointer">
                <CardContent 
                  className="p-6 text-center h-full flex flex-col justify-center"
                  onClick={() => setShowCreateModal(true)}
                  data-testid="card-add-committee"
                >
                  <div className="h-12 w-12 bg-muted rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Plus className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold text-foreground mb-2">Add Committee</h3>
                  <p className="text-sm text-muted-foreground mb-4">Create a new committee for the conference</p>
                  <Button size="sm" className="mt-auto">
                    Get Started
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Committee Analytics (if user has committee access) */}
        {user.committeeId && (
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Committee Analytics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">24</p>
                  <p className="text-sm text-muted-foreground">Total Resolutions</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">85%</p>
                  <p className="text-sm text-muted-foreground">Approval Rate</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-foreground">3.2</p>
                  <p className="text-sm text-muted-foreground">Avg Review Days</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
