import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import EquipmentDetail from "@/pages/equipment-detail";
import Comparison from "@/pages/comparison";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/equipment/:id" component={EquipmentDetail} />
      <Route path="/comparison" component={Comparison} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
