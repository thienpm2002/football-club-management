package com.thienpm.footballclub.finance.specification;

import com.thienpm.footballclub.finance.dto.campaign.ContributionCampaignFilterRequest;
import com.thienpm.footballclub.finance.entity.ContributionCampaign;
import com.thienpm.footballclub.finance.enums.campaign.CampaignStatus;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public final class ContributionCampaignSpecification {

    private ContributionCampaignSpecification() {
    }

    public static Specification<ContributionCampaign> filter(
            ContributionCampaignFilterRequest request,
            boolean isManager,
            LocalDateTime joinedAt
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Thành viên chỉ được xem campaign ACTIVE hoặc campaign đã kết thúc, hủy sau khi họ gia nhập.
            if (!isManager) {
                Predicate activeCampaign = cb.equal(
                        root.get("status"),
                        CampaignStatus.ACTIVE
                );

                Predicate endedCampaign = cb.and(
                        root.get("status").in(
                                CampaignStatus.CLOSED,
                                CampaignStatus.CANCELLED
                        ),
                        cb.greaterThanOrEqualTo(
                                root.get("updatedAt"),
                                joinedAt
                        )
                );

                predicates.add(
                        cb.or(activeCampaign, endedCampaign)
                );
            }

            // Tìm kiếm theo tên campaign.
            if (request.getKeyword() != null
                    && !request.getKeyword().isBlank()) {

                String keyword = "%"
                        + request.getKeyword().trim().toLowerCase()
                        + "%";

                predicates.add(
                        cb.like(
                                cb.lower(root.get("name")),
                                keyword
                        )
                );
            }

            // Lọc trạng thái.
            if (request.getStatus() != null) {
                predicates.add(
                        cb.equal(root.get("status"), request.getStatus())
                );
            }

            // Lọc loại campaign.
            if (request.getCampaignType() != null) {
                predicates.add(
                        cb.equal(root.get("campaignType"), request.getCampaignType())
                );
            }

            // Lọc năm đóng góp.
            if (request.getPeriodYear() != null) {
                predicates.add(
                        cb.equal(root.get("periodYear"), request.getPeriodYear())
                );
            }

            // Lọc tháng đóng góp.
            if (request.getPeriodMonth() != null) {
                predicates.add(
                        cb.equal(root.get("periodMonth"), request.getPeriodMonth())
                );
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
