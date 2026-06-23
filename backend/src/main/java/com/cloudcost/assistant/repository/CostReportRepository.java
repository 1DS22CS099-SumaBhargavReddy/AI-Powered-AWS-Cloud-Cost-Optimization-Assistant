package com.cloudcost.assistant.repository;

import com.cloudcost.assistant.model.CostReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface CostReportRepository extends JpaRepository<CostReport, Long> {
    List<CostReport> findByAccountIdOrderByGeneratedAtDesc(Long accountId);
}
