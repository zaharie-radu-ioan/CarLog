import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import RemindersPage from "./pages/RemindersPage.jsx";
import ReminderDetailPage from "./pages/ReminderDetailPage.jsx";
import GaragePage from "./pages/GaragePage.jsx";
import CarDetailPage from "./pages/CarDetailPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<RemindersPage />} />
        <Route path="/reminders/:id" element={<ReminderDetailPage />} />
        <Route path="/garage" element={<GaragePage />} />
        <Route path="/cars/:id" element={<CarDetailPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}