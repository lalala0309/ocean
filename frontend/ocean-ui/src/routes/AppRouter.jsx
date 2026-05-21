import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Link } from "react-router-dom";
import PublicLayout from "../layouts/PublicLayout";

import Index from "../pages/public/Index";
import Search from "../pages/public/Search";
import ServiceCatalog from "../pages/public/ServiceCatalog";
import ServiceRegistration from "../pages/public/ServiceRegistration";

const AppRouter = () => {
    return (
        <BrowserRouter>

            <Routes>

                {/* PUBLIC LAYOUT */}
                <Route element={<PublicLayout />}>

                    <Route path="/" element={<Index />} />

                    <Route path="/search" element={<Search />} />
                    <Route path="/service-catalog" element={<ServiceCatalog />} />
                    <Route path="/service-registration" element={<ServiceRegistration />} />

                </Route>

            </Routes>

        </BrowserRouter>
    );
};

export default AppRouter;