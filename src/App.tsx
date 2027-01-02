import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLocation, BrowserRouter, Routes, Route } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";
import ProjectSettingsPage from "./pages/ProjectSettingsPage";
import InstallPage from "./pages/InstallPage";
import NotFound from "./pages/NotFound";
import KitchenPlannerPage from "./pages/KitchenPlannerPage";
import ManualDrawingPage from "./pages/ManualDrawingPage";

import AccountPage from "./pages/AccountPage";
import { WorkshopCloudProvider } from "./contexts/WorkshopCloud";

// Nova adresa (drugi izbor namjestaja) pokrece svjez planer.
function Planner() { return <KitchenPlannerPage key={useLocation().search} />; }

const queryClient = new QueryClient();

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-center" />
        <WorkshopCloudProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Planner />} />
            <Route path="/index" element={<ProjectsPage />} />
            <Route path="/project/:id" element={<ProjectDetailPage />} />
            <Route path="/project/:id/settings" element={<ProjectSettingsPage />} />
            <Route path="/projects" element={<ProjectsPage listing />} />
            <Route path="/account" element={<AccountPage />} />
            <Route path="/reset-password" element={<AccountPage reset />} />
            <Route path="/install" element={<InstallPage />} />
            <Route path="/kitchen" element={<KitchenPlannerPage />} />
            <Route path="/demo" element={<KitchenPlannerPage demo />} />
            <Route path="/drawing" element={<ManualDrawingPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        </WorkshopCloudProvider>
      </TooltipProvider>
    </QueryClientProvider>
  </ErrorBoundary>
);

export default App;
