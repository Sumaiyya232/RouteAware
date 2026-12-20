import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Skeleton } from './components/ui/States';
import { CatGuide } from './components/guide/CatGuide';

const Landing = lazy(() => import('./pages/Landing'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const RouteExplorer = lazy(() => import('./pages/RouteExplorer'));
const RouteDetail = lazy(() => import('./pages/RouteDetail'));
const Weather = lazy(() => import('./pages/Weather'));
const RoadConditions = lazy(() => import('./pages/RoadConditions'));
const Analytics = lazy(() => import('./pages/Analytics'));
const About = lazy(() => import('./pages/About'));
const NotFound = lazy(() => import('./pages/NotFound'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function PageLoader() {
  return (
    <div className="min-h-screen bg-cream p-8 max-w-[1280px] mx-auto space-y-6">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-64 w-full" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/routes" element={<RouteExplorer />} />
            <Route path="/routes/:id" element={<RouteDetail />} />
            <Route path="/weather" element={<Weather />} />
            <Route path="/road-conditions" element={<RoadConditions />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <CatGuide />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
