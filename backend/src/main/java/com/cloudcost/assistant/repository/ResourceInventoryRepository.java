package com.cloudcost.assistant.repository;

import com.cloudcost.assistant.model.ResourceInventory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface ResourceInventoryRepository extends JpaRepository<ResourceInventory, Long> {
    List<ResourceInventory> findByAccountId(Long accountId);
    void deleteByAccountId(Long accountId);
}
