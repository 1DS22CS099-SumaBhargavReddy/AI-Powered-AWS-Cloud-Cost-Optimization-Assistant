package com.cloudcost.assistant.dto;

import com.cloudcost.assistant.model.Recommendation;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecommendationResponse {
    private Double monthlySavings;
    private List<Recommendation> recommendations;
}
