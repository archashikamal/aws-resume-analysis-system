import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Analyze from "./pages/Analyze";
import DesignSystem from "./pages/DesignSystem";
import History from "./pages/History";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";
import Report from "./pages/Report";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="analyze" element={<Analyze />} />
        <Route path="report/:id" element={<Report />} />
        <Route path="history" element={<History />} />
        <Route path="design" element={<DesignSystem />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
