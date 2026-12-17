import type { RequestStatus } from "@/domain/request";

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className="badge" data-status={status}>
      {status}
    </span>
  );
}
