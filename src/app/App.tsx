import { Route, Routes, Navigate } from "react-router-dom";
import HomePage from "../pages/HomePage";
import PlayPage from "../pages/PlayPage";
import ResultsPage from "../pages/ResultsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/play" element={<PlayPage />} />
      <Route path="/results" element={<ResultsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
