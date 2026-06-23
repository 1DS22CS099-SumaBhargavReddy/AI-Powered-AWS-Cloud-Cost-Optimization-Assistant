package com.cloudcost.assistant.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "optimization_rules")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationRule {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "rule_name", unique = true, nullable = false, length = 100)
    private String ruleName;

    @Column(length = 255)
    private String description;

    @Column(name = "parameter_name", length = 50)
    private String parameterName;

    @Column(name = "parameter_value", length = 50)
    private String parameterValue;

    @Column(nullable = false)
    private boolean active;
}
