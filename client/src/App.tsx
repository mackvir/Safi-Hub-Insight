import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import OperationalDashboard from "./pages/OperationalDashboard";
import IngestionPage from "./pages/IngestionPage";
import GovernancePage from "./pages/GovernancePage";

import AdminPage from "./pages/AdminPage";
import DynamicDashboardView from "./pages/DynamicDashboardView";

function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path={"/"} component={OperationalDashboard} />
      <Route path={"/operational"} component={OperationalDashboard} />
      <Route path={"/dashboard/:slug"} component={DynamicDashboardView} />
      <Route path={"/ingestion"} component={IngestionPage} />
      <Route path={"/governance"} component={GovernancePage} /> 
      <Route path={"/admin"} component={AdminPage} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
