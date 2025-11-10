import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, FileText, Search } from "lucide-react";
import HigherOfficerTable from "@/components/higher-officer/HigherOfficerTable";
import GeneratePDFDialog from "@/components/GeneratePDFDialog";

const HigherOfficerDashboard = () => {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showPDFDialog, setShowPDFDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session) {
      navigate("/higher-officer/login");
      return;
    }

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", session.user.id)
      .single();

    if (profileData?.role !== "higher_officer") {
      toast({
        title: "Access Denied",
        description: "You do not have permission to access this page",
        variant: "destructive",
      });
      await supabase.auth.signOut();
      navigate("/");
      return;
    }

    setProfile(profileData);
    setLoading(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground shadow-md">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Police Record System - Higher Officer</h1>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold">
                {profile?.first_name} {profile?.last_name}
              </p>
              <p className="text-sm opacity-90">{profile?.designation}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
          <div className="flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, category, or keyword..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Button variant="outline" onClick={() => setShowPDFDialog(true)}>
            <FileText className="h-4 w-4 mr-2" />
            Generate PDF
          </Button>
        </div>

        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">All Branch Records</h2>
          <HigherOfficerTable searchQuery={searchQuery} profileId={profile?.id} />
        </Card>
      </main>
      <GeneratePDFDialog
        open={showPDFDialog}
        onOpenChange={setShowPDFDialog}
        profileId={profile?.id}
        officerName={profile ? `${profile.first_name} ${profile.last_name}` : undefined}
        designation={profile?.designation}
        role="higher_officer"
      />
    </div>
  );
};

export default HigherOfficerDashboard;
