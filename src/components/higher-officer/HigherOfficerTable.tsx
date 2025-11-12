import { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { accusedAPI } from "@/lib/api";
import { Pencil } from "lucide-react";
import ModifyAccusedDialog from "../officer/ModifyAccusedDialog";

interface HigherOfficerTableProps {
  searchQuery: string;
  profileId: string;
}

const HigherOfficerTable = ({ searchQuery, profileId }: HigherOfficerTableProps) => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState<any>(null);

  useEffect(() => {
    fetchRecords();
  }, [searchQuery]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await accusedAPI.getAll({ search: searchQuery });
      setRecords(data);
    } catch (error) {
      console.error('Error fetching records:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Released":
        return <Badge className="bg-success text-success-foreground">Released</Badge>;
      case "Punishment Stage":
        return <Badge variant="destructive">Punishment Stage</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  if (loading) {
    return <p className="text-center py-4">Loading records...</p>;
  }

  if (records.length === 0) {
    return (
      <p className="text-center py-4 text-muted-foreground">
        No accused records found
      </p>
    );
  }

  return (
    <>
      <div className="overflow-x-auto">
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
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((record) => (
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
                <TableCell className="font-medium">
                  {record.first_name} {record.last_name}
                </TableCell>
                <TableCell>{record.category}</TableCell>
                <TableCell>
                  {record.registered_officer
                    ? `${record.registered_officer.first_name} ${record.registered_officer.last_name}`
                    : "N/A"}
                </TableCell>
                <TableCell>
                  {record.modified_officer
                    ? `${record.modified_officer.first_name} ${record.modified_officer.last_name}`
                    : "N/A"}
                </TableCell>
                <TableCell>{getStatusBadge(record.status)}</TableCell>
                <TableCell>
                  {new Date(record.registered_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedRecord(record)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {selectedRecord && (
        <ModifyAccusedDialog
          open={!!selectedRecord}
          onOpenChange={(open) => !open && setSelectedRecord(null)}
          record={selectedRecord}
          profileId={profileId}
          onSuccess={fetchRecords}
        />
      )}
    </>
  );
};

export default HigherOfficerTable;
