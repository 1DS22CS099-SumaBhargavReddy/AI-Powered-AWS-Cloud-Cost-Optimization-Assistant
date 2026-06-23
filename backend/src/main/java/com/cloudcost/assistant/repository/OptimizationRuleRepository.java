package com.cloudcost.assistant.repository;

import com.cloudcost.assistant.model.OptimizationRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface OptimizationRuleRepository extends JpaRepository<OptimizationRule, Long> {
    Optional<OptimizationRule> findByRuleName(String ruleName);
}
