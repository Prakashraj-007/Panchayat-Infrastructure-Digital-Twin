import type { RepairRequest, WorkStatus } from '../api'

export const statusLabel: Record<WorkStatus, string> = {
  proposed: 'Proposed',
  approved: 'Approved, not started',
  in_progress: 'In progress',
  awaiting_check: 'Waiting for check',
  completed: 'Completed',
}

export const requestLabel: Record<RepairRequest['status'], string> = { requested: 'Requested', approved: 'Approved', rejected: 'Rejected' }
