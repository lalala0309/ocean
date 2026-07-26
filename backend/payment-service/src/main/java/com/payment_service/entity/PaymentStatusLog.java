package com.payment_service.entity;

import com.payment_service.enums.PaymentStatus;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(
        name = "payment_status_logs",
        indexes = {
                @Index(
                        name = "idx_payment_logs_payment_id",
                        columnList = "payment_id"
                ),
                @Index(
                        name = "idx_payment_logs_changed_at",
                        columnList = "changed_at"
                )
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentStatusLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_log_id")
    private Long paymentLogId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(
            name = "payment_id",
            nullable = false
    )
    private Payment payment;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "old_status",
            length = 30
    )
    private PaymentStatus oldStatus;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "new_status",
            nullable = false,
            length = 30
    )
    private PaymentStatus newStatus;

    @Column(
            name = "changed_by",
            nullable = false,
            length = 100
    )
    private String changedBy;

    @Column(
            name = "note",
            length = 255
    )
    private String note;

    @CreationTimestamp
    @Column(
            name = "changed_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime changedAt;
}