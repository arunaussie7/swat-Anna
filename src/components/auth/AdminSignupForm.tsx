import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

const signupSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 digits"),
  designation: z.string().min(1, "Designation is required"),
  city: z.string().min(1, "City is required"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

const AdminSignupForm = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    designation: "",
    city: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    const validation = signupSchema.safeParse(formData);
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
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          emailRedirectTo: `${window.location.origin}/admin/dashboard`,
        },
      });

      if (authError) throw authError;

      if (authData.user) {
        const { error: profileError } = await supabase.from("profiles").insert({
          user_id: authData.user.id,
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          designation: formData.designation,
          city: formData.city,
          role: "admin",
        });

        if (profileError) throw profileError;

        toast({
          title: "Success",
          description: "Account created successfully!",
        });

        setTimeout(() => {
          navigate("/admin/dashboard");
        }, 1500);
      }
    } catch (error: any) {
      toast({
        title: "Signup Failed",
        description: error.message || "Could not create account",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSignup} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>First Name</Label>
          <Input value={formData.firstName} onChange={(e) => handleChange("firstName", e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>Last Name</Label>
          <Input value={formData.lastName} onChange={(e) => handleChange("lastName", e.target.value)} required />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Designation</Label>
        <Input value={formData.designation} onChange={(e) => handleChange("designation", e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Current City</Label>
        <Input value={formData.city} onChange={(e) => handleChange("city", e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Email</Label>
        <Input type="email" value={formData.email} onChange={(e) => handleChange("email", e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Mobile Number</Label>
        <Input type="tel" value={formData.phone} onChange={(e) => handleChange("phone", e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Password</Label>
        <Input type="password" value={formData.password} onChange={(e) => handleChange("password", e.target.value)} required />
      </div>
      <div className="space-y-2">
        <Label>Confirm Password</Label>
        <Input type="password" value={formData.confirmPassword} onChange={(e) => handleChange("confirmPassword", e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" disabled={loading || (formData.password !== formData.confirmPassword && formData.password !== "")}>
        {loading ? "Creating Account..." : "Sign Up"}
      </Button>
      <div className="text-center">
        <Button type="button" variant="link" onClick={() => navigate("/admin/login")}>
          Already have an account? Login
        </Button>
      </div>
    </form>
  );
};

export default AdminSignupForm;
