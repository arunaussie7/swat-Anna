import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { generatePDF } from "@/lib/pdfGenerator";
import { supabase } from "@/integrations/supabase/client";

interface GeneratePDFDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
  officerName?: string;
  designation?: string;
  role?: string;
}

const GeneratePDFDialog = ({
  open,
  onOpenChange,
  profileId,
  officerName,
  designation,
  role,
}: GeneratePDFDialogProps) => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      toast({
        title: "Error",
        description: "Please select both start and end dates",
        variant: "destructive",
      });
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999); // Include full end date

    if (start > end) {
      toast({
        title: "Error",
        description: "Start date must be before end date",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      let query = supabase
        .from("accused_records")
        .select(`
          *,
          registered_officer:profiles!accused_records_registered_by_fkey(first_name, last_name),
          modified_officer:profiles!accused_records_modified_by_fkey(first_name, last_name)
        `)
        .gte("registered_at", start.toISOString())
        .lte("registered_at", end.toISOString())
        .order("registered_at", { ascending: false });

      const { data: records, error } = await query;

      if (error) throw error;

      if (!records || records.length === 0) {
        toast({
          title: "No Records",
          description: "No records found in the selected date range",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      await generatePDF(records, {
        startDate: start,
        endDate: end,
        role,
        officerName: officerName || "Unknown",
        designation: designation || "Unknown",
      });

      toast({
        title: "Success",
        description: "PDF generated successfully",
      });

      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate PDF",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate PDF Report</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleGenerate} disabled={loading}>
            {loading ? "Generating..." : "Generate PDF"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default GeneratePDFDialog;

