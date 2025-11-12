import { useState } from "react";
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
import { z } from "zod";

const accusedSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone1: z.string().min(10, "Phone number must be at least 10 digits"),
  phone2: z.string().optional(),
  crimeDescription: z.string().min(1, "Crime description is required"),
  category: z.string().min(1, "Category is required"),
});

interface AddAccusedDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profileId: string;
}

const AddAccusedDialog = ({ open, onOpenChange, profileId }: AddAccusedDialogProps) => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone1: "",
    phone2: "",
    crimeDescription: "",
    category: "",
  });
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [firFile, setFirFile] = useState<File | null>(null);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [firPreview, setFirPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [customCategory, setCustomCategory] = useState<string>("");
  const { toast } = useToast();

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

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setPhotoFiles((prev) => [...prev, ...files]);
      files.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreviews((prev) => [...prev, reader.result as string]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removePhoto = (index: number) => {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => prev.filter((_, i) => i !== index));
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
    } else {
      setFirPreview(null);
    }
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = accusedSchema.safeParse(formData);
    if (!validation.success) {
      toast({
        title: "Validation Error",
        description: validation.error.errors[0].message,
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const isOther = formData.category === "Other" && customCategory.trim() !== "";
      await accusedAPI.create({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email || undefined,
        phone1: formData.phone1,
        phone2: formData.phone2 || undefined,
        crimeDescription: formData.crimeDescription,
        category: isOther ? customCategory.trim() : formData.category,
        photos: photoFiles.length > 0 ? photoFiles : undefined,
        fir: firFile || undefined,
      });

      toast({
        title: "Success",
        description: "Accused record added successfully",
      });

      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        phone1: "",
        phone2: "",
        crimeDescription: "",
        category: "",
      });
      setPhotoFiles([]);
      setFirFile(null);
      setPhotoPreviews([]);
      setFirPreview(null);
      setCustomCategory("");
      onOpenChange(false);
      window.location.reload();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add accused record",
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
          <DialogTitle>Add New Accused</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input
                id="firstName"
                value={formData.firstName}
                onChange={(e) => handleChange("firstName", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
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
              <Label htmlFor="phone1">Phone Number 1 *</Label>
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
            <Label htmlFor="category">Category *</Label>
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
            <Label htmlFor="crimeDescription">Crime Description *</Label>
            <Textarea
              id="crimeDescription"
              value={formData.crimeDescription}
              onChange={(e) => handleChange("crimeDescription", e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="photos">Accused Photos (Multiple)</Label>
            <Input
              id="photos"
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoChange}
            />
            {photoPreviews.length > 0 && (
              <div className="mt-2 grid grid-cols-4 gap-2">
                {photoPreviews.map((preview, index) => (
                  <div key={index} className="relative">
                    <img
                      src={preview}
                      alt={`Photo ${index + 1}`}
                      className="w-24 h-24 object-cover rounded"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(index)}
                      className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4">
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
                  {firFile?.type === 'application/pdf' ? (
                    <div className="text-sm text-muted-foreground">PDF file selected</div>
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
              {loading ? "Adding..." : "Add Accused"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AddAccusedDialog;
