import { queryOptions } from "@tanstack/react-query";
import { workspaceData } from "./shipments.functions";
export const workspaceQuery = () => queryOptions({queryKey:["shipment-workspace"],queryFn:()=>workspaceData(),staleTime:15000});
export type WorkspaceData = Awaited<ReturnType<typeof workspaceData>>;