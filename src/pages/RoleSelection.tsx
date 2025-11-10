import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Building2, UserCog } from "lucide-react";

const RoleSelection = () => {
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<string>("");

  const roles = [
    {
      id: "admin",
      title: "Admin / Assistant Commissioner",
      description: "Full system access and oversight",
      icon: Shield,
      path: "/admin/login",
    },
    {
      id: "branch_officer",
      title: "Branch Police Station",
      description: "Manage accused records in your branch",
      icon: Building2,
      path: "/officer/login",
    },
    {
      id: "higher_officer",
      title: "Higher-Rank Officer",
      description: "Review and modify branch records",
      icon: UserCog,
      path: "/higher-officer/login",
    },
  ];

  const handleProceed = () => {
    const role = roles.find((r) => r.id === selectedRole);
    if (role) {
      navigate(role.path);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <Shield className="h-16 w-16 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Police Department Record System
          </h1>
          <p className="text-muted-foreground">
            Select your role to access the system
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3 mb-6">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <Card
                key={role.id}
                className={`p-6 cursor-pointer transition-all hover:shadow-lg ${
                  selectedRole === role.id
                    ? "border-primary border-2 bg-primary/5"
                    : "border-border"
                }`}
                onClick={() => setSelectedRole(role.id)}
              >
                <div className="text-center">
                  <div className="flex justify-center mb-4">
                    <Icon className="h-12 w-12 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2 text-foreground">
                    {role.title}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {role.description}
                  </p>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="text-center">
          <Button
            onClick={handleProceed}
            disabled={!selectedRole}
            size="lg"
            className="px-8"
          >
            Proceed to Login
          </Button>
        </div>
      </div>
    </div>
  );
};

export default RoleSelection;
