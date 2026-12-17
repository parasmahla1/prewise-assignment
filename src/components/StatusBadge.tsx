import type { RequestStatus } from "@/domain/request";

const STATUS_ORDER: RequestStatus[] = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
];

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className="badge" data-status={status}>
      {status}
    </span>
  );
}

export { STATUS_ORDER };
