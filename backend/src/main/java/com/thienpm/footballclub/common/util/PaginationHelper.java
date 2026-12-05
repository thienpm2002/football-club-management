package com.thienpm.footballclub.common.util;

import com.thienpm.footballclub.common.enums.BusinessErrorCode;
import com.thienpm.footballclub.common.exception.BusinessException;
import com.thienpm.footballclub.common.request.PaginationRequest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Set;

public final class PaginationHelper {

    private PaginationHelper() {
    }

    public static Pageable toPageable(
            PaginationRequest request,
            Set<String> allowedSortFields
    ) {
        String sortBy = request.getSortBy();

        if (sortBy == null || !allowedSortFields.contains(sortBy)) {
            throw new BusinessException(BusinessErrorCode.INVALID_SORT_FIELD);
        }

        if (request.getSortDirection() == null) {
            throw new BusinessException(BusinessErrorCode.INVALID_SORT_DIRECTION);
        }

        Sort.Direction direction =
                Sort.Direction.valueOf(request.getSortDirection().name());

        Sort sort = Sort.by(direction, sortBy);

        return PageRequest.of(
                request.getPage(),
                request.getSize(),
                sort
        );
    }
}
