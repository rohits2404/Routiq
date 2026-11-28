import { Outlet } from "react-router-dom";
import { MobileNav } from "../components/MobileNav";
import { Sidebar } from "../components/Sidebar";

export default function AppLayout() {
    return (
        <div className="min-h-screen">
            <Sidebar />
            <MobileNav />
            <main className="md:ml-64 px-4 md:px-8 py-6 md:py-8 pb-24 md:pb-10 max-w-6xl mx-auto">
                <Outlet />
            </main>
        </div>
    );
}
