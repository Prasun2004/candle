import { Navigate, Route, Routes } from "react-router-dom";
import Store from "./Store.jsx";
import Admin from "./Admin.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Store />} />
      <Route path="/admin/*" element={<Admin />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
