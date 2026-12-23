"use client";

import { ThemeProvider, useTheme } from "next-themes";
import { ToastContainer, Zoom } from "react-toastify";
import { StoreProvider } from "@/hooks/use-store";

function ThemedToastContainer() {
  const { resolvedTheme } = useTheme();
  return (
    <ToastContainer
      position="top-center"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      transition={Zoom}
    />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <StoreProvider>
        {children}
        <ThemedToastContainer />
      </StoreProvider>
    </ThemeProvider>
  );
}
