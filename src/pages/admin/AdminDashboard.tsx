import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { LogOut, FileText, Search, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import ModifyAccusedDialog from "@/components/officer/ModifyAccusedDialog";
import GeneratePDFDialog from "@/components/GeneratePDFDialog";

const AdminDashboard = () => {
  const [profile, setProfile] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [showPDFDialog, setShowPDFDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
    fetchRecords();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/admin/login");
      return;
    }
    const { data: profileData } = await supabase.from("profiles").select("*").eq("user_id", session.user.id).single();
    if (profileData?.role !== "admin") {
      toast({ title: "Access Denied", variant: "destructive" });
      await supabase.auth.signOut();
      navigate("/");
      return;
    }
    setProfile(profileData);
  };

  const fetchRecords = async () => {
    const { data } = await supabase.from("accused_records").select(`
      *,
      registered_officer:profiles!accused_records_registered_by_fkey(first_name, last_name),
      modified_officer:profiles!accused_records_modified_by_fkey(first_name, last_name)
    `).order("registered_at", { ascending: false });
    if (data) setRecords(data);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this record?")) {
      const { error } = await supabase.from("accused_records").delete().eq("id", id);
      if (!error) {
        toast({ title: "Success", description: "Record deleted" });
        fetchRecords();
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Released": return <Badge className="bg-success text-success-foreground">Released</Badge>;
      case "Punishment Stage": return <Badge variant="destructive">Punishment Stage</Badge>;
      default: return <Badge variant="secondary">Pending</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground shadow-md">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Admin Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-semibold">{profile?.first_name} {profile?.last_name}</p>
              <p className="text-sm opacity-90">{profile?.designation}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={async () => { await supabase.auth.signOut(); navigate("/"); }}>
              <LogOut className="h-4 w-4 mr-2" />Logout
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 flex gap-4 justify-between">
          <div className="flex-1 max-w-md relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search records..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
          </div>
          <Button variant="outline" onClick={() => setShowPDFDialog(true)}><FileText className="h-4 w-4 mr-2" />Generate PDF</Button>
        </div>
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">All Records</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Photo</TableHead>
                <TableHead>Accused Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Registered By</TableHead>
                <TableHead>Modified By</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.filter(r => !searchQuery || r.first_name.toLowerCase().includes(searchQuery.toLowerCase()) || r.last_name.toLowerCase().includes(searchQuery.toLowerCase())).map((record) => (
                <TableRow key={record.id}>
                  <TableCell>
                    {record.photo_url ? (
                      <img
                        src={record.photo_url}
                        alt={`${record.first_name} ${record.last_name}`}
                        className="w-12 h-12 object-cover rounded"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = "/placeholder.svg";
                        }}
                      />
                    ) : (
                      <div className="w-12 h-12 bg-muted rounded flex items-center justify-center text-xs text-muted-foreground">
                        No Photo
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{record.first_name} {record.last_name}</TableCell>
                  <TableCell>{record.category}</TableCell>
                  <TableCell>{record.registered_officer ? `${record.registered_officer.first_name} ${record.registered_officer.last_name}` : "N/A"}</TableCell>
                  <TableCell>{record.modified_officer ? `${record.modified_officer.first_name} ${record.modified_officer.last_name}` : "N/A"}</TableCell>
                  <TableCell>{getStatusBadge(record.status)}</TableCell>
                  <TableCell>{new Date(record.registered_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedRecord(record)}>Modify</Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(record.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </main>
      {selectedRecord && <ModifyAccusedDialog open={!!selectedRecord} onOpenChange={(open) => !open && setSelectedRecord(null)} record={selectedRecord} profileId={profile?.id} onSuccess={fetchRecords} />}
      <GeneratePDFDialog
        open={showPDFDialog}
        onOpenChange={setShowPDFDialog}
        profileId={profile?.id}
        officerName={profile ? `${profile.first_name} ${profile.last_name}` : undefined}
        designation={profile?.designation}
        role="admin"
      />
    </div>
  );
};

export default AdminDashboard;
