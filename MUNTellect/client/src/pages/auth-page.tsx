import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQuery } from "@tanstack/react-query";
import { Globe, Users, FileText, Upload, CheckCircle } from "lucide-react";
import type { Committee } from "@shared/schema";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    email: "",
    role: "",
    committeeId: "",
    country: "",
  });

  // Fetch committees for registration
  const { data: committees = [] } = useQuery<Committee[]>({
    queryKey: ["/api/committees"],
    enabled: !isLogin,
  });

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      loginMutation.mutate({
        username: formData.username,
        password: formData.password,
      });
    } else {
      registerMutation.mutate({
        username: formData.username,
        password: formData.password,
        email: formData.email,
        role: formData.role,
        committeeId: formData.committeeId || null,
        country: formData.country || null,
      });
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary items-center justify-center relative overflow-hidden">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg viewBox="0 0 400 300" className="w-full h-full">
            <defs>
              <pattern id="dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="10" cy="10" r="1" fill="white" opacity="0.3"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#dots)"/>
          </svg>
        </div>
        
        <div className="relative z-10 text-center px-8">
          <div className="mb-8">
            <Globe className="w-16 h-16 text-white mb-4 mx-auto" />
            <h1 className="text-4xl font-bold text-white mb-2">MUNTech Platform</h1>
            <p className="text-xl text-blue-100">Model United Nations Conference Management System</p>
          </div>
          
          <div className="bg-white bg-opacity-10 rounded-lg p-6 backdrop-blur-sm">
            <h3 className="text-lg font-semibold text-white mb-3">Features</h3>
            <ul className="text-blue-100 space-y-2 text-sm">
              <li className="flex items-center">
                <CheckCircle className="w-4 h-4 mr-2" />
                Resolution Submission & Review
              </li>
              <li className="flex items-center">
                <Users className="w-4 h-4 mr-2" />
                Committee Management
              </li>
              <li className="flex items-center">
                <FileText className="w-4 h-4 mr-2" />
                Real-time Notifications
              </li>
              <li className="flex items-center">
                <Upload className="w-4 h-4 mr-2" />
                Document Processing
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Right Panel - Auth Form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 lg:px-8">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">
              {isLogin ? "Welcome Back" : "Create Account"}
            </CardTitle>
            <CardDescription>
              {isLogin ? "Sign in to your MUNTech account" : "Join the MUNTech platform"}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  data-testid="input-username"
                  type="text"
                  required
                  value={formData.username}
                  onChange={(e) => handleInputChange("username", e.target.value)}
                  placeholder="Enter your username"
                />
              </div>

              {/* Email (Registration only) */}
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    data-testid="input-email"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="Enter your email"
                  />
                </div>
              )}

              {/* Password */}
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  data-testid="input-password"
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => handleInputChange("password", e.target.value)}
                  placeholder="Enter your password"
                />
              </div>

              {/* Role (Registration only) */}
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="role">Role</Label>
                  <Select value="delegate" onValueChange={(value) => handleInputChange("role", value)} disabled>
                    <SelectTrigger data-testid="select-role">
                      <SelectValue placeholder="Delegate (Public Registration)" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="delegate">Delegate</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">
                    Admin and Chair accounts must be created by system administrators.
                  </p>
                </div>
              )}

              {/* Committee (Registration only, for Delegate) */}
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="committee">Committee</Label>
                  <Select value={formData.committeeId} onValueChange={(value) => handleInputChange("committeeId", value)}>
                    <SelectTrigger data-testid="select-committee">
                      <SelectValue placeholder="Select committee" />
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
              )}

              {/* Country (Registration only, for Delegate) */}
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    data-testid="input-country"
                    type="text"
                    value={formData.country}
                    onChange={(e) => handleInputChange("country", e.target.value)}
                    placeholder="Enter your country"
                  />
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full"
                data-testid="button-submit"
                disabled={loginMutation.isPending || registerMutation.isPending}
              >
                {isLogin ? "Sign In" : "Create Account"}
              </Button>
            </form>

            <Separator className="my-4" />

            <div className="text-center">
              <Button 
                variant="ghost" 
                onClick={() => setIsLogin(!isLogin)}
                data-testid="button-toggle-mode"
              >
                {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
              </Button>
            </div>

            {/* Test Accounts */}
            {isLogin && (
              <div className="mt-6 p-4 bg-muted rounded-lg">
                <h3 className="text-sm font-medium text-foreground mb-3">Test Accounts:</h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Admin:</span>
                    <span className="font-mono">admin / admin123</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Chair:</span>
                    <span className="font-mono">chair1 / chair123</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Delegate:</span>
                    <span className="font-mono">delegate1 / del123</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
