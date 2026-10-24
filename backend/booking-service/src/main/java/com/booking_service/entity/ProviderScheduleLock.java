package com.booking_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "provider_schedule_lock")
@Getter
@Setter
@NoArgsConstructor
public class ProviderScheduleLock {

    @Id
    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    public ProviderScheduleLock(Long providerId) {
        this.providerId = providerId;
    }
}
