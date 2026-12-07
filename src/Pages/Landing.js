import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tractor, Users, Sprout, ArrowRight, CheckCircle, Loader2, Check } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function Landing() {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState(null);
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const checkAuthAndSetup = async () => {
      try {
        const isAuth = await base44.auth.isAuthenticated();
        if (isAuth) {
          const user = await base44.auth.me();
          
          // Check if user just logged in and needs role assignment
          const pendingRole = localStorage.getItem('pending_user_role');
          if (pendingRole && !user.user_type) {
            // Update user with selected role
            await base44.auth.updateMe({ user_type: pendingRole });
            localStorage.removeItem('pending_user_role');
            
            // Redirect based on role
            if (pendingRole === "owner") {
              navigate(createPageUrl("MyEquipment"));
            } else {
              navigate(createPageUrl("EquipmentCatalog"));
            }
            return;
          }
          
          // User already has a role, redirect them
          if (user.user_type === "owner") {
            navigate(createPageUrl("MyEquipment"));
          } else if (user.user_type === "farmer") {
            navigate(createPageUrl("EquipmentCatalog"));
          }
        }
      } catch (error) {
        console.log("Not authenticated or error:", error);
      }
    };
    checkAuthAndSetup();
  }, [navigate]);

  const handleRoleSelection = (role) => {
    setSelectedRole(role);
    setError("");
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    
    if (!selectedRole) {
      setError("Please select your role first");
      return;
    }

    if (email !== "you@farm.rent") {
      setError("Please use the email: you@farm.rent");
      return;
    }

    setIsLoading(true);
    
    // Store the selected role in localStorage so we can set it after login
    localStorage.setItem('pending_user_role', selectedRole);
    
    try {
      const redirectUrl = selectedRole === "owner" 
        ? createPageUrl("MyEquipment") 
        : createPageUrl("EquipmentCatalog");
      
      await base44.auth.redirectToLogin(redirectUrl);
    } catch (error) {
      setError("Login failed. Please try again.");
      setIsLoading(false);
      localStorage.removeItem('pending_user_role');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-emerald-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1600')] opacity-10 bg-cover bg-center"></div>
        
        <div className="relative container mx-auto px-4 py-20">
          <div className="max-w-6xl mx-auto">
            {/* Header */}
            <div className="text-center mb-16">
              <div className="flex items-center justify-center gap-3 mb-6">
                <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-2xl">
                  <Tractor className="w-10 h-10 text-green-700" />
                </div>
              </div>
              <h1 className="text-5xl md:text-6xl font-bold text-white mb-4">
                Welcome to FarmRent
              </h1>
              <p className="text-xl md:text-2xl text-green-100 mb-2">
                Modern Equipment, Traditional Values
              </p>
              <p className="text-lg text-green-200">
                Share. Rent. Grow Together.
              </p>
            </div>

            {/* Features Grid */}
            <div className="grid md:grid-cols-3 gap-6 mb-16">
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="w-12 h-12 bg-green-400 rounded-xl flex items-center justify-center mb-4">
                  <Sprout className="w-7 h-7 text-green-900" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">AI-Powered Recommendations</h3>
                <p className="text-green-100">Get smart equipment suggestions based on your crops</p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="w-12 h-12 bg-amber-400 rounded-xl flex items-center justify-center mb-4">
                  <CheckCircle className="w-7 h-7 text-amber-900" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Easy Booking</h3>
                <p className="text-green-100">Find and book equipment in just a few clicks</p>
              </div>
              
              <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20">
                <div className="w-12 h-12 bg-blue-400 rounded-xl flex items-center justify-center mb-4">
                  <Users className="w-7 h-7 text-blue-900" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">Community Sharing</h3>
                <p className="text-green-100">Connect with local farmers and equipment owners</p>
              </div>
            </div>

            {/* Login Section */}
            <div className="max-w-4xl mx-auto">
              <Card className="shadow-2xl border-0 overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white p-8">
                  <CardTitle className="text-3xl text-center">Get Started</CardTitle>
                  <CardDescription className="text-green-100 text-center text-lg">
                    Select your role and login to continue
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-8">
                  <form onSubmit={handleLogin} className="space-y-8">
                    {/* Role Selection */}
                    <div>
                      <Label className="text-lg font-semibold text-gray-700 mb-4 block">
                        I am a... *
                      </Label>
                      <div className="grid md:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => handleRoleSelection("farmer")}
                          className={`relative p-6 rounded-xl border-2 transition-all duration-300 ${
                            selectedRole === "farmer"
                              ? "border-green-600 bg-green-50 shadow-xl scale-105"
                              : "border-gray-300 hover:border-green-400 hover:bg-green-50/50 hover:scale-102"
                          }`}
                        >
                          {selectedRole === "farmer" && (
                            <div className="absolute top-3 right-3 w-8 h-8 bg-green-600 rounded-full flex items-center justify-center">
                              <Check className="w-5 h-5 text-white" />
                            </div>
                          )}
                          <Sprout className={`w-16 h-16 mx-auto mb-3 transition-colors ${
                            selectedRole === "farmer" ? "text-green-600" : "text-gray-400"
                          }`} />
                          <h3 className={`text-xl font-bold mb-1 transition-colors ${
                            selectedRole === "farmer" ? "text-green-900" : "text-gray-700"
                          }`}>Farmer</h3>
                          <p className="text-sm text-gray-600">I need to rent equipment</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleRoleSelection("owner")}
                          className={`relative p-6 rounded-xl border-2 transition-all duration-300 ${
                            selectedRole === "owner"
                              ? "border-amber-600 bg-amber-50 shadow-xl scale-105"
                              : "border-gray-300 hover:border-amber-400 hover:bg-amber-50/50 hover:scale-102"
                          }`}
                        >
                          {selectedRole === "owner" && (
                            <div className="absolute top-3 right-3 w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center">
                              <Check className="w-5 h-5 text-white" />
                            </div>
                          )}
                          <Tractor className={`w-16 h-16 mx-auto mb-3 transition-colors ${
                            selectedRole === "owner" ? "text-amber-600" : "text-gray-400"
                          }`} />
                          <h3 className={`text-xl font-bold mb-1 transition-colors ${
                            selectedRole === "owner" ? "text-amber-900" : "text-gray-700"
                          }`}>Equipment Owner</h3>
                          <p className="text-sm text-gray-600">I want to rent out my equipment</p>
                        </button>
                      </div>
                      
                      {selectedRole && (
                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-sm text-blue-800 flex items-center gap-2">
                            <CheckCircle className="w-4 h-4" />
                            <span className="font-medium">
                              Great! You've selected: <span className="capitalize font-bold">{selectedRole}</span>
                            </span>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Email Input */}
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-lg font-semibold text-gray-700">
                        Email Address *
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="you@farm.rent"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-12 text-lg"
                        required
                      />
                      <p className="text-sm text-gray-500">
                        Please use: <span className="font-mono font-semibold">you@farm.rent</span>
                      </p>
                    </div>

                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}

                    <Button
                      type="submit"
                      disabled={isLoading || !selectedRole}
                      className={`w-full h-14 text-lg font-semibold transition-all duration-300 ${
                        selectedRole === "farmer"
                          ? "bg-green-600 hover:bg-green-700"
                          : selectedRole === "owner"
                          ? "bg-amber-600 hover:bg-amber-700"
                          : "bg-gray-400 cursor-not-allowed"
                      }`}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Logging in...
                        </>
                      ) : (
                        <>
                          Continue to Dashboard
                          <ArrowRight className="w-5 h-5 ml-2" />
                        </>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}