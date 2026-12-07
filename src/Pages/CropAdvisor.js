import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Lightbulb, Loader2, Sprout, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function CropAdvisor() {
  const [cropName, setCropName] = useState("");
  const [recommendations, setRecommendations] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleGetRecommendations = async (e) => {
    e.preventDefault();
    if (!cropName.trim()) return;

    setIsLoading(true);
    try {
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `You are an agricultural equipment advisor. A farmer wants to grow ${cropName}. 
        Provide a comprehensive list of farming equipment needed throughout the crop cycle.
        For each equipment, explain when and why it's needed.
        Include equipment for: land preparation, sowing, irrigation, pest control, fertilization, harvesting, and post-harvest processing.`,
        response_json_schema: {
          type: "object",
          properties: {
            crop_name: { type: "string" },
            equipment_list: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  equipment_name: { type: "string" },
                  category: { type: "string" },
                  stage: { type: "string" },
                  purpose: { type: "string" },
                  importance: { type: "string", enum: ["essential", "recommended", "optional"] }
                }
              }
            },
            additional_tips: { type: "string" }
          }
        }
      });

      setRecommendations(result);
    } catch (error) {
      console.error("Error getting recommendations:", error);
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
            <Lightbulb className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-green-900 mb-3">
            AI Crop Advisor
          </h1>
          <p className="text-xl text-gray-600">
            Get smart equipment recommendations for your crops
          </p>
        </div>

        {/* Input Form */}
        <Card className="shadow-xl border-0 mb-8 overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-green-600 to-green-700 text-white">
            <CardTitle className="text-2xl">Tell us about your crop</CardTitle>
          </CardHeader>
          <CardContent className="p-8">
            <form onSubmit={handleGetRecommendations} className="space-y-6">
              <div>
                <label className="text-lg font-semibold text-gray-700 mb-3 block">
                  What crop are you planning to grow?
                </label>
                <div className="relative">
                  <Sprout className="absolute left-4 top-1/2 transform -translate-y-1/2 text-green-600 w-6 h-6" />
                  <Input
                    placeholder="e.g., Paddy, Wheat, Cotton, Corn..."
                    value={cropName}
                    onChange={(e) => setCropName(e.target.value)}
                    className="pl-14 h-14 text-lg border-2 border-gray-200 focus:border-green-500"
                    required
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading || !cropName.trim()}
                className="w-full h-14 text-lg bg-green-600 hover:bg-green-700 font-semibold"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    Get Equipment Recommendations
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Recommendations */}
        {recommendations && (
          <div className="space-y-6 animate-in fade-in duration-500">
            <Card className="shadow-xl border-0 overflow-hidden">
              <CardHeader className="bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                <CardTitle className="text-2xl">
                  Equipment Recommendations for {recommendations.crop_name}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-8">
                <div className="space-y-6">
                  {recommendations.equipment_list?.map((equipment, index) => (
                    <div
                      key={index}
                      className="p-6 rounded-xl border-2 border-gray-100 hover:border-green-200 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <h3 className="text-xl font-bold text-gray-900 mb-1">
                            {equipment.equipment_name}
                          </h3>
                          <p className="text-sm text-gray-600">
                            {equipment.category} • {equipment.stage}
                          </p>
                        </div>
                        <Badge
                          className={
                            equipment.importance === "essential"
                              ? "bg-red-100 text-red-700"
                              : equipment.importance === "recommended"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-blue-100 text-blue-700"
                          }
                        >
                          {equipment.importance}
                        </Badge>
                      </div>
                      <p className="text-gray-700 leading-relaxed">
                        {equipment.purpose}
                      </p>
                    </div>
                  ))}
                </div>

                {recommendations.additional_tips && (
                  <div className="mt-8 p-6 bg-green-50 rounded-xl border-2 border-green-200">
                    <h4 className="font-bold text-green-900 mb-2 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5" />
                      Additional Tips
                    </h4>
                    <p className="text-gray-700 leading-relaxed">
                      {recommendations.additional_tips}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}