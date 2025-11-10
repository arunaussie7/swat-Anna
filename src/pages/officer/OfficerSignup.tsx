import { Card } from "@/components/ui/card";
import { Shield } from "lucide-react";
import OfficerSignupForm from "@/components/auth/OfficerSignupForm";

const OfficerSignup = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl p-8">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-12 w-12 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2">
            Branch Police Station Registration
          </h1>
          <p className="text-muted-foreground">
            Create your account to access the system
          </p>
        </div>

        <OfficerSignupForm />
      </Card>
    </div>
  );
};

export default OfficerSignup;
