package com.cloudcost.assistant.repository;

import com.cloudcost.assistant.model.Recommendation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface RecommendationRepository extends JpaRepository<Recommendation, Long> {
    List<Recommendation> findByAccountId(Long accountId);
    List<Recommendation> findByAccountIdAndStatus(Long accountId, String status);
    void deleteByAccountIdAndStatus(Long accountId, String status);
}
