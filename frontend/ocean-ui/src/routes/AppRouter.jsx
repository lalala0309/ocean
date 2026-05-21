import { BrowserRouter, Routes, Route } from "react-router-dom";

import Index from "../pages/public/Index";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";

const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
};

export default AppRouter;