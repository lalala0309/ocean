
package com.auth_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "customer_deletion_operations")
@Getter
@Setter
public class CustomerDeletionOperation {

    @Id
    @Column(name = "operation_id", length = 36)
    private String operationId;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "created_at", nullable = false)
    private LocalDateTime createdAt;
}
