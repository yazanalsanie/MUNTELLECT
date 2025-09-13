import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import Navbar from "@/components/navbar";
import Dashboard from "@/components/dashboard";
import Resolutions from "@/components/resolutions";
import Submissions from "@/components/submissions";
import Committees from "@/components/committees";

export default function HomePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");

  if (!user) {
    return null;
  }

  const renderTabContent = () => {
    switch (activeTab) {
      case "dashboard":
        return <Dashboard />;
      case "resolutions":
        return <Resolutions />;
      case "submissions":
        return <Submissions />;
      case "committees":
        return <Committees />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 overflow-hidden">
        {renderTabContent()}
      </main>
    </div>
  );
}
