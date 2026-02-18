import "./globals.css";
import Providers from "@/components/providers";
import { Toaster } from "sonner";
import DashboardWrapper from "@/components/dashboard-wrapper";

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="id">
            <body className="font-sans antialiased">
                <Providers>
                    <DashboardWrapper>
                        {children}
                    </DashboardWrapper>
                </Providers>
                <Toaster position="top-center" richColors />
            </body>
        </html>
    );
}
