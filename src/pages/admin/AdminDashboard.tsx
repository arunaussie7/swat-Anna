import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { authAPI, accusedAPI } from "@/lib/api";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const [officers, setOfficers] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRecord, setSelectedRecord] = useState<any>(null);
  const [showPDFDialog, setShowPDFDialog] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    checkAuth();
    fetchRecords();
    fetchOfficers();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('auth_token');
    if (!token) {
      navigate("/admin/login");
      return;
    }
    try {
      const profileData = await authAPI.getProfile();
      if (profileData.role !== "admin") {
        toast({ title: "Access Denied", variant: "destructive" });
        authAPI.logout();
        navigate("/");
        return;
      }
      setProfile(profileData);
    } catch (error) {
      navigate("/admin/login");
    }
  };

  const fetchRecords = async () => {
    try {
      const data = await accusedAPI.getAll();
      setRecords(data);
    } catch (error) {
      console.error('Error fetching records:', error);
    }
  };

  const fetchOfficers = async () => {
    try {
      const data = await authAPI.getAllOfficers();
      setOfficers(data);
    } catch (error) {
      console.error('Error fetching officers:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this record?")) {
      try {
        await accusedAPI.delete(id);
        toast({ title: "Success", description: "Record deleted" });
        fetchRecords();
      } catch (error: any) {
        toast({ title: "Error", description: error.message, variant: "destructive" });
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
            <Button variant="secondary" size="sm" onClick={() => { authAPI.logout(); navigate("/"); }}>
              <LogOut className="h-4 w-4 mr-2" />Logout
            </Button>
          </div>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="records" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="records">Accused Records</TabsTrigger>
            <TabsTrigger value="officers">All Officers</TabsTrigger>
          </TabsList>
          
          <TabsContent value="records">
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
                    {record.photo_url || (record.photo_urls && record.photo_urls.length > 0) ? (
                      <div className="relative">
                        <img
                          src={record.photo_url || record.photo_urls[0]}
                          alt={`${record.first_name} ${record.last_name}`}
                          className="w-12 h-12 object-cover rounded"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = "/placeholder.svg";
                          }}
                        />
                        {record.photo_urls && record.photo_urls.length > 1 && (
                          <div className="absolute -top-1 -right-1 bg-blue-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                            {record.photo_urls.length}
                          </div>
                        )}
                      </div>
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
          </TabsContent>

          <TabsContent value="officers">
            <Card className="p-6">
              <h2 className="text-xl font-semibold mb-4">All Officers</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Photo</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>City</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {officers.map((officer) => (
                    <TableRow key={officer.id}>
                      <TableCell>
                        {officer.photo_url ? (
                          <img
                            src={officer.photo_url}
                            alt={`${officer.first_name} ${officer.last_name}`}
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
                      <TableCell className="font-medium">{officer.first_name} {officer.last_name}</TableCell>
                      <TableCell>{officer.email}</TableCell>
                      <TableCell>{officer.phone}</TableCell>
                      <TableCell>{officer.designation}</TableCell>
                      <TableCell>
                        <Badge variant={officer.role === 'admin' ? 'default' : officer.role === 'higher_officer' ? 'secondary' : 'outline'}>
                          {officer.role === 'admin' ? 'Admin' : officer.role === 'higher_officer' ? 'Higher Officer' : 'Branch Officer'}
                        </Badge>
                      </TableCell>
                      <TableCell>{officer.city || 'N/A'}</TableCell>
                      <TableCell>{new Date(officer.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>
        </Tabs>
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
