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
import { accusedAPI } from "@/lib/api";

interface ModifyAccusedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: any;
  profileId: string;
  onSuccess: () => void;
}

const categories = [
  "Theft",
  "Assault",
  "Cybercrime",
  "Murder",
  "Rape Case",
  "Smuggling",
  "Fraud",
  "Kidnapping",
  "Other",
];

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
  const [customCategory, setCustomCategory] = useState<string>("");
  const [existingPhotos, setExistingPhotos] = useState<string[]>([]);
  const [newPhotoFiles, setNewPhotoFiles] = useState<File[]>([]);
  const [newPhotoPreviews, setNewPhotoPreviews] = useState<string[]>([]);
  const [firFile, setFirFile] = useState<File | null>(null);
  const [firPreview, setFirPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (record) {
      const recordPhotos = Array.isArray(record.photo_urls)
        ? record.photo_urls
        : record.photo_urls && typeof record.photo_urls === "string"
          ? (() => {
              try {
                const parsed = JSON.parse(record.photo_urls);
                return Array.isArray(parsed) ? parsed : [];
              } catch (e) {
                return [];
              }
            })()
          : record.photo_url
            ? [record.photo_url]
            : [];

      const isCustomCategory = record.category && !categories.includes(record.category);

      setFormData({
        firstName: record.first_name || "",
        lastName: record.last_name || "",
        email: record.email || "",
        phone1: record.phone_1 || "",
        phone2: record.phone_2 || "",
        crimeDescription: record.crime_description || "",
        category: isCustomCategory ? "Other" : record.category || "",
        status: record.status || "Punishment Stage",
      });
      setCustomCategory(isCustomCategory ? record.category : "");
      setExistingPhotos(recordPhotos);
      setNewPhotoFiles([]);
      setNewPhotoPreviews([]);
      setFirPreview(record.fir_copy_url || null);
      setFirFile(null);
    }
  }, [record]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "category" && value !== "Other") {
      setCustomCategory("");
    }
  };

  const handleNewPhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setNewPhotoFiles((prev) => [...prev, ...files]);
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setNewPhotoPreviews((prev) => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeNewPhoto = (index: number) => {
    setNewPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setNewPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const categoryValue = formData.category === "Other" && customCategory.trim() !== ""
        ? customCategory.trim()
        : formData.category;

      await accusedAPI.update(record.id, {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email || undefined,
        phone1: formData.phone1,
        phone2: formData.phone2 || undefined,
        crimeDescription: formData.crimeDescription,
        category: categoryValue,
        status: formData.status,
        photos: newPhotoFiles.length > 0 ? newPhotoFiles : undefined,
        fir: firFile || undefined,
      });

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
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent className="bg-popover">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {formData.category === "Other" && (
            <div className="space-y-2">
              <Label htmlFor="customCategory">Specify Category</Label>
              <Input
                id="customCategory"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter category"
                required
              />
            </div>
          )}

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

          {existingPhotos.length > 0 && (
            <div className="space-y-2">
              <Label>Existing Photos</Label>
              <div className="grid grid-cols-4 gap-2">
                {existingPhotos.map((photo, index) => (
                  <img
                    key={index}
                    src={photo}
                    alt={`Existing photo ${index + 1}`}
                    className="w-24 h-24 object-cover rounded"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="newPhotos">Add Additional Photos</Label>
            <Input
              id="newPhotos"
              type="file"
              accept="image/*"
              multiple
              onChange={handleNewPhotosChange}
            />
            {newPhotoPreviews.length > 0 && (
              <div className="mt-2 grid grid-cols-4 gap-2">
                {newPhotoPreviews.map((preview, index) => (
                  <div key={index} className="relative">
                    <img
                      src={preview}
                      alt={`New photo ${index + 1}`}
                      className="w-24 h-24 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => removeNewPhoto(index)}
                      className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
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
