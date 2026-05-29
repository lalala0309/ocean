package com.auth_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "roles")
@Getter
@Setter
public class Role {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
<<<<<<< HEAD
    @Column(name = "role_id") 
    private Long roleID;
=======
    private Long roleId;
>>>>>>> 84c002dbc5b23b1bc90dd15e75ec220b3d9bdea7

    private String name;

    private String displayName;

    private LocalDateTime createdAt;
}
