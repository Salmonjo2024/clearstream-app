import { create } from "zustand";

type View = "overview" | "shipments" | "cs" | "pib" | "customs" | "operations" | "exceptions";

type WorkspaceState = {
  view: View;
  sidebarOpen: boolean;
  setView: (view: View) => void;
  toggleSidebar: () => void;
  closeSidebar: () => void;
};

export const useWorkspace = create<WorkspaceState>((set) => ({
  view: "overview",
  sidebarOpen: false,
  setView: (view) => set({ view, sidebarOpen: false }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  closeSidebar: () => set({ sidebarOpen: false }),
}));
