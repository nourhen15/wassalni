package tn.youssef.paymentservice.enums;

public enum RefundStatus {
    REQUESTED,    // Refund requested, awaiting approval
    APPROVED,     // Approved, refund will be processed
    REJECTED,     // Denied by admin/system
    FAILED        // Approved but provider failed to process
}
