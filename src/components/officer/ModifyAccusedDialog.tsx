import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface ModifyAccusedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: any;
  profileId: string;
  onSuccess: () => void;
}

const ModifyAccusedDialog = ({
  open,
  onOpenChange,
  record,
  profileId,
  onSuccess,
}: ModifyAccusedDialogProps) => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone1: "",
    phone2: "",
    crimeDescription: "",
    category: "",
    status: "",
  });
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [firFile, setFirFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [firPreview, setFirPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (record) {
      setFormData({
        firstName: record.first_name || "",
        lastName: record.last_name || "",
        email: record.email || "",
        phone1: record.phone_1 || "",
        phone2: record.phone_2 || "",
        crimeDescription: record.crime_description || "",
        category: record.category || "",
        status: record.status || "Punishment Stage",
      });
      setPhotoPreview(record.photo_url || null);
      setFirPreview(record.fir_copy_url || null);
    }
  }, [record]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setPhotoFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFirChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setFirFile(file);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFirPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const uploadFile = async (file: File, bucket: string) => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, { upsert: false });

    if (error) throw error;
    
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(fileName);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Track changes for modifications table
      const oldRecord = record;
      const changes: any = {};

      if (oldRecord.first_name !== formData.firstName) changes.first_name = { old: oldRecord.first_name, new: formData.firstName };
      if (oldRecord.last_name !== formData.lastName) changes.last_name = { old: oldRecord.last_name, new: formData.lastName };
      if (oldRecord.email !== formData.email) changes.email = { old: oldRecord.email, new: formData.email };
      if (oldRecord.phone_1 !== formData.phone1) changes.phone_1 = { old: oldRecord.phone_1, new: formData.phone1 };
      if (oldRecord.phone_2 !== formData.phone2) changes.phone_2 = { old: oldRecord.phone_2, new: formData.phone2 };
      if (oldRecord.category !== formData.category) changes.category = { old: oldRecord.category, new: formData.category };
      if (oldRecord.status !== formData.status) changes.status = { old: oldRecord.status, new: formData.status };
      if (oldRecord.crime_description !== formData.crimeDescription) changes.crime_description = { old: oldRecord.crime_description, new: formData.crimeDescription };

      let photoUrl = record.photo_url;
      let firUrl = record.fir_copy_url;

      if (photoFile) {
        photoUrl = await uploadFile(photoFile, "accused-photos");
        changes.photo_url = { old: oldRecord.photo_url, new: photoUrl };
      }

      if (firFile) {
        firUrl = await uploadFile(firFile, "fir-copies");
        changes.fir_copy_url = { old: oldRecord.fir_copy_url, new: firUrl };
      }

      const updateData: any = {
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email || null,
        phone_1: formData.phone1,
        phone_2: formData.phone2 || null,
        crime_description: formData.crimeDescription,
        category: formData.category,
        status: formData.status,
        modified_by: profileId,
      };

      if (photoUrl !== record.photo_url) updateData.photo_url = photoUrl;
      if (firUrl !== record.fir_copy_url) updateData.fir_copy_url = firUrl;

      const { error } = await supabase
        .from("accused_records")
        .update(updateData)
        .eq("id", record.id);

      if (error) throw error;

      // Create modification entry if there are changes
      if (Object.keys(changes).length > 0) {
        await supabase.from("modifications").insert({
          accused_id: record.id,
          modified_by: profileId,
          changes: changes,
        });
      }

      toast({
        title: "Success",
        description: "Accused record updated successfully",
      });

      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update record",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modify Accused Record</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => handleChange("firstName", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name</Label>
              <Input
                id="lastName"
                value={formData.lastName}
                onChange={(e) => handleChange("lastName", e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone1">Phone Number 1</Label>
              <Input
                id="phone1"
                type="tel"
                value={formData.phone1}
                onChange={(e) => handleChange("phone1", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone2">Phone Number 2</Label>
              <Input
                id="phone2"
                type="tel"
                value={formData.phone2}
                onChange={(e) => handleChange("phone2", e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select value={formData.category} onValueChange={(value) => handleChange("category", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {["Theft", "Assault", "Cybercrime", "Murder", "Rape Case", "Smuggling", "Fraud", "Kidnapping", "Other"].map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="crimeDescription">Crime Description</Label>
            <Textarea
              id="crimeDescription"
              value={formData.crimeDescription}
              onChange={(e) => handleChange("crimeDescription", e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                <SelectItem value="Released">Released</SelectItem>
                <SelectItem value="Punishment Stage">Punishment Stage</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="photo">Accused Photo</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
              />
              {photoPreview && (
                <div className="mt-2">
                  <img
                    src={photoPreview}
                    alt="Photo preview"
                    className="w-24 h-24 object-cover rounded"
                  />
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="fir">FIR Copy</Label>
              <Input
                id="fir"
                type="file"
                accept="image/*,.pdf"
                onChange={handleFirChange}
              />
              {firPreview && (
                <div className="mt-2">
                  {firPreview.endsWith('.pdf') ? (
                    <a href={firPreview} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 underline">
                      View FIR PDF
                    </a>
                  ) : (
                    <img
                      src={firPreview}
                      alt="FIR preview"
                      className="w-24 h-24 object-cover rounded"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Updating..." : "Update Record"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default ModifyAccusedDialog;
