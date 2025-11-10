import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import RoleSelection from "./pages/RoleSelection";
import OfficerLogin from "./pages/officer/OfficerLogin";
import OfficerSignup from "./pages/officer/OfficerSignup";
import OfficerDashboard from "./pages/officer/OfficerDashboard";
import HigherOfficerLogin from "./pages/higher-officer/HigherOfficerLogin";
import HigherOfficerSignup from "./pages/higher-officer/HigherOfficerSignup";
import HigherOfficerDashboard from "./pages/higher-officer/HigherOfficerDashboard";
import AdminSignup from "./pages/admin/AdminSignup";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RoleSelection />} />
          <Route path="/officer/login" element={<OfficerLogin />} />
          <Route path="/officer/signup" element={<OfficerSignup />} />
          <Route path="/officer/dashboard" element={<OfficerDashboard />} />
          <Route path="/higher-officer/login" element={<HigherOfficerLogin />} />
          <Route path="/higher-officer/signup" element={<HigherOfficerSignup />} />
          <Route path="/higher-officer/dashboard" element={<HigherOfficerDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin/signup" element={<AdminSignup />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
